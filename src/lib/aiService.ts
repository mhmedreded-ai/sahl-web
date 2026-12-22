import type {
  ComplaintRecord,
  DB,
  OfferRecord,
  PropertyRecord,
  RideRecord,
  StudySpotRecord,
  VerificationRecord,
} from "@/lib/db";

/**
 * SAHL AI Service — طبقة الذكاء الاصطناعي القابلة للاستبدال (Replaceable AI Layer)
 * تعمل حالياً في وضع Mock / Test المحلي بدون أي مفاتيح API خارجية.
 * TODO: للتبديل إلى Gemini API الحقيقي، اضبط USE_MOCK_AI=false و GEMINI_API_KEY في ملف .env.local
 */

export type AiEngineMode = "mock" | "gemini";

export interface AiRuntimeConfig {
  mode: AiEngineMode;
  isMockMode: boolean;
  model: string;
  hasApiKey: boolean;
  modeLabel: string;
}

export interface PropertyAiEvaluation {
  propertyId: string;
  score: number;
  grade: "ممتاز" | "جيد جداً" | "مقبول" | "يحتاج تحسين";
  areaAveragePrice: number;
  priceDeltaPercent: number;
  comparisonLabel: string;
  summaryNote: string;
  engine: AiEngineMode;
}

export interface RidePriceCapResult {
  distanceKm: number;
  maxAllowedPrice: number;
  recommendedPrice: number;
  formulaNote: string;
}

export interface RidePriceValidation {
  valid: boolean;
  maxAllowedPrice: number;
  recommendedPrice: number;
  errorMessage?: string;
}

export interface RidePriceAudit {
  rideId: string;
  isAnomaly: boolean;
  severity: "ok" | "warning" | "critical";
  maxAllowedPrice: number;
  recommendedPrice: number;
  excessAmount: number;
  note: string;
  engine: AiEngineMode;
}

export interface VerificationAiTriage {
  verificationId: string;
  decision: "سليم" | "يحتاج مراجعة بشرية";
  confidence: number;
  reasons: string[];
  engine: AiEngineMode;
}

export interface AssistantResultCard {
  id: string;
  kind: "property" | "ride" | "study_spot" | "offer";
  kindLabel: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  href: string;
  badge?: string;
}

export interface ComplaintDraft {
  category: ComplaintRecord["category"];
  priority: ComplaintRecord["priority"];
  subject: string;
  message: string;
}

export interface StudentChatResponse {
  reply: string;
  intent: "search" | "complaint" | "help";
  results: AssistantResultCard[];
  complaintDraft?: ComplaintDraft;
  engine: AiEngineMode;
}

// قراءة إعدادات AI بأمان على السيرفر والعميل بدون كسر الـ client bundle.
export function getAiRuntimeConfig(): AiRuntimeConfig {
  const env = typeof process !== "undefined" ? process.env : undefined;
  const rawMockFlag = env?.USE_MOCK_AI?.toLowerCase();
  const apiKey = env?.GEMINI_API_KEY?.trim() ?? "";
  const model = env?.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const isMockMode = rawMockFlag !== "false" || apiKey.length === 0;
  const mode: AiEngineMode = isMockMode ? "mock" : "gemini";

  return {
    mode,
    isMockMode,
    model,
    hasApiKey: apiKey.length > 0,
    modeLabel: isMockMode ? "Mock Mode (Local)" : `Gemini API (${model})`,
  };
}

// TODO: تفعيل الاستدعاء الفعلي لـ Gemini API هنا عند ضبط USE_MOCK_AI=false و GEMINI_API_KEY في .env.local.
export async function requestGeminiCompletion(_prompt: string): Promise<string | null> {
  const config = getAiRuntimeConfig();
  if (config.isMockMode) return null;

  // Placeholder adapter: يرجع null حالياً للرجوع الآمن إلى منطق Mock حتى إضافة الربط الشبكي.
  return null;
}

// تطبيع النص العربي والأرقام الهندية لتحسين دقة البحث داخل الشات المحلي.
export function normalizeArabic(input: string): string {
  const easternDigits = "٠١٢٣٤٥٦٧٨٩";
  let text = input.toLowerCase();
  for (let i = 0; i < 10; i++) {
    text = text.replaceAll(easternDigits[i], String(i));
  }
  return text
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ًٌٍَُِّْ]/g, "")
    .trim();
}

