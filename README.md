# SAHL — سهل | Full-Stack Arabic Housing & Real Estate Platform

<p align="center">
  <img src="https://img.shields.io/badge/SAHL-سهل-07998e?style=for-the-badge" alt="SAHL" />
  <img src="https://img.shields.io/badge/React-19.2.0-12384c?style=for-the-badge&logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/TanStack-Start%20%26%20Router-0d9d91?style=for-the-badge" alt="TanStack Start" />
  <img src="https://img.shields.io/badge/TailwindCSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
</p>

**SAHL (`سهل`)** هي منصة ويب عربية متكاملة (RTL) للبحث عن السكن والعقارات (شقق، فيلات، محلات تجارية، مكاتب إدارية) وإدارة الإعلانات والمستخدمين ولوحة التحكم، مبنية باستخدام **React 19 + TanStack Start + TypeScript + Tailwind CSS v4** مع الهوية البصرية الكاملة لمشروع **سهل**.

---

## الهوية البصرية (SAHL Design System)

| العنصر                   | القيمة                                                                              |
| :----------------------- | :---------------------------------------------------------------------------------- |
| **الخط الأساسي**         | `IBM Plex Sans Arabic` (`400, 500, 600, 700`)                                       |
| **الاتجاه واللغة**       | `dir="rtl"` / `lang="ar"`                                                           |
| **الشعار**               | مربع مستدير الزوايا بلون `#0d9d91` مع حرف `س` أبيض + `SAHL / سهل`                   |
| **اللون الأساسي (Teal)** | `#07998e` (Hover: `#087e77` / Active text: `#078d83`)                               |
| **الكحلي العميق (Navy)** | `#12384c` (الأقسام الداكنة وزر الدخول) / `#0d2b3c` (Footer)                         |
| **أخضر نعناعي فاتح**     | `#56c9b8` (أرقام الخطوات والتمييز على الخلفية الكحلية)                              |
| **الخلفيات والأسطح**     | `#f7faf9` (الخلفية العامة) / `#ffffff` (البطاقات) / `#e9f7f4` (تدرجات خفيفة)        |
| **الحدود والنصوص**       | `#e4eeeb` / `#dce8e5` (الحدود) / `#173246` (العناوين) / `#6b8089` (النصوص الثانوية) |

---

## المميزات الأساسية

- **الصفحة الرئيسية (`/`)**: واجهة Hero مقسمة بخلفية سهل الفاتحة، بطاقة شعار `SAHL` التفاعلية مع شارات عائمة، بحث سريع، بطاقات الفئات، أحدث الإعلانات، قسم **"كيف تعمل سهل؟"** بالكحلي العميق، و`Footer` متكامل.
- **كتالوج العقارات والسكن (`/properties`)**: بحث وتصفية حسب النوع، المدينة/المنطقة، النص، وطريقة العرض (**الكل / للإيجار / للبيع**).
- **تفاصيل العقار (`/properties/$id`)**: معرض صور، مواصفات كاملة، عرض السعر (بيع أو إيجار شهري/سنوي)، بطاقة المالك وزر اتصال مباشر، وإمكانية الحذف للمالك أو المشرف.
- **إضافة عقار جديد (`/add-property`)**: نموذج متكامل يدعم التبديل بين البيع والإيجار، حساب الإيجار السنوي تلقائياً، ورفع حتى 8 صور مع معاينة فورية.
- **المصادقة والملف الشخصي (`/auth` & `/profile`)**: تسجيل الدخول وإنشاء حسابات محلية، وتحديث الاسم ورقم الهاتف وكلمة المرور والصورة الشخصية.
- **لوحة تحكم المشرف (`/admin`)**: إحصائيات المستخدمين والعقارات والزيارات، تمييز وتفعيل الإعلانات، وتعديل الأسعار.
- **بيانات أولية جاهزة**: عند تشغيل المشروع لأول مرة يتم تهيئة `.local-db/data.json` تلقائياً بـ 4 إعلانات مصرية تجريبية (شقة بالدقي، فيلا بالتجمع الخامس، محل بمدينة نصر، مكتب بالشيخ زايد) مع صور محلية مدمجة دون أي روابط مكسورة.

---

## المتطلبات (Prerequisites)

- **Node.js** `>= 18.0.0` (يوصى بـ `20+` أو `22`)
- **npm** `>= 9` (أو **Bun** `>= 1`)

---

## التثبيت والتشغيل

### الطريقة 1: التثبيت اليدوي

