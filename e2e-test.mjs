/**
 * Full E2E Live Test — SAHL (سهل) Phase 1 + Phase 2
 * Covers: SAHL visual identity, routes & 404, auth/property CRUD, image upload,
 * student services portal & ride Max Price Cap validation, floating AI assistant
 * search cards + chat-to-complaint ticket sync, Admin AI scoring/alerts/triage,
 * Demo Reset button, and strict zero console/pageerror/4xx/5xx monitoring.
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
  console.log("  SAHL (سهل) - E2E Live Test Suite (Phase 2)");
  console.log("═══════════════════════════════════════════\n");

  try {
    // -----------------------------------------
    // TEST 0: SAHL branding, design tokens & routes
    // -----------------------------------------
    console.log("[0/10] التحقق من هوية SAHL البصرية والمسارات");
    const homeRes = await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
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

    const routeChecks = ["/properties", "/properties?type=apartment", "/services", "/auth"];
    for (const r of routeChecks) {
      const res = await page.goto(`${BASE}${r}`, { waitUntil: "networkidle" });
      test(`المسار ${r} يستجيب بحالة 200`, res?.status() === 200, String(res?.status()));
    }

    expect404 = true;
    await page.goto(`${BASE}/nonexistent-sahl-route`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    expect404 = false;
    const notFoundText = (await page.locator("body").textContent()) ?? "";
    test("ظهور صفحة 404 العربية للمسار غير الموجود", notFoundText.includes("الصفحة غير موجودة"));

    // -----------------------------------------
    // TEST 1: Services portal + Ride Max Price Cap Validation
    // -----------------------------------------
    console.log("\n[1/10] اختبار الخدمات الطلابية وفرض الحد الأقصى لسعر الرحلات");
    await page.goto(`${BASE}/services`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.click('[data-testid="services-add-btn"]');
    await page.waitForSelector('[data-testid="ride-distance-input"]');

    await page.fill('input[placeholder="عنوان الرحلة"]', "رحلة اختبار سقف السعر");
    await page.fill('input[placeholder="اسم السائق"]', "كريم اختبار");
    await page.fill('input[placeholder="رقم الهاتف"]', "01012345678");
    await page.fill('input[placeholder="من"]', "المهندسين");
    await page.fill('input[placeholder="إلى"]', "جامعة القاهرة");
    await page.fill('input[placeholder="نوع السيارة"]', "تويوتا كورولا");
    await page.fill('[data-testid="ride-distance-input"]', "20");
    await page.fill('[data-testid="ride-price-input"]', "300");
    await page.click('[data-testid="ride-submit-btn"]');
    await page.waitForTimeout(400);
    test(
      "منع تجاوز الحد الأقصى لسعر الرحلة (300 ج.م لمسافة 20 كم)",
      await page.locator('[data-testid="ride-price-error"]').isVisible(),
    );

    await page.fill('[data-testid="ride-price-input"]', "55");
    await page.click('[data-testid="ride-submit-btn"]');
    await page.waitForTimeout(1000);
    const ridesBody = (await page.locator("body").textContent()) ?? "";
    test(
      "نشر الرحلة بعد الالتزام بالحد الأقصى (55 ج.م)",
      ridesBody.includes("رحلة اختبار سقف السعر"),
    );

    // Open ride detail page
    await page.click('a:has-text("رحلة اختبار سقف السعر")');
    await page.waitForTimeout(800);
    test(
      "فتح صفحة تفاصيل الرحلة بنجاح",
      page.url().includes("/services/ride/") &&
        ((await page.locator("body").textContent()) ?? "").includes("ضمن الحد الأقصى العادل"),
    );

    // -----------------------------------------
    // TEST 2: Student AI Assistant search + clickable card
    // -----------------------------------------
    console.log("\n[2/10] اختبار المساعد الشخصي للطالب (بحث + بطاقة قابلة للضغط)");
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    await page.click('[data-testid="ai-chat-toggle"]');
    await page.waitForSelector('[data-testid="ai-chat-panel"]');
    await page.fill('[data-testid="ai-chat-input"]', "شقة للإيجار في الدقي أقل من 10000");
    await page.click('[data-testid="ai-chat-send"]');
    await page.waitForSelector('[data-testid="ai-result-card"]', { timeout: 6000 });
    const cardCount = await page.locator('[data-testid="ai-result-card"]').count();
    test("عرض بطاقات نتائج من البحث المحلي داخل الشات", cardCount >= 1, String(cardCount));
    await page.locator('[data-testid="ai-result-card"]').first().click();
    await page.waitForTimeout(1000);
    test("الضغط على بطاقة المساعد يفتح صفحة التفاصيل", page.url().includes("/properties/"));

    // -----------------------------------------
    // TEST 3: Student AI Assistant complaint ticket flow
    // -----------------------------------------
    console.log("\n[3/10] اختبار تحويل شكوى الطالب من الشات إلى تذكرة");
    await page.click('[data-testid="ai-chat-toggle"]');
    await page.waitForSelector('[data-testid="ai-chat-panel"]');
    await page.fill(
      '[data-testid="ai-chat-input"]',
      "عندي شكوى بخصوص سائق طلب سعر أعلى من المتفق عليه",
    );
    await page.click('[data-testid="ai-chat-send"]');
    await page.waitForSelector('[data-testid="ai-complaint-created"]', { timeout: 6000 });
    test(
      "تأكيد إنشاء تذكرة الشكوى داخل الشات",
      await page.locator('[data-testid="ai-complaint-created"]').isVisible(),
    );

    // -----------------------------------------
    // TEST 4: Login as admin
    // -----------------------------------------
    console.log("\n[4/10] تسجيل الدخول بحساب الأدمن");
    await page.goto(`${BASE}/auth`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.fill('input[type="email"]', "admin@test.com");
    await page.fill('input[type="password"]', "admin123");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(1800);
    const headerText = (await page.locator("header").textContent()) ?? "";
    test("تسجيل الدخول كأدمن — ظهور المشرف العام في الهيدر", headerText.includes("المشرف العام"));

    // -----------------------------------------
    // TEST 5: Add property with toggle + upload
    // -----------------------------------------
    console.log("\n[5/10] إضافة عقار جديد — اختبار الـ Toggle والرفع");
    await page.goto(`${BASE}/add-property`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await page.waitForSelector('h1:has-text("أضف عقاراً")');

    await page.fill('input[placeholder="مثال: شقة 3 غرف بإطلالة رائعة"]', PROP_TITLE);
    await page.fill("textarea", "هذا عقار اختبار تم إنشاؤه بواسطة السكريبت الآلي.");
    await page.selectOption("select", "villa");

    const saleBtn = page.locator('button:has-text("للبيع")').first();
    const rentBtn = page.locator('button:has-text("للإيجار")').first();
    let cls = (await saleBtn.getAttribute("class")) || "";
    test("التبويب الافتراضي: للبيع (bg-primary)", cls.includes("bg-primary"));

    await rentBtn.click();
    await page.waitForTimeout(250);
    test(
      "ظهور حقل الإيجار الشهري بعد Toggle",
      await page.locator('input[placeholder="مثال: 15000"]').isVisible(),
    );
    cls = (await rentBtn.getAttribute("class")) || "";
    test("تبويب الإيجار نشط بعد الضغط", cls.includes("bg-primary"));

    await saleBtn.click();
    await page.waitForTimeout(250);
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
    await page.waitForTimeout(400);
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
    // TEST 6: Missing property ID & Catalog check
    // -----------------------------------------
    console.log("\n[6/10] التحقق من صفحة العقار غير الموجود وكتالوج العقارات");
    await page.goto(`${BASE}/properties/does-not-exist-id`, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    test(
      "معرف عقار غير موجود يعرض رسالة العقار غير موجود",
      ((await page.locator("body").textContent()) ?? "").includes("العقار غير موجود"),
    );

    await page.goto(`${BASE}/properties`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    const propsBody = (await page.locator("body").textContent()) ?? "";
    test("ظهور العقار الجديد في القائمة", propsBody.includes(PROP_TITLE));
    test("ظهور السعر (ج.م) في القائمة", propsBody.includes("ج.م"));

    // -----------------------------------------
    // TEST 7: Admin Dashboard + AI Insights + Chat Complaint Management + Reset
    // -----------------------------------------
    console.log("\n[7/10] فحص لوحة التحكم وذكاء الإدارة والشكاوى وإعادة الضبط");
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1400);
    const adminBody = (await page.locator("body").textContent()) ?? "";
    for (const label of [
      "لوحة التحكم",
      "إجمالي المستخدمين",
      "إجمالي العقارات",
      "إجمالي الزيارات",
      "زيارات اليوم",
    ]) {
      test(`ظهور بطاقة: ${label}`, adminBody.includes(label));
    }
    test("ظهور العقار في قائمة الإدارة", adminBody.includes(PROP_TITLE));
    test("ظهور المشرف العام", await page.locator("text=المشرف العام").first().isVisible());
    test("ظهور شارة مشرف", await page.locator("text=مشرف").first().isVisible());

    test(
      "ظهور تقييم AI للعقارات",
      (await page.locator('[data-testid="ai-property-score"]').count()) >= 1,
    );
    test(
      "ظهور تنبيه AI للرحلة التي تتجاوز الحد الأقصى",
      (await page.locator('[data-testid="ai-ride-anomaly"]').count()) >= 1,
    );
    test(
      "فرز طلبات التوثيق التلقائي (سليم + يحتاج مراجعة بشرية)",
      adminBody.includes("سليم") && adminBody.includes("يحتاج مراجعة بشرية"),
    );

    const complaintsTable = page.locator('[data-testid="admin-complaints-table"]');
    const complaintsText = (await complaintsTable.textContent()) ?? "";
    test(
      "ظهور شكوى الشات داخل جدول الشكاوى في الإدارة",
      complaintsText.includes("سائق طلب سعر أعلى"),
    );

    // Update first complaint status to resolved & delete it
    await complaintsTable.locator("select").first().selectOption("resolved");
    await page.waitForTimeout(500);
    const countBeforeDelete = await complaintsTable
      .locator('[data-testid="delete-complaint-btn"]')
      .count();
    await complaintsTable.locator('[data-testid="delete-complaint-btn"]').first().click();
    await page.waitForTimeout(700);
    const countAfterDelete = await complaintsTable
      .locator('[data-testid="delete-complaint-btn"]')
      .count();
    test("تغيير حالة الشكوى وحذفها من لوحة الإدارة", countAfterDelete === countBeforeDelete - 1);

    await page.screenshot({ path: "/tmp/e2e-admin-ai.png", fullPage: true });

    // Test Reset Demo Data button
    await page.click('[data-testid="reset-demo-btn"]');
    await page.waitForTimeout(1200);
    const afterResetBody = (await page.locator("body").textContent()) ?? "";
    test(
      "إعادة ضبط البيانات التجريبية تزيل عقار الاختبار وتعيد البيانات الأصلية",
      !afterResetBody.includes(PROP_TITLE) &&
        afterResetBody.includes("شقة مفروشة قرب جامعة القاهرة"),
    );

    // -----------------------------------------
    // TEST 8: Sign up & Profile page
    // -----------------------------------------
    console.log("\n[8/10] تسجيل مستخدم جديد واختبار الملف الشخصي");
    const userCtx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: "ar-EG",
    });
    const page2 = await userCtx.newPage();
    attachMonitors(page2, "user");
    await page2.goto(`${BASE}/auth`, { waitUntil: "networkidle" });
    await page2.waitForTimeout(600);
    await page2.click('button:has-text("أنشئ حساباً")');
    await page2.waitForTimeout(300);
    await page2.fill('input[placeholder="الاسم بالكامل"]', "مستخدم اختبار");
    await page2.fill('input[placeholder="رقم التليفون"]', "01000000000");
    await page2.fill('input[type="email"]', "test-e2e@test.com");
    await page2.fill('input[type="password"]', "password123");
    await page2.click('button[type="submit"]');
    await page2.waitForTimeout(1600);
    test("تسجيل مستخدم جديد والعودة للرئيسية", page2.url() === `${BASE}/`, page2.url());

    await page2.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
    await page2.waitForTimeout(800);
    test(
      "ظهور صفحة الملف الشخصي",
      ((await page2.locator("body").textContent()) ?? "").includes("الملف الشخصي"),
    );

    await page2.fill('input[placeholder="الاسم بالكامل"]', "مستخدم اختبار (محدّث)");
    await page2.click('button[type="submit"]');
    await page2.waitForTimeout(1000);
    test(
      "حفظ التغييرات",
      ((await page2.locator("body").textContent()) ?? "").includes("تم حفظ التغييرات"),
    );

    await page2.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page2.waitForTimeout(800);
    test(
      "الاسم المحدّث في الصفحة الرئيسية",
      ((await page2.locator("header").textContent()) ?? "").includes("محدّث"),
    );
    await userCtx.close();

    // -----------------------------------------
    // TEST 9: Light / Dark Mode Toggle & WCAG Contrast
    // -----------------------------------------
    console.log("\n[9/11] اختبار الوضع الداكن (sahl_theme) وفحص التباين اللوني (WCAG >= 4.5:1)");
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    const defaultIsDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    );
    test("الوضع الافتراضي عند الفتح هو الفاتح (Light)", defaultIsDark === false);

    await page.click('[data-testid="theme-toggle"]');
    await page.waitForTimeout(400);
    const darkState = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        hasClass: document.documentElement.classList.contains("dark"),
        stored: localStorage.getItem("sahl_theme"),
        bg: style.getPropertyValue("--background").trim().toLowerCase(),
        card: style.getPropertyValue("--card").trim().toLowerCase(),
        primary: style.getPropertyValue("--primary").trim().toLowerCase(),
      };
    });
    test(
      "تفعيل class=dark وحفظ sahl_theme=dark في localStorage",
      darkState.hasClass && darkState.stored === "dark",
      JSON.stringify(darkState),
    );
    test(
      "رموز ألوان SAHL الداكنة (#0d2b3c / #12384c / #56c9b8)",
      darkState.bg === "#0d2b3c" && darkState.card === "#12384c" && darkState.primary === "#56c9b8",
      JSON.stringify(darkState),
    );

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    test(
      "استمرار الوضع الداكن بعد إعادة تحميل الصفحة (Reload)",
      await page.evaluate(() => document.documentElement.classList.contains("dark")),
    );

    const measureContrast = async (selector, bgFallback = "#0d2b3c") =>
      page.evaluate(
        ({ sel, fallback }) => {
          const parseRgb = (str) => {
            const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
            if (!m) return null;
            return {
              r: Number(m[1]),
              g: Number(m[2]),
              b: Number(m[3]),
              a: m[4] ? Number(m[4]) : 1,
            };
          };
          const hexToRgb = (h) => {
            const clean = h.replace("#", "");
            return {
              r: parseInt(clean.slice(0, 2), 16),
              g: parseInt(clean.slice(2, 4), 16),
              b: parseInt(clean.slice(4, 6), 16),
              a: 1,
            };
          };
          const lum = ({ r, g, b }) => {
            const c = [r, g, b].map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
          };
          const el = document.querySelector(sel);
          if (!el) return null;
          const fg = parseRgb(getComputedStyle(el).color);
          let bg = null;
          let node = el;
          while (node && node !== document.documentElement.parentElement) {
            const c = parseRgb(getComputedStyle(node).backgroundColor);
            if (c && c.a >= 0.85) {
              bg = c;
              break;
            }
            node = node.parentElement;
          }
          if (!bg) bg = hexToRgb(fallback);
          const l1 = lum(fg);
          const l2 = lum(bg);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          return {
            ratio: Number(ratio.toFixed(2)),
            fg: getComputedStyle(el).color,
            bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
          };
        },
        { sel: selector, fallback: bgFallback },
      );

    const homeH1 = await measureContrast("h1");
    test(
      "تباين عنوان الرئيسية في الوضع الداكن >= 4.5:1",
      Boolean(homeH1 && homeH1.ratio >= 4.5),
      JSON.stringify(homeH1),
    );
    await page.screenshot({ path: "/tmp/e2e-dark-home.png", fullPage: true });

    await page.goto(`${BASE}/properties`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const propsH1 = await measureContrast("h1");
    test(
      "تباين عنوان صفحة العقارات في الوضع الداكن >= 4.5:1",
      Boolean(propsH1 && propsH1.ratio >= 4.5),
      JSON.stringify(propsH1),
    );

    await page.goto(`${BASE}/services`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const servicesH1 = await measureContrast("h1");
    test(
      "تباين عنوان صفحة الخدمات في الوضع الداكن >= 4.5:1",
      Boolean(servicesH1 && servicesH1.ratio >= 4.5),
      JSON.stringify(servicesH1),
    );

    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
    const adminH1 = await measureContrast("h1");
    const adminKpi = await measureContrast("main .grid p.text-3xl", "#12384c");
    test(
      "تباين عنوان وبطاقات KPI في لوحة الإدارة الداكنة >= 4.5:1",
      Boolean(adminH1 && adminH1.ratio >= 4.5 && adminKpi && adminKpi.ratio >= 4.5),
      JSON.stringify({ adminH1, adminKpi }),
    );
    await page.screenshot({ path: "/tmp/e2e-dark-admin.png", fullPage: true });

    // Toggle back to light mode
    await page.click('[data-testid="theme-toggle"]');
    await page.waitForTimeout(300);
    const backLight = await page.evaluate(() => ({
      hasClass: document.documentElement.classList.contains("dark"),
      stored: localStorage.getItem("sahl_theme"),
    }));
    test(
      "الرجوع للوضع الفاتح وحفظ sahl_theme=light",
      !backLight.hasClass && backLight.stored === "light",
      JSON.stringify(backLight),
    );

    // -----------------------------------------
    // TEST 10: Runtime errors check
    // -----------------------------------------
    console.log("\n[10/10] فحص أخطاء Console و Page Errors والاستجابات غير المتوقعة");
    test("لا توجد أخطاء في Console", consoleErrors.length === 0, consoleErrors.join(" | "));
    test("لا توجد استثناءات Page Errors", pageErrors.length === 0, pageErrors.join(" | "));
    test(
      "لا توجد استجابات خادم غير متوقعة (4xx/5xx)",
      failedRequests.length === 0,
      failedRequests.join(" | "),
    );

    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    await page.screenshot({ path: "/tmp/e2e-final-result.png", fullPage: true });
    console.log("\n📸 /tmp/e2e-final-result.png & /tmp/e2e-admin-ai.png");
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
  console.log("  النتائج النهائية — SAHL (سهل) Phase 2");
  console.log("═══════════════════════════════════════════");
  console.log(`  ✅ نجح: ${passed}`);
  console.log(`  ❌ فشل: ${failed}`);
  console.log(`  📊 المجموع: ${passed + failed}`);
  console.log("═══════════════════════════════════════════\n");
  process.exit(failed > 0 ? 1 : 0);
}

await runAll();