// تقييم عقار تلقائياً ومقارنة سعره بمتوسط نفس المنطقة من البيانات المحلية (Admin AI).
export function evaluatePropertyWithAI(
  property: PropertyRecord,
  allProperties: PropertyRecord[],
): PropertyAiEvaluation {
  const config = getAiRuntimeConfig();
  const unitPrice = (p: PropertyRecord) =>
    p.listing_type === "rent" ? Number(p.rent_price_monthly ?? p.price) : Number(p.price);

  const normLoc = (p: PropertyRecord) => normalizeArabic(`${p.city} ${p.location}`);
  const targetLoc = normLoc(property);

  const sameAreaPeers = allProperties.filter((p) => {
    if (p.listing_type !== property.listing_type || p.type !== property.type) return false;
    const pCity = normalizeArabic(p.city || "");
    const tCity = normalizeArabic(property.city || "");
    if (tCity && pCity && pCity === tCity) return true;
    return targetLoc.includes("دقي") && normLoc(p).includes("دقي");
  });

  const peers =
    sameAreaPeers.length >= 2
      ? sameAreaPeers
      : allProperties.filter(
            (p) => p.listing_type === property.listing_type && p.type === property.type,
          ).length > 0
        ? allProperties.filter(
            (p) => p.listing_type === property.listing_type && p.type === property.type,
          )
        : allProperties.filter((p) => p.listing_type === property.listing_type);

  const validPeers = peers.filter((p) => unitPrice(p) > 0);
  const currentPrice = unitPrice(property);
  const areaAveragePrice =
    validPeers.length > 0
      ? Math.round(validPeers.reduce((sum, p) => sum + unitPrice(p), 0) / validPeers.length)
      : currentPrice;

  const priceDeltaPercent =
    areaAveragePrice > 0
      ? Math.round(((currentPrice - areaAveragePrice) / areaAveragePrice) * 100)
      : 0;

  // نقاط عدالة السعر (40 نقطة)
  let priceScore = 30;
  if (priceDeltaPercent <= -5) priceScore = 40;
  else if (priceDeltaPercent <= 8) priceScore = 35;
  else if (priceDeltaPercent <= 20) priceScore = 24;
  else priceScore = 14;

  // نقاط اكتمال البيانات (35 نقطة)
  let dataScore = 0;
  if ((property.description ?? "").trim().length >= 25) dataScore += 10;
  if (property.area && property.area > 0) dataScore += 7;
  if (property.contact_phone.trim().length >= 8) dataScore += 7;
  if (property.city.trim().length > 0) dataScore += 6;
  if (property.bedrooms > 0 || property.bathrooms > 0) dataScore += 5;

  // نقاط جودة وتميز الإعلان (25 نقطة)
  let qualityScore = 10;
  if (property.is_premium) qualityScore += 8;
  if (property.is_featured) qualityScore += 4;
  if ((property.view_count ?? 0) >= 50) qualityScore += 3;

  const score = Math.min(100, Math.max(20, priceScore + dataScore + qualityScore));
  const grade: PropertyAiEvaluation["grade"] =
    score >= 85 ? "ممتاز" : score >= 70 ? "جيد جداً" : score >= 55 ? "مقبول" : "يحتاج تحسين";

  const areaName = property.city || "نفس الفئة";
  const comparisonLabel =
    validPeers.length <= 1
      ? `لا توجد مقارنات كافية في ${areaName}`
      : Math.abs(priceDeltaPercent) <= 3
        ? `قريب من متوسط ${areaName}`
        : priceDeltaPercent < 0
          ? `أقل من متوسط ${areaName} بـ ${Math.abs(priceDeltaPercent)}%`
          : `أعلى من متوسط ${areaName} بـ ${priceDeltaPercent}%`;

  const missing: string[] = [];
  if ((property.description ?? "").trim().length < 25) missing.push("وصف أطول");
  if (!property.area) missing.push("المساحة");
  if (!property.contact_phone.trim()) missing.push("رقم التواصل");

  const summaryNote =
    missing.length > 0
      ? `مقارنة بالمنطقة السعر ${comparisonLabel}؛ يوصى بإضافة ${missing.join(" و")}.`
      : priceDeltaPercent > 15
        ? `السعر مرتفع نسبياً (${comparisonLabel})؛ راجع تنافسية التسعير.`
        : priceDeltaPercent < -5
          ? `صفقة تنافسية (${comparisonLabel}) وبيانات الإعلان مكتملة.`
          : `تسعير متوازن (${comparisonLabel}) وجودة بيانات جيدة.`;

  return {
    propertyId: property.id,
    score,
    grade,
    areaAveragePrice,
    priceDeltaPercent,
    comparisonLabel,
    summaryNote,
    engine: config.mode,
  };
}