```bash
git clone https://github.com/mhmedreded-ai/sahl-web.git
cd sahl-web

# إعداد متغيرات البيئة (اختياري — المشروع يعمل محلياً بدون إعداد خارجي)
cp .env.example .env

# تثبيت الاعتماديات
npm install

# تشغيل خادم التطوير
npm run dev
```

بعد التشغيل افتح العنوان الظاهر في الـ Terminal (غالباً `http://localhost:8080`).

### الطريقة 2: التشغيل التلقائي عبر السكريبت

- **Linux / macOS:**
  ```bash
  chmod +x setup-linux.sh
  ./setup-linux.sh
  ```
- **Windows:**
  شغّل ملف `setup-windows.bat`.

---

## بيانات حساب المشرف التجريبي

| الدور                    | البريد الإلكتروني            | كلمة المرور                     |
| :----------------------- | :--------------------------- | :------------------------------ |
| **المشرف العام (Admin)** | `admin@test.com`             | `admin123`                      |
| **مستخدم عادي**          | أنشئ أي حساب من صفحة `/auth` | أي كلمة مرور (4 أحرف على الأقل) |

---

## البناء والاختبارات (Build, Lint & Tests)

```bash
# فحص الأنواع (TypeScript)
npm run typecheck

# فحص جودة الكود (ESLint)
npm run lint

# تنسيق الكود (Prettier)
npm run format

# بناء نسخة الإنتاج (Vite + Nitro SSR)
npm run build

# تشغيل نسخة الإنتاج محلياً
npm run preview
```

### اختبارات Playwright الشاملة (E2E)

مع تشغيل خادم التطوير على `http://127.0.0.1:8080`:

```bash
# الاختبار الشامل (الهوية البصرية + المسارات + 404 + Console Errors + التدفقات الوظيفية)
npm run test:e2e

# اختبار رفع الصور وإضافة العقار
node test-upload.mjs
```

---

## بنية المشروع

```text
sahl-web/
├── public/
│   └── favicon.svg                 # شعار SAHL (حرف س على خلفية #0d9d91)
├── src/
│   ├── assets/                     # الصور المدمجة للعقارات والخلفيات
│   ├── components/
│   │   ├── SahlBrand.tsx           # شعار وهوية SAHL / سهل
│   │   ├── SiteHeader.tsx          # الشريط العلوي المتجاوب
│   │   ├── SiteFooter.tsx          # التذييل الكحلي الداكن
│   │   ├── PropertyCard.tsx        # بطاقة عرض العقار
│   │   └── ui/                     # مكونات shadcn/ui و Radix UI
│   ├── hooks/
│   │   └── useAuth.ts              # إدارة الجلسات والمستخدمين (sahl_session / sahl_users)
│   ├── lib/
│   │   ├── api/properties-fn.ts    # دوال السيرفر (CRUD + إحصائيات الإدارة)
│   │   ├── db.ts                   # قاعدة البيانات المحلية (.local-db/data.json)
│   │   ├── property-assets.ts      # تسميات الأنواع والصور الاحتياطية المدمجة
│   │   └── error-page.ts           # صفحة خطأ السيرفر بهوية سهل
│   ├── routes/
│   │   ├── __root.tsx              # الهيكل العام والخطوط و404
│   │   ├── index.tsx               # الصفحة الرئيسية
│   │   ├── auth.tsx                # تسجيل الدخول والتسجيل
│   │   ├── profile.tsx             # الملف الشخصي
│   │   ├── admin.tsx               # لوحة تحكم المشرف
│   │   ├── add-property.tsx        # إضافة عقار جديد
│   │   └── properties/
│   │       ├── index.tsx           # قائمة العقارات والفلاتر
│   │       └── $id.tsx             # تفاصيل العقار
│   └── styles.css                  # ألوان ومتغيرات هوية SAHL + Tailwind CSS v4
├── setup-linux.sh                  # سكريبت إعداد تلقائي لـ Linux/macOS
├── setup-windows.bat               # سكريبت إعداد تلقائي لـ Windows
├── e2e-test.mjs                    # اختبارات Playwright الشاملة
├── test-upload.mjs                 # اختبار رفع الصور
├── .env.example                    # نموذج متغيرات البيئة (Supabase اختياري)
└── package.json                    # الاعتماديات والأوامر
```

---

## English Quick Start

```bash
git clone https://github.com/mhmedreded-ai/sahl-web.git
cd sahl-web
npm install
npm run build
npm run dev
```

Demo Admin: `admin@test.com` / `admin123`

## License

MIT License
