import fs from "node:fs";
import { chromium } from "playwright";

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

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const BASE = "http://127.0.0.1:8080";

// 1. Sign up — switch to signup mode first
await page.goto(`${BASE}/auth`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.click('button:has-text("أنشئ حساباً")');
await page.waitForTimeout(500);
await page.waitForSelector('input[placeholder="الاسم بالكامل"]');
await page.fill('input[placeholder="الاسم بالكامل"]', "اختبار سهل");
await page.fill('input[placeholder="رقم التليفون"]', "0123456789");
await page.fill('input[type="email"]', `upload-${Date.now()}@sahl.test`);
await page.fill('input[type="password"]', "123456");
await page.click('button:has-text("إنشاء حساب")');
await page.waitForTimeout(1500);

// 2. Go to add-property
await page.goto(`${BASE}/add-property`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.waitForSelector('h1:has-text("أضف عقاراً")');

await page.fill(
  'input[placeholder="مثال: شقة 3 غرف بإطلالة رائعة"]',
  "شقة للبيع - اختبار رفع الصور",
);
await page.fill('input[placeholder="مثال: 2500000"]', "1500000");
await page.fill('input[placeholder="التجمع الخامس، القاهرة"]', "التجمع الخامس");

const fakeImageBuffer = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
await page
  .locator('input[type="file"]')
  .setInputFiles([{ name: "test.png", mimeType: "image/png", buffer: fakeImageBuffer }]);
await page.waitForTimeout(500);

await page.click('button[type="submit"]');
await page.waitForTimeout(3000);

await page.screenshot({ path: "/tmp/result-page.png", fullPage: true });
const url = page.url();
const visibleText = (await page.textContent("body")) ?? "";
console.log("Final URL:", url);
console.log("Body snippet:", visibleText.substring(0, 300));
const success = visibleText.includes("شقة للبيع - اختبار رفع الصور");
console.log("Page contains property title:", success);
console.log("SUCCESS " + (success ? "✓" : "✗"));

await browser.close();
process.exit(success ? 0 : 1);