// حساب الحد الأقصى لسعر الرحلة (Max Price Cap) بناءً على المسافة بالكيلومتر.
export function calculateRideMaxPriceCap(distanceKm: number): RidePriceCapResult {
  const safeKm = Math.max(1, Number(distanceKm) || 1);
  const rawMax = 15 + safeKm * 3.5;
  const maxAllowedPrice = Math.max(30, Math.ceil(rawMax / 5) * 5);
  const recommendedPrice = Math.max(20, Math.round((10 + safeKm * 2.3) / 5) * 5);

  return {
    distanceKm: safeKm,
    maxAllowedPrice,
    recommendedPrice,
    formulaNote: `سقف السعر لمسافة ${safeKm} كم هو ${maxAllowedPrice} ج.م (الموصى به: ${recommendedPrice} ج.م)`,
  };
}

// التحقق من سعر الرحلة ومنع السائق من تجاوز الحد الأقصى المسموح به.
export function validateRidePrice(distanceKm: number, price: number): RidePriceValidation {
  const cap = calculateRideMaxPriceCap(distanceKm);
  const numericPrice = Number(price);

  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return {
      valid: false,
      maxAllowedPrice: cap.maxAllowedPrice,
      recommendedPrice: cap.recommendedPrice,
      errorMessage: "أدخل سعراً صحيحاً أكبر من صفر.",
    };
  }

  if (numericPrice > cap.maxAllowedPrice) {
    return {
      valid: false,
      maxAllowedPrice: cap.maxAllowedPrice,
      recommendedPrice: cap.recommendedPrice,
      errorMessage: `السعر (${numericPrice} ج.م) يتجاوز الحد الأقصى المسموح به لمسافة ${cap.distanceKm} كم وهو ${cap.maxAllowedPrice} ج.م.`,
    };
  }

  return {
    valid: true,
    maxAllowedPrice: cap.maxAllowedPrice,
    recommendedPrice: cap.recommendedPrice,
  };
}

// تدقيق أسعار الرحلات لاكتشاف الأسعار الشاذة وإظهار تنبيه للأدمن.
export function evaluateRidePricingWithAI(ride: RideRecord): RidePriceAudit {
  const config = getAiRuntimeConfig();
  const cap = calculateRideMaxPriceCap(ride.distance_km);

  if (ride.price > cap.maxAllowedPrice) {
    const excessAmount = ride.price - cap.maxAllowedPrice;
    return {
      rideId: ride.id,
      isAnomaly: true,
      severity: "critical",
      maxAllowedPrice: cap.maxAllowedPrice,
      recommendedPrice: cap.recommendedPrice,
      excessAmount,
      note: `تنبيه AI: السعر أعلى من الحد الأقصى (${cap.maxAllowedPrice} ج.م) بزيادة قدرها ${excessAmount} ج.م لمسافة ${ride.distance_km} كم.`,
      engine: config.mode,
    };
  }

  if (ride.price < 10) {
    return {
      rideId: ride.id,
      isAnomaly: true,
      severity: "warning",
      maxAllowedPrice: cap.maxAllowedPrice,
      recommendedPrice: cap.recommendedPrice,
      excessAmount: 0,
      note: "تنبيه AI: السعر منخفض بشكل غير معتاد، يُنصح بالتحقق من بيانات الرحلة.",
      engine: config.mode,
    };
  }

  return {
    rideId: ride.id,
    isAnomaly: false,
    severity: "ok",
    maxAllowedPrice: cap.maxAllowedPrice,
    recommendedPrice: cap.recommendedPrice,
    excessAmount: 0,
    note: `سعر مناسب ضمن الحد الأقصى (${cap.maxAllowedPrice} ج.م).`,
    engine: config.mode,
  };
}

