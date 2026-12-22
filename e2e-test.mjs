/**
 * Full E2E Live Test — SAHL (سهل)
 * Covers: SAHL identity/CSS verification, all routes + 404, console/pageerror checks,
 * admin login, add property + sale/rent toggle + multi-image upload, property detail,
 * catalog list, admin dashboard KPIs, new user signup, and profile update.
 */

import fs from "node:fs";
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:8080";
const PROP_TITLE = "شقة للبيع - اختبار E2E شامل";
let passed = 0;
let failed = 0;
const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
let expect404 = false;

function test(name, condition, detail = "") {
  if (condition) {
    passed++;
    console.log(`  ✅ ${name}`);
  } else {
    failed++;
    console.log(`  ❌ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  } catch {
    const candidates = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
    const executablePath = candidates.find((p) => fs.existsSync(p));
    if (!executablePath) {
      throw new Error("No Chromium/Chrome executable found for Playwright.");
    }
    return await chromium.launch({
      headless: true,
      executablePath,
      args: ["--no-sandbox"],
    });
  }
}

function attachMonitors(page, label) {
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      if (expect404 && txt.includes("404")) return;
      consoleErrors.push(`[${label}] ${txt}`);
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`[${label}] ${err.message}`);
  });
  page.on("response", (res) => {
    const status = res.status();
    const url = res.url();
    if (status >= 400 && url.startsWith(BASE)) {
      if (expect404 && status === 404 && url.includes("/nonexistent-sahl-route")) return;
      failedRequests.push(`[${label}] ${status} ${url}`);
    }
  });
}

const browser = await launchBrowser();

async function runAll() {
  const adminCtx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: "ar-EG",
  });
  const page = await adminCtx.newPage();
  attachMonitors(page, "admin");

  console.log("\n═══════════════════════════════════════════");
  console.log("  SAHL (سهل) - E2E Live Test Suite");
  console.log("═══════════════════════════════════════════\n");

  try {
    // -----------------------------------------
    // TEST 0: SAHL branding, design tokens & routes
    // -----------------------------------------
    console.log("[0/8] التحقق من هوية SAHL البصرية والمسارات");
    const homeRes = await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    test("الصفحة الرئيسية تستجيب بحالة 200", homeRes?.status() === 200);
    const title = await page.title();
    test("عنوان الصفحة يحتوي على SAHL", title.includes("SAHL"), title);
    const dir = await page.evaluate(() => document.documentElement.getAttribute("dir"));
    test("اتجاه الصفحة RTL", dir === "rtl", String(dir));

    const themeCheck = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      return {
        primary: rootStyle.getPropertyValue("--primary").trim().toLowerCase(),
        bg: rootStyle.getPropertyValue("--background").trim().toLowerCase(),
        font: rootStyle.getPropertyValue("--font-sans").trim(),
        hasFooter: Boolean(document.querySelector("footer")),
        bodyText: document.body.textContent ?? "",
      };
    });
    test("اللون الأساسي #07998e", themeCheck.primary === "#07998e", themeCheck.primary);
    test("لون الخلفية #f7faf9", themeCheck.bg === "#f7faf9", themeCheck.bg);
    test(
      "الخط المستخدم IBM Plex Sans Arabic",
      themeCheck.font.includes("IBM Plex Sans Arabic"),
      themeCheck.font,
    );
    test("ظهور الـ Footer الخاص بمنصة سهل", themeCheck.hasFooter);
    test(
      "ظهور الإعلانات التجريبية الأولية على الرئيسية",
      themeCheck.bodyText.includes("شقة مفروشة قرب جامعة القاهرة"),
    );

    const routeChecks = ["/properties", "/properties?type=apartment", "/auth"];
    for (const r of routeChecks) {
      const res = await page.goto(`${BASE}${r}`, { waitUntil: "networkidle" });
      test(`المسار ${r} يستجيب بحالة 200`, res?.status() === 200, String(res?.status()));
    }

    expect404 = true;
    await page.goto(`${BASE}/nonexistent-sahl-route`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    expect404 = false;
    const notFoundText = (await page.locator("body").textContent()) ?? "";
    test("ظهور صفحة 404 العربية للمسار غير الموجود", notFoundText.includes("الصفحة غير موجودة"));

    // -----------------------------------------
    // TEST 1: Login as admin
    // -----------------------------------------
    console.log("\n[1/8] تسجيل الدخول بحساب الأدمن");
    await page.goto(`${BASE}/auth`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await page.fill('input[type="email"]', "admin@test.com");
    await page.fill('input[type="password"]', "admin123");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);
    const headerText = (await page.locator("header").textContent()) ?? "";
    test("تسجيل الدخول كأدمن — ظهور المشرف العام في الهيدر", headerText.includes("المشرف العام"));

    // -----------------------------------------
    // TEST 2: Add property with toggle + upload
    // -----------------------------------------
    console.log("\n[2/8] إضافة عقار جديد — اختبار الـ Toggle والرفع");
    await page.goto(`${BASE}/add-property`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await page.waitForSelector('h1:has-text("أضف عقاراً")');

    await page.fill('input[placeholder="مثال: شقة 3 غرف بإطلالة رائعة"]', PROP_TITLE);
    await page.fill("textarea", "هذا عقار اختبار تم إنشاؤه بواسطة السكريبت الآلي.");
    await page.selectOption("select", "villa");

    const saleBtn = page.locator('button:has-text("للبيع")').first();
    const rentBtn = page.locator('button:has-text("للإيجار")').first();
    let cls = (await saleBtn.getAttribute("class")) || "";
    test("التبويب الافتراضي: للبيع (bg-primary)", cls.includes("bg-primary"));

    await rentBtn.click();
    await page.waitForTimeout(300);
    test(
      "ظهور حقل الإيجار الشهري بعد Toggle",
      await page.locator('input[placeholder="مثال: 15000"]').isVisible(),
    );
    cls = (await rentBtn.getAttribute("class")) || "";
    test("تبويب الإيجار نشط بعد الضغط", cls.includes("bg-primary"));

    await saleBtn.click();
    await page.waitForTimeout(300);
    test(
      "العودة إلى وضع البيع",
      await page.locator('input[placeholder="مثال: 2500000"]').isVisible(),
    );

    await page.fill('input[placeholder="مثال: 2500000"]', "2500000");
    await page.fill('input[placeholder="التجمع الخامس، القاهرة"]', "التجمع الخامس");
    await page.fill('input[placeholder="القاهرة"]', "القاهرة الجديدة");

    const numInputs = page.locator('input[type="number"]');
    const numCount = await numInputs.count();
    if (numCount >= 4) {
      await numInputs.nth(1).fill("180");
      await numInputs.nth(2).fill("3");
      await numInputs.nth(3).fill("2");
    }
    await page.locator('input[type="tel"]').fill("01123456789");

    const fakeImg = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    await page.locator('input[type="file"]').setInputFiles([
      { name: "test1.png", mimeType: "image/png", buffer: fakeImg },
      { name: "test2.png", mimeType: "image/png", buffer: fakeImg },
    ]);
    await page.waitForTimeout(500);
    test("ظهور معاينة الصور المرفوعة", await page.locator('img[alt=""]').first().isVisible());

    await page.click('button[type="submit"]');
    try {
      await page.waitForSelector(`h1:has-text("${PROP_TITLE}")`, { timeout: 8000 });
      test("الانتقال والعنوان ظاهر في صفحة التفاصيل", true);
    } catch {
      const url = page.url();
      test("الانتقال لصفحة تفاصيل العقار بعد النشر", url.includes("/properties/"), url);
    }

    // -----------------------------------------
    // TEST 3: Missing property ID returns not found state
    // -----------------------------------------
    console.log("\n[3/8] التحقق من صفحة العقار غير الموجود");
    await page.goto(`${BASE}/properties/does-not-exist-id`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const missingPropBody = (await page.locator("body").textContent()) ?? "";
    test(
      "معرف عقار غير موجود يعرض رسالة العقار غير موجود",
      missingPropBody.includes("العقار غير موجود"),
    );

    // -----------------------------------------
    // TEST 4: Properties list
    // -----------------------------------------
    console.log("\n[4/8] التحقق من صفحة العقارات");
    await page.goto(`${BASE}/properties`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    const propsBody = (await page.locator("body").textContent()) ?? "";
    test("ظهور العقار الجديد في القائمة", propsBody.includes(PROP_TITLE));
    test("ظهور السعر (ج.م) في القائمة", propsBody.includes("ج.م"));

    // -----------------------------------------
    // TEST 5: Admin dashboard
    // -----------------------------------------
    console.log("\n[5/8] فحص لوحة التحكم والإحصائيات");
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1800);
    const adminBody = (await page.locator("body").textContent()) ?? "";
    const adminStatTests = [
      "لوحة التحكم",
      "إجمالي المستخدمين",
      "إجمالي العقارات",
      "إجمالي الزيارات",
      "زيارات اليوم",
    ];
    for (const label of adminStatTests) {
      test(`ظهور بطاقة: ${label}`, adminBody.includes(label));
    }
    test("ظهور العقار في قائمة الإدارة", adminBody.includes(PROP_TITLE));
    test("ظهور المشرف العام", await page.locator("text=المشرف العام").first().isVisible());
    test("ظهور شارة مشرف", await page.locator("text=مشرف").first().isVisible());

    // -----------------------------------------
    // TEST 6: Sign up new user (fresh context)
    // -----------------------------------------
    console.log("\n[6/8] تسجيل مستخدم جديد");
    const userCtx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: "ar-EG",
    });
    const page2 = await userCtx.newPage();
    attachMonitors(page2, "user");
    await page2.goto(`${BASE}/auth`, { waitUntil: "networkidle" });
    await page2.waitForTimeout(800);
    await page2.click('button:has-text("أنشئ حساباً")');
    await page2.waitForTimeout(400);
    await page2.waitForSelector('input[placeholder="الاسم بالكامل"]');
    await page2.fill('input[placeholder="الاسم بالكامل"]', "مستخدم اختبار");
    await page2.fill('input[placeholder="رقم التليفون"]', "01000000000");
    await page2.fill('input[type="email"]', "test-e2e@test.com");
    await page2.fill('input[type="password"]', "password123");
    await page2.click('button[type="submit"]');
    await page2.waitForTimeout(2000);
    test("تسجيل مستخدم جديد والعودة للرئيسية", page2.url() === `${BASE}/`, page2.url());

    // -----------------------------------------
    // TEST 7: Profile page
    // -----------------------------------------
    console.log("\n[7/8] اختبار الملف الشخصي");
    await page2.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
    await page2.waitForTimeout(1000);
    test(
      "ظهور صفحة الملف الشخصي",
      ((await page2.locator("body").textContent()) ?? "").includes("الملف الشخصي"),
    );

    await page2.fill('input[placeholder="الاسم بالكامل"]', "مستخدم اختبار (محدّث)");
    await page2.click('button[type="submit"]');
    await page2.waitForTimeout(1200);
    test(
      "حفظ التغييرات",
      ((await page2.locator("body").textContent()) ?? "").includes("تم حفظ التغييرات"),
    );

    await page2.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page2.waitForTimeout(1000);
    test(
      "الاسم المحدّث في الصفحة الرئيسية",
      ((await page2.locator("header").textContent()) ?? "").includes("محدّث"),
    );
    await userCtx.close();

    // -----------------------------------------
    // TEST 8: Runtime errors check
    // -----------------------------------------
    console.log("\n[8/8] فحص أخطاء Console و Page Errors والاستجابات غير المتوقعة (4xx/5xx)");
    test("لا توجد أخطاء في Console", consoleErrors.length === 0, consoleErrors.join(" | "));
    test("لا توجد استثناءات Page Errors", pageErrors.length === 0, pageErrors.join(" | "));
    test(
      "لا توجد استجابات خادم غير متوقعة (4xx/5xx)",
      failedRequests.length === 0,
      failedRequests.join(" | "),
    );

    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.screenshot({ path: "/tmp/e2e-final-result.png", fullPage: true });
    console.log("\n📸 /tmp/e2e-final-result.png");
  } catch (err) {
    failed++;
    console.log(`\n⚠️ ${err.message}`);
    await page.screenshot({ path: "/tmp/e2e-error.png", fullPage: true });
    console.log("📸 /tmp/e2e-error.png");
  } finally {
    await adminCtx.close();
    await browser.close();
  }

  console.log("\n═══════════════════════════════════════════");
  console.log("  النتائج النهائية — SAHL (سهل)");
  console.log("═══════════════════════════════════════════");
  console.log(`  ✅ نجح: ${passed}`);
  console.log(`  ❌ فشل: ${failed}`);
  console.log(`  📊 المجموع: ${passed + failed}`);
  console.log("═══════════════════════════════════════════\n");
  process.exit(failed > 0 ? 1 : 0);
}

await runAll();
