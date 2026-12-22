# SAHL — سهل | Full-Stack Arabic Housing, Student Services & AI Platform

<p align="center">
  <img src="https://img.shields.io/badge/SAHL-سهل-07998e?style=for-the-badge" alt="SAHL" />
  <img src="https://img.shields.io/badge/Version-Phase%202%20(Local--First%20AI)-12384c?style=for-the-badge" alt="Phase 2" />
  <img src="https://img.shields.io/badge/React-19.2.0-12384c?style=for-the-badge&logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/TanStack-Start%20%26%20Router-0d9d91?style=for-the-badge" alt="TanStack Start" />
  <img src="https://img.shields.io/badge/TailwindCSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
</p>

**SAHL (`سهل`)** هي منصة ويب عربية متكاملة (RTL) تعمل **محلياً بالكامل (Local-first)** دون الحاجة إلى أي مفاتيح API خارجية. تجمع المنصة بين السكن والعقارات، الخدمات الطلابية (المواصلات، أماكن المذاكرة، العروض، طلبات التوثيق)، **طبقة ذكاء اصطناعي تجريبية قابلة للاستبدال (Mock AI Layer)**، ولوحة تحكم إدارة ذكية مع **مساعد شخصي عائم للطالب**.

> **نقطة رجوع المرحلة الأولى:** محفوظة في Git Tag باسم [`v1.0-ui`](https://github.com/mhmedreded-ai/sahl-web/releases/tag/v1.0-ui).

---

## الهوية البصرية (SAHL Design System)

| العنصر                   | القيمة                                                            |
| :----------------------- | :---------------------------------------------------------------- |
| **الخط الأساسي**         | `IBM Plex Sans Arabic` (`400, 500, 600, 700`)                     |
| **الاتجاه واللغة**       | `dir="rtl"` / `lang="ar"`                                         |
| **الشعار**               | مربع مستدير الزوايا بلون `#0d9d91` مع حرف `س` أبيض + `SAHL / سهل` |
| **اللون الأساسي (Teal)** | `#07998e` (Hover: `#087e77` / Active text: `#078d83`)             |
| **الكحلي العميق (Navy)** | `#12384c` (الأقسام الداكنة وزر الدخول) / `#0d2b3c` (Footer)       |
| **أخضر نعناعي فاتح**     | `#56c9b8` (تمييز على الخلفية الكحلية)                             |
| **الخلفيات والحدود**     | `#f7faf9` / `#ffffff` / `#e9f7f4` / `#e4eeeb` / `#dce8e5`         |

---

## مميزات المرحلة الأولى والثانية

### 1) طبقة البيانات المحلية الكاملة (Local-First CRUD + Seed Data)

تُخزَّن جميع البيانات داخل `.local-db/data.json` عبر [`src/lib/db.ts`](src/lib/db.ts) وتُهيَّأ تلقائياً ببيانات مصرية واقعية (مع ترحيل تلقائي آمن للأقسام الجديدة):

- **العقارات والسكن (`/properties` و`/properties/$id` و`/add-property`)**: 6 عقارات تجريبية مع رفع الصور وتقييم AI.
- **المواصلات والرحلات (`/services?tab=rides` و`/services/ride/$id`)**: إضافة، تعديل، حذف، وبحث مع **حد أقصى للسعر (Max Price Cap)** يمنع السائق من تخطيه.
- **أماكن المذاكرة (`/services?tab=study_spots` و`/services/study_spot/$id`)**: عرض ومواصفات WiFi والكهرباء ومستوى الهدوء.
- **عروض الطلاب (`/services?tab=offers` و`/services/offer/$id`)**: نسب الخصم، أكواد البرومو، والمخزون.
- **طلبات التوثيق (`/services?tab=verification`)**: إرسال طلبات اعتماد السائقين والملاك والأنشطة التجارية.
- **الشكاوى والبلاغات (`/admin`)**: تذاكر شكاوى متصلة مباشرة بشات المساعد الشخصي مع تعديل الحالة والحذف.
- **زر إعادة ضبط البيانات التجريبية (`Reset Demo Data`)** داخل لوحة الأدمن `/admin`.

### 2) طبقة الذكاء الاصطناعي القابلة للاستبدال (`src/lib/aiService.ts`)

تعمل حالياً بوضع **Mock Mode (Local)** ذكي يقرأ مباشرة من البيانات المحلية، بنفس الدوال والـ Interfaces المطلوبة للربط المستقبلي مع **Gemini API**:

- **ذكاء الإدارة (`Admin AI` داخل `/admin`):**
  - **تقييم تلقائي للعقارات**: Score من `100` + درجة الجودة + مقارنة بمتوسط أسعار نفس المنطقة من البيانات المحلية + ملاحظة مختصرة.
  - **مراقبة أسعار الرحلات (`Max Price Cap`)**: معادلة سقف سعري حسب المسافة تمنع السائق من تجاوزه عند الإضافة/التعديل، مع تنبيهات فورية للأدمن وزر **"ضبط للحد الأقصى"**.
  - **فرز طلبات التوثيق تلقائياً**: تصنيف الطلبات إلى **`سليم`** أو **`يحتاج مراجعة بشرية`** مع توضيح الأسباب بدقة (الرقم القومي المصري، الهاتف، البريد، اكتمال المستندات).
  - **جدول إدارة الشكاوى**: يميّز الشكاوى الواردة من شات المساعد (`من شات المساعد`) مع تغيير الحالة والحذف.
- **المساعد الشخصي للطالب (`Student AI Assistant Widget`):**
  - زر عائم في كل الصفحات (`مساعد سهل الذكي`).
  - بحث فعلي داخل السكن (حسب الميزانية والمنطقة)، المواصلات، أماكن المذاكرة، والعروض.
  - عرض النتائج كـ **بطاقات (Cards) قابلة للضغط** تفتح صفحة التفاصيل مباشرة.
  - **تحويل الشكوى إلى تذكرة تلقائياً**: عند وصف مشكلة في الشات يتم تسجيلها فوراً داخل جدول الشكاوى في `/admin`.

---

## التفعيل المستقبلي لـ Gemini API الحقيقي (اختياري)

المشروع يعمل الآن بالكامل دون أي مفتاح API. عند الرغبة في الانتقال لاحقاً من `Mock AI` إلى `Gemini API`:

1. انسخ ملف البيئة:
   ```bash
   cp .env.example .env.local
   ```
2. احصل على مفتاح API من [Google AI Studio](https://aistudio.google.com/apikey) ثم حدّث القيم داخل `.env.local`:
   ```env
   USE_MOCK_AI=false
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ```
3. أكمل استدعاء الشبكة الفعلي داخل دالة `requestGeminiCompletion` في [`src/lib/aiService.ts`](src/lib/aiService.ts) (محددة بتعليق `TODO`).

_(وبالمثل تم تحديد أماكن استبدال `db.ts` بـ **Supabase** عبر تعليقات `TODO` داخل `src/lib/db.ts` و`src/lib/api/platform-fn.ts` و`src/lib/api/properties-fn.ts`.)_

---

## التثبيت والتشغيل

```bash
git clone https://github.com/mhmedreded-ai/sahl-web.git
cd sahl-web

# تثبيت الاعتماديات
npm install

# تشغيل خادم التطوير
npm run dev
```

افتح `http://localhost:8080` في المتصفح.

### حساب المشرف التجريبي

| الدور                    | البريد الإلكتروني | كلمة المرور |
| :----------------------- | :---------------- | :---------- |
| **المشرف العام (Admin)** | `admin@test.com`  | `admin123`  |

---

## البناء والاختبارات

```bash
npm run format      # تنسيق الكود (Prettier)
npm run typecheck   # فحص الأنواع (TypeScript)
npm run lint        # فحص الجودة (ESLint)
npm run build       # بناء نسخة الإنتاج (Vite + SSR)
npm run test:e2e    # اختبارات Playwright الشاملة (مع تشغيل السيرفر على 127.0.0.1:8080)
node test-upload.mjs
```

---

## License

MIT License