// فرز طلبات التوثيق تلقائياً إلى "سليم" أو "يحتاج مراجعة بشرية" مع ذكر السبب.
export function triageVerificationWithAI(verification: VerificationRecord): VerificationAiTriage {
  const config = getAiRuntimeConfig();
  const reasons: string[] = [];

  const nameParts = verification.applicant_name.trim().split(/\s+/).filter(Boolean);
  if (nameParts.length < 2) {
    reasons.push("الاسم غير مكتمل (مطلوب اسم ثنائي على الأقل).");
  }
  if (!/^[23]\d{13}$/.test(verification.national_id.trim())) {
    reasons.push("الرقم القومي غير مطابق للصيغة المصرية (14 رقماً يبدأ بـ 2 أو 3).");
  }
  if (!/^01[0125]\d{8}$/.test(verification.applicant_phone.trim())) {
    reasons.push("رقم الهاتف غير صالح (يجب أن يكون 11 رقماً مصرياً).");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verification.applicant_email.trim())) {
    reasons.push("صيغة البريد الإلكتروني غير صحيحة.");
  }
  if (!verification.document_complete || verification.document_name.trim().length < 3) {
    reasons.push("المستندات المرفقة غير مكتملة أو غير محددة.");
  }
  if (verification.notes.trim().length < 5) {
    reasons.push("لا توجد ملاحظات تعريفية كافية عن مقدم الخدمة.");
  }

  const isClean = reasons.length === 0;
  return {
    verificationId: verification.id,
    decision: isClean ? "سليم" : "يحتاج مراجعة بشرية",
    confidence: isClean ? 94 : 91,
    reasons: isClean
      ? ["جميع البيانات الأساسية والرقم القومي والمستندات مكتملة ومطابقة."]
      : reasons,
    engine: config.mode,
  };
}

// استخراج الميزانية الرقمية من سؤال الطالب (مثال: "أقل من 10000" أو "تحت 50 جنيه").
function extractBudget(normalized: string): number | null {
  const thousandMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(الاف|الف|k)/);
  if (thousandMatch) {
    return Math.round(Number(thousandMatch[1]) * 1000);
  }
  const match = normalized.match(
    /(?:اقل من|تحت|ميزانيه|بحد اقصي|سعر|بـ|ب|حوالي)?\s*(\d{2,7})\s*(?:جنيه|ج\.م|جم|egp)?/,
  );
  if (match) {
    const val = Number(match[1]);
    return Number.isFinite(val) ? val : null;
  }
  return null;
}

const KNOWN_AREAS = [
  "الدقي",
  "جامعة القاهرة",
  "القاهرة الجديدة",
  "التجمع الخامس",
  "التجمع",
  "مدينة نصر",
  "المعادي",
  "الشيخ زايد",
  "6 أكتوبر",
  "اكتوبر",
  "القرية الذكية",
  "عين شمس",
  "الجيزة",
  "القاهرة",
];

function extractAreas(normalized: string): string[] {
  return KNOWN_AREAS.filter((area) => normalized.includes(normalizeArabic(area)));
}

function detectComplaintCategory(normalized: string): ComplaintRecord["category"] {
  if (/سائق|رحل|مواصل|عربي|سيار|سعر.*رحل|اجر/.test(normalized)) return "ride";
  if (/شقه|سكن|فيلا|عقار|مالك|ايجار|محل|مكتب/.test(normalized)) return "housing";
  if (/عرض|خصم|كود|متجر|مطعم|طباع/.test(normalized)) return "offer";
  if (/مذاكر|كافيه|مكتب.*مذاكر|واي فاي|انترنت/.test(normalized)) return "study_spot";
  if (/حساب|دخول|تسجيل|باسورد|كلمه مرور/.test(normalized)) return "account";
  return "general";
}

// معالجة محادثة المساعد الشخصي للطالب (بحث فعلي + تحويل الشكاوى إلى تذاكر).
// TODO: استبدال منطق التحليل المحلي (Intent Detection) بـ Gemini API مع Function Calling عند الربط الإنتاجي.
export function handleStudentChat(message: string, snapshot: DB): StudentChatResponse {
  const config = getAiRuntimeConfig();
  const normalized = normalizeArabic(message);

  // 1) اكتشاف نية الشكوى أو البلاغ وتحويلها مباشرة إلى تذكرة في لوحة الأدمن
  const isComplaint =
    /شكوي|مشكله|بلاغ|نصب|احتيال|اشتكي|تذكره|عطل|تاخر|استياء|معامله سيئه|طلب سعر اعلي|complaint|report|issue|problem/.test(
      normalized,
    );

  if (isComplaint) {
    const category = detectComplaintCategory(normalized);
    const highPriority = /نصب|احتيال|اعلي|مرتفع|خطير|سرق|تهديد|urgent/.test(normalized);
    const shortSubject =
      message.trim().length > 52 ? `${message.trim().slice(0, 52)}...` : message.trim();

    return {
      intent: "complaint",
      engine: config.mode,
      results: [],
      complaintDraft: {
        category,
        priority: highPriority ? "high" : "medium",
        subject: shortSubject || "شكوى جديدة عبر مساعد سهل",
        message: message.trim(),
      },
      reply:
        "تم تسجيل شكواك تلقائياً كـ تذكرة رسمية داخل لوحة تحكم الإدارة، وسيقوم فريق سهل بمراجعتها والرد عليك في أقرب وقت.",
    };
  }

  const budget = extractBudget(normalized);
  const matchedAreas = extractAreas(normalized);

  const wantsProperty = /شقه|سكن|فيلا|عقار|محل|مكتب اداري|ايجار|للبيع|غرف|استوديو/.test(normalized);
  const wantsRide = /مواصل|رحل|توصيل|عربي|سيار|جامع|مشوار|مقعد/.test(normalized);
  const wantsStudy = /مذاكر|مكتب|وورك سبيس|هادئ|هدوء|كافيه|قراء|امتحان/.test(normalized);
  const wantsOffer = /عرض|عروض|خصم|تخفيض|كود|وجب|طباع|جيم|لابتوب/.test(normalized);
  const searchAll = !wantsProperty && !wantsRide && !wantsStudy && !wantsOffer;

  const cards: AssistantResultCard[] = [];

  // 2) البحث داخل العقارات والسكن
  if (wantsProperty || searchAll) {
    const matches = snapshot.properties.filter((p) => {
      const hay = normalizeArabic(`${p.title} ${p.description} ${p.location} ${p.city}`);
      const areaOk =
        matchedAreas.length === 0 || matchedAreas.some((a) => hay.includes(normalizeArabic(a)));
      const effectivePrice =
        p.listing_type === "rent" ? Number(p.rent_price_monthly ?? p.price) : Number(p.price);
      const budgetOk = budget === null || effectivePrice <= budget;
      const rentHint = /ايجار|مفروش|طلاب/.test(normalized) ? p.listing_type === "rent" : true;
      return areaOk && budgetOk && rentHint;
    });

    for (const p of matches.slice(0, 4)) {
      const isRent = p.listing_type === "rent";
      const val = isRent ? Number(p.rent_price_monthly ?? p.price) : Number(p.price);
      cards.push({
        id: p.id,
        kind: "property",
        kindLabel: isRent ? "سكن للإيجار" : "عقار للبيع",
        title: p.title,
        subtitle: p.location,
        priceLabel: isRent
          ? `${val.toLocaleString("ar-EG")} ج.م / شهر`
          : `${val.toLocaleString("ar-EG")} ج.م`,
        href: `/properties/${p.id}`,
        badge: p.is_premium ? "مميز" : undefined,
      });
    }
  }

  // 3) البحث داخل الرحلات والمواصلات
  if (wantsRide || searchAll) {
    const matches = snapshot.rides.filter((r) => {
      const hay = normalizeArabic(`${r.title} ${r.from_location} ${r.to_location} ${r.city}`);
      const areaOk =
        matchedAreas.length === 0 || matchedAreas.some((a) => hay.includes(normalizeArabic(a)));
      const budgetOk = budget === null || r.price <= budget;
      return areaOk && budgetOk;
    });

    for (const r of matches.slice(0, 3)) {
      cards.push({
        id: r.id,
        kind: "ride",
        kindLabel: "مواصلات",
        title: r.title,
        subtitle: `${r.departure_time} · ${r.available_seats} مقاعد`,
        priceLabel: `${r.price} ج.م`,
        href: `/services/ride/${r.id}`,
      });
    }
  }

  // 4) البحث داخل أماكن المذاكرة
  if (wantsStudy || searchAll) {
    const matches = snapshot.study_spots.filter((s) => {
      const hay = normalizeArabic(`${s.name} ${s.location} ${s.city} ${s.description}`);
      const areaOk =
        matchedAreas.length === 0 || matchedAreas.some((a) => hay.includes(normalizeArabic(a)));
      const quietOk = /هادئ|هدوء/.test(normalized) ? s.noise_level === "quiet" : true;
      const budgetOk = budget === null || s.hourly_price <= budget;
      return areaOk && quietOk && budgetOk;
    });

    for (const s of matches.slice(0, 3)) {
      cards.push({
        id: s.id,
        kind: "study_spot",
        kindLabel: "مكان مذاكرة",
        title: s.name,
        subtitle: `${s.location} · تقييم ${s.rating}`,
        priceLabel: s.hourly_price === 0 ? "مجاني" : `${s.hourly_price} ج.م / ساعة`,
        href: `/services/study_spot/${s.id}`,
        badge: s.noise_level === "quiet" ? "هادئ" : undefined,
      });
    }
  }

  // 5) البحث داخل عروض الطلاب
  if (wantsOffer || searchAll) {
    const matches = snapshot.offers.filter((o) => {
      const hay = normalizeArabic(`${o.title} ${o.vendor_name} ${o.city} ${o.description}`);
      const areaOk =
        matchedAreas.length === 0 || matchedAreas.some((a) => hay.includes(normalizeArabic(a)));
      const budgetOk = budget === null || o.discount_price <= budget;
      return areaOk && budgetOk;
    });

    for (const o of matches.slice(0, 3)) {
      cards.push({
        id: o.id,
        kind: "offer",
        kindLabel: "عرض طلابي",
        title: o.title,
        subtitle: `${o.vendor_name} · كود: ${o.promo_code}`,
        priceLabel: `${o.discount_price} ج.م (خصم ${o.discount_percent}%)`,
        href: `/services/offer/${o.id}`,
      });
    }
  }

  // Fallback إذا لم تُطابق كلمات محددة
  if (cards.length === 0 && normalized.length < 4) {
    return {
      intent: "help",
      engine: config.mode,
      results: [],
      reply:
        "أهلاً بك في مساعد سهل الذكي! يمكنك سؤالي عن:\n• سكن أو شقق (مثال: شقة في الدقي أقل من 10000)\n• مواصلات لجامعتك\n• أماكن مذاكرة هادئة\n• عروض وخصومات الطلاب\n• أو وصف أي مشكلة لتسجيل شكوى فورية.",
    };
  }

  if (cards.length === 0) {
    return {
      intent: "search",
      engine: config.mode,
      results: [],
      reply:
        "لم أجد نتائج مطابقة تماماً لهذا البحث في البيانات المحلية الحالية. جرّب زيادة الميزانية أو البحث باسم منطقة أخرى مثل الدقي أو التجمع الخامس أو مدينة نصر.",
    };
  }

  const filterNote = [
    matchedAreas.length > 0 ? `في ${matchedAreas[0]}` : "",
    budget !== null ? `بحد أقصى ${budget.toLocaleString("ar-EG")} ج.م` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    intent: "search",
    engine: config.mode,
    results: cards.slice(0, 6),
    reply: `وجدت لك ${Math.min(cards.length, 6)} نتيجة مناسبة ${filterNote ? `${filterNote} ` : ""}من بيانات منصة سهل — اضغط على أي بطاقة لفتح التفاصيل مباشرة.`,
  };
}
