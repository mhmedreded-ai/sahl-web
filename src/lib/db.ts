import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// TODO: استبدال قاعدة البيانات المحلية (Local JSON DB) بـ Supabase / PostgreSQL في بيئة الإنتاج.
const DB_DIR = path.join(process.cwd(), ".local-db");
const DB_FILE = path.join(DB_DIR, "data.json");
const UPLOADS_DIR = path.join(DB_DIR, "uploads");

function ensure() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export type PropertyRecord = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  type: string;
  listing_type: "sale" | "rent";
  price: number;
  rent_price_monthly: number | null;
  rent_price_yearly: number | null;
  location: string;
  city: string;
  area: number | null;
  bedrooms: number;
  bathrooms: number;
  contact_phone: string;
  status: string;
  is_featured: boolean;
  is_premium: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
  property_images?: PropertyImageRecord[];
};

export type PropertyImageRecord = {
  id: string;
  property_id: string;
  url: string;
  display_order: number;
  created_at: string;
};

export type RideRecord = {
  id: string;
  driver_name: string;
  driver_phone: string;
  title: string;
  from_location: string;
  to_location: string;
  city: string;
  distance_km: number;
  price: number;
  available_seats: number;
  departure_time: string;
  car_model: string;
  status: "active" | "full" | "flagged";
  created_at: string;
  updated_at: string;
};

export type StudySpotRecord = {
  id: string;
  name: string;
  city: string;
  location: string;
  hourly_price: number;
  has_wifi: boolean;
  has_power: boolean;
  noise_level: "quiet" | "moderate" | "lively";
  opening_hours: string;
  description: string;
  rating: number;
  created_at: string;
  updated_at: string;
};

export type OfferRecord = {
  id: string;
  title: string;
  vendor_name: string;
  category: "food" | "books" | "printing" | "tech" | "fitness";
  city: string;
  original_price: number;
  discount_price: number;
  discount_percent: number;
  promo_code: string;
  description: string;
  stock: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
};

export type VerificationRecord = {
  id: string;
  applicant_name: string;
  applicant_email: string;
  applicant_phone: string;
  role_requested: "driver" | "owner" | "business";
  national_id: string;
  document_name: string;
  document_complete: boolean;
  notes: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  updated_at: string;
};

export type ComplaintRecord = {
  id: string;
  reporter_name: string;
  reporter_email: string;
  category: "housing" | "ride" | "offer" | "study_spot" | "account" | "general";
  subject: string;
  message: string;
  source: "ai_chat" | "web_form";
  priority: "low" | "medium" | "high";
  status: "open" | "in_progress" | "resolved" | "dismissed";
  admin_reply?: string;
  created_at: string;
  updated_at: string;
};

export type ProfileRecord = {
  user_id: string;
  full_name: string;
  phone: string;
  email?: string;
  avatar?: string;
};

export type UserRecord = {
  id: string;
  email: string;
  is_admin?: boolean;
  user_metadata?: { full_name?: string; phone?: string };
  created_at: string;
};

export type DB = {
  users: UserRecord[];
  profiles: ProfileRecord[];
  properties: PropertyRecord[];
  property_images: PropertyImageRecord[];
  rides: RideRecord[];
  study_spots: StudySpotRecord[];
  offers: OfferRecord[];
  verifications: VerificationRecord[];
  complaints: ComplaintRecord[];
  visits: number;
  site_stats: { total_visits: number; daily_visits: Record<string, number> };
};

// إنشاء البيانات التجريبية الأولية (Seed Data) لكل أقسام منصة سهل.
export function buildSeedDb(): DB {
  const now = new Date().toISOString();
  const h = (hoursAgo: number) => new Date(Date.now() - hoursAgo * 3600_000).toISOString();
  const ownerId = "sahl-seed-owner";

  return {
    users: [],
    profiles: [
      {
        user_id: ownerId,
        full_name: "إدارة سهل العقارية",
        phone: "01090001234",
      },
    ],
    properties: [
      {
        id: "sahl-prop-dokki-apt",
        owner_id: ownerId,
        title: "شقة مفروشة قرب جامعة القاهرة — الدقي",
        description:
          "شقة هادئة ومفروشة بالكامل على بُعد دقائق من جامعة القاهرة ومحطة المترو، مجهزة بإنترنت سريع وتكييفات ومناسبة للطلاب والعائلات الصغيرة.",
        type: "apartment",
        listing_type: "rent",
        price: 114000,
        rent_price_monthly: 9500,
        rent_price_yearly: 114000,
        location: "الدقي، بالقرب من جامعة القاهرة",
        city: "الجيزة",
        area: 120,
        bedrooms: 3,
        bathrooms: 2,
        contact_phone: "01090001234",
        status: "available",
        is_featured: true,
        is_premium: true,
        view_count: 142,
        created_at: now,
        updated_at: now,
      },
      {
        id: "sahl-prop-dokki-studio",
        owner_id: ownerId,
        title: "شقة طلابية مودرن بشارع التحرير — الدقي",
        description:
          "شقة غرفتين قريبة من مترو الدقي والمواصلات العامة، مناسبة لسكن الطلاب وتتميز بتشطيب حديث ومطبخ مجهز.",
        type: "apartment",
        listing_type: "rent",
        price: 138000,
        rent_price_monthly: 11500,
        rent_price_yearly: 138000,
        location: "شارع التحرير، الدقي",
        city: "الجيزة",
        area: 95,
        bedrooms: 2,
        bathrooms: 1,
        contact_phone: "01090001234",
        status: "available",
        is_featured: false,
        is_premium: false,
        view_count: 87,
        created_at: h(1),
        updated_at: h(1),
      },
      {
        id: "sahl-prop-newcairo-villa",
        owner_id: ownerId,
        title: "فيلا مستقلة بحديقة خاصة — التجمع الخامس",
        description:
          "فيلا حديثة بتصميم عصري وتشطيب كامل في كمبوند هادئ بالقاهرة الجديدة، قريبة من الخدمات والجامعات الدولية والمحاور الرئيسية.",
        type: "villa",
        listing_type: "sale",
        price: 8900000,
        rent_price_monthly: null,
        rent_price_yearly: null,
        location: "التجمع الخامس، القاهرة الجديدة",
        city: "القاهرة",
        area: 310,
        bedrooms: 5,
        bathrooms: 4,
        contact_phone: "01090001234",
        status: "available",
        is_featured: true,
        is_premium: false,
        view_count: 98,
        created_at: h(2),
        updated_at: h(2),
      },
      {
        id: "sahl-prop-newcairo-apt",
        owner_id: ownerId,
        title: "شقة للبيع قرب الجامعة الأمريكية — التجمع الخامس",
        description:
          "شقة نصف تشطيب في موقع حيوي قريب من شارع التسعين والجامعة الأمريكية، مناسبة للسكن العائلي أو الاستثمار الطلابي.",
        type: "apartment",
        listing_type: "sale",
        price: 3200000,
        rent_price_monthly: null,
        rent_price_yearly: null,
        location: "التجمع الخامس، قرب التسعين",
        city: "القاهرة",
        area: 145,
        bedrooms: 3,
        bathrooms: 2,
        contact_phone: "01090001234",
        status: "available",
        is_featured: false,
        is_premium: false,
        view_count: 74,
        created_at: h(3),
        updated_at: h(3),
      },
      {
        id: "sahl-prop-nasrcity-shop",
        owner_id: ownerId,
        title: "محل تجاري بواجهة رئيسية — مدينة نصر",
        description:
          "محل تجاري مجهز بالكامل على شارع حيوي ذي حركة يومية مرتفعة، مثالي للأنشطة الخدمية أو الكافيهات أو المكتبات الطلابية.",
        type: "shop",
        listing_type: "rent",
        price: 216000,
        rent_price_monthly: 18000,
        rent_price_yearly: 216000,
        location: "شارع مصطفى النحاس، مدينة نصر",
        city: "القاهرة",
        area: 65,
        bedrooms: 0,
        bathrooms: 1,
        contact_phone: "01090001234",
        status: "available",
        is_featured: false,
        is_premium: false,
        view_count: 64,
        created_at: h(4),
        updated_at: h(4),
      },
      {
        id: "sahl-prop-zayed-office",
        owner_id: ownerId,
        title: "مكتب إداري مودرن — الشيخ زايد",
        description:
          "مكتب إداري جاهز للعمل الفوري بإطلالة مفتوحة في مبنى إداري متكامل الخدمات مع أمن ومواقف سيارات ومصاعد حديثة.",
        type: "office",
        listing_type: "sale",
        price: 3450000,
        rent_price_monthly: null,
        rent_price_yearly: null,
        location: "المحور المركزي، الشيخ زايد",
        city: "الجيزة",
        area: 95,
        bedrooms: 0,
        bathrooms: 2,
        contact_phone: "01090001234",
        status: "available",
        is_featured: false,
        is_premium: false,
        view_count: 51,
        created_at: h(5),
        updated_at: h(5),
      },
    ],
    property_images: [],
    rides: [
      {
        id: "sahl-ride-nasr-cu",
        driver_name: "كريم عبد الرحمن",
        driver_phone: "01012345678",
        title: "رحلة صباحية: مدينة نصر ← جامعة القاهرة",
        from_location: "مدينة نصر (عباس العقاد)",
        to_location: "جامعة القاهرة (البوابة الرئيسية)",
        city: "القاهرة",
        distance_km: 18,
        price: 45,
        available_seats: 3,
        departure_time: "07:30 صباحاً",
        car_model: "هيونداي إلنترا 2022",
        status: "active",
        created_at: now,
        updated_at: now,
      },
      {
        id: "sahl-ride-tagamoa-asu",
        driver_name: "محمود سالم",
        driver_phone: "01122334455",
        title: "توصيلة طلاب: التجمع الخامس ← جامعة عين شمس",
        from_location: "التجمع الخامس (شارع التسعين)",
        to_location: "جامعة عين شمس (العباسية)",
        city: "القاهرة",
        distance_km: 24,
        price: 60,
        available_seats: 2,
        departure_time: "08:00 صباحاً",
        car_model: "نيسان صني 2023",
        status: "active",
        created_at: h(2),
        updated_at: h(2),
      },
      {
        id: "sahl-ride-october-cu",
        driver_name: "أحمد حسن",
        driver_phone: "01233445566",
        title: "مشاركة سيارة: 6 أكتوبر ← جامعة القاهرة",
        from_location: "الحصري، 6 أكتوبر",
        to_location: "جامعة القاهرة",
        city: "الجيزة",
        distance_km: 32,
        price: 75,
        available_seats: 4,
        departure_time: "07:15 صباحاً",
        car_model: "كيا سيراتو 2021",
        status: "active",
        created_at: h(4),
        updated_at: h(4),
      },
      {
        id: "sahl-ride-maadi-smart",
        driver_name: "طارق نبيل",
        driver_phone: "01544556677",
        title: "رحلة سريعة: المعادي ← القرية الذكية",
        from_location: "المعادي (دجلة)",
        to_location: "القرية الذكية",
        city: "الجيزة",
        distance_km: 35,
        price: 220, // يتخطى الحد الأقصى المسموح به (140 ج.م لـ 35 كم) لاختبار تنبيهات الإدارة AI
        available_seats: 3,
        departure_time: "08:30 صباحاً",
        car_model: "إم جي 5 2024",
        status: "flagged",
        created_at: h(6),
        updated_at: h(6),
      },
    ],
    study_spots: [
      {
        id: "sahl-spot-dokki-hub",
        name: "مساحة سهل الهادئة — الدقي",
        city: "الجيزة",
        location: "شارع مصدق، الدقي (قرب محطة المترو)",
        hourly_price: 25,
        has_wifi: true,
        has_power: true,
        noise_level: "quiet",
        opening_hours: "9:00 صباحاً - 12:00 منتصف الليل",
        description:
          "غرف مذاكرة هادئة ومكيفة مع إنترنت فايبر ومقابس كهرباء لكل مقعد، مناسبة للتحضير للامتحانات والمذاكرة الفردية.",
        rating: 4.8,
        created_at: now,
        updated_at: now,
      },
      {
        id: "sahl-spot-nasr-cafe",
        name: "نوتس كافيه للمذاكرة — مدينة نصر",
        city: "القاهرة",
        location: "شارع مكرم عبيد، مدينة نصر",
        hourly_price: 35,
        has_wifi: true,
        has_power: true,
        noise_level: "moderate",
        opening_hours: "10:00 صباحاً - 2:00 صباحاً",
        description:
          "كافيه مخصص للطلاب والمشاريع الجماعية، يضم قاعات اجتماعات صغيرة ومشروبات بأسعار مخفضة لحاملي الكارنيه الجامعي.",
        rating: 4.5,
        created_at: h(2),
        updated_at: h(2),
      },
      {
        id: "sahl-spot-maadi-lib",
        name: "المكتبة الطلابية المجانية — المعادي",
        city: "القاهرة",
        location: "ميدان الحرية، المعادي",
        hourly_price: 0,
        has_wifi: true,
        has_power: false,
        noise_level: "quiet",
        opening_hours: "9:00 صباحاً - 8:00 مساءً",
        description:
          "قاعة قراءة مجانية تماماً وشديدة الهدوء تضم مراجع جامعية ومساحة مريحة للمذاكرة طوال أيام الأسبوع.",
        rating: 4.6,
        created_at: h(4),
        updated_at: h(4),
      },
      {
        id: "sahl-spot-zayed-cowork",
        name: "أفق وورك سبيس — الشيخ زايد",
        city: "الجيزة",
        location: "الممشى السياحي، الشيخ زايد",
        hourly_price: 40,
        has_wifi: true,
        has_power: true,
        noise_level: "lively",
        opening_hours: "8:00 صباحاً - 11:00 مساءً",
        description:
          "مساحة عمل مشتركة حديثة للعمل الجماعي والعصف الذهني مع إنترنت فائق السرعة وتراس مفتوح.",
        rating: 4.7,
        created_at: h(6),
        updated_at: h(6),
      },
    ],
    offers: [
      {
        id: "sahl-offer-dokki-meal",
        title: "وجبة طلابية متكاملة — خصم 30%",
        vendor_name: "مطعم لقمة سريعة",
        category: "food",
        city: "الجيزة",
        original_price: 120,
        discount_price: 84,
        discount_percent: 30,
        promo_code: "SAHLFOOD30",
        description: "وجبة غداء مشبعة للطلاب تشمل الطبق الرئيسي ومشروب عند إبراز كود الخصم.",
        stock: 50,
        expires_at: "2027-02-01",
        created_at: now,
        updated_at: now,
      },
      {
        id: "sahl-offer-cu-print",
        title: "طباعة وتغليف محاضرات — خصم 40%",
        vendor_name: "مركز النيل للطباعة",
        category: "printing",
        city: "الجيزة",
        original_price: 100,
        discount_price: 60,
        discount_percent: 40,
        promo_code: "SAHLPRINT40",
        description: "طباعة ملخصات ومشاريع التخرج ليزر أبيض وأسود أو ألوان قرب باب كلية الهندسة.",
        stock: 120,
        expires_at: "2027-03-15",
        created_at: h(2),
        updated_at: h(2),
      },
      {
        id: "sahl-offer-nasr-gym",
        title: "اشتراك جيم طلابي شهري — خصم 35%",
        vendor_name: "فيت زون مدينة نصر",
        category: "fitness",
        city: "القاهرة",
        original_price: 600,
        discount_price: 390,
        discount_percent: 35,
        promo_code: "SAHLFIT35",
        description: "اشتراك شهري شامل أجهزة الكارديو والحديد مع جلسة تقييم مجانية.",
        stock: 25,
        expires_at: "2027-01-30",
        created_at: h(4),
        updated_at: h(4),
      },
      {
        id: "sahl-offer-tagamoa-tech",
        title: "صيانة وتنظيف لابتوب للطلاب — خصم 25%",
        vendor_name: "تيك هب القاهرة الجديدة",
        category: "tech",
        city: "القاهرة",
        original_price: 400,
        discount_price: 300,
        discount_percent: 25,
        promo_code: "SAHLTECH25",
        description: "فحص شامل وتنظيف حراري وتثبيت برامج الدراسة بسرعة وجودة عالية.",
        stock: 30,
        expires_at: "2027-02-28",
        created_at: h(6),
        updated_at: h(6),
      },
    ],
    verifications: [
      {
        id: "sahl-ver-driver-ok",
        applicant_name: "يوسف محمد علي",
        applicant_email: "youssef.driver@example.com",
        applicant_phone: "01011223344",
        role_requested: "driver",
        national_id: "29805141234567",
        document_name: "رخصة قيادة سارية + صورة البطاقة.pdf",
        document_complete: true,
        notes: "سائق يومي على خط مدينة نصر - جامعة القاهرة ومستعد لتقديم الفيش الجنائي.",
        status: "pending",
        created_at: now,
        updated_at: now,
      },
      {
        id: "sahl-ver-owner-ok",
        applicant_name: "منى إبراهيم حسن",
        applicant_email: "mona.owner@example.com",
        applicant_phone: "01223344556",
        role_requested: "owner",
        national_id: "29001121234568",
        document_name: "عقد ملكية الوحدة بالدقي.pdf",
        document_complete: true,
        notes: "مالكة شقتين مفروشتين قرب جامعة القاهرة وأرغب في التوثيق.",
        status: "pending",
        created_at: h(3),
        updated_at: h(3),
      },
      {
        id: "sahl-ver-driver-review",
        applicant_name: "سامي فؤاد",
        applicant_email: "samy.driver@example.com",
        applicant_phone: "01199887766",
        role_requested: "driver",
        national_id: "2990512",
        document_name: "صورة-ناقصة.jpg",
        document_complete: false,
        notes: "سأرفع باقي الأوراق لاحقاً",
        status: "pending",
        created_at: h(5),
        updated_at: h(5),
      },
      {
        id: "sahl-ver-biz-review",
        applicant_name: "متجر",
        applicant_email: "biz-invalid-email",
        applicant_phone: "01999",
        role_requested: "business",
        national_id: "12345678901234",
        document_name: "",
        document_complete: false,
        notes: "",
        status: "pending",
        created_at: h(7),
        updated_at: h(7),
      },
    ],
    complaints: [
      {
        id: "sahl-cmp-ride-price",
        reporter_name: "سارة محمود",
        reporter_email: "sara.student@example.com",
        category: "ride",
        subject: "تجاوز سعر رحلة المعادي - القرية الذكية",
        message: "لاحظت أن سعر الرحلة المعروض 220 جنيه وهو أعلى بكثير من السقف المعتاد للمسافة.",
        source: "web_form",
        priority: "high",
        status: "open",
        created_at: h(1),
        updated_at: h(1),
      },
      {
        id: "sahl-cmp-housing-resolved",
        reporter_name: "عمر خالد",
        reporter_email: "omar.student@example.com",
        category: "housing",
        subject: "تحديث رقم التواصل في إعلان الدقي",
        message: "الرقم الموجود كان غير متاح وقت الاتصال صباحاً.",
        source: "ai_chat",
        priority: "medium",
        status: "resolved",
        admin_reply: "تم تحديث رقم التواصل مع المالك والتحقق منه.",
        created_at: h(12),
        updated_at: h(8),
      },
    ],
    visits: 0,
    site_stats: { total_visits: 0, daily_visits: {} },
  };
}

// تحميل البيانات المحلية مع ترحيل تلقائي آمن للأقسام الجديدة إن كانت ناقصة.
function load(): DB {
  ensure();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DB>;
    const seed = buildSeedDb();
    let changed = false;

    const merged: DB = {
      users: parsed.users ?? seed.users,
      profiles: parsed.profiles ?? seed.profiles,
      properties: parsed.properties ?? seed.properties,
      property_images: parsed.property_images ?? seed.property_images,
      rides: Array.isArray(parsed.rides) ? parsed.rides : ((changed = true), seed.rides),
      study_spots: Array.isArray(parsed.study_spots)
        ? parsed.study_spots
        : ((changed = true), seed.study_spots),
      offers: Array.isArray(parsed.offers) ? parsed.offers : ((changed = true), seed.offers),
      verifications: Array.isArray(parsed.verifications)
        ? parsed.verifications
        : ((changed = true), seed.verifications),
      complaints: Array.isArray(parsed.complaints)
        ? parsed.complaints
        : ((changed = true), seed.complaints),
      visits: parsed.visits ?? 0,
      site_stats: parsed.site_stats ?? { total_visits: 0, daily_visits: {} },
    };

    if (changed) {
      fs.writeFileSync(DB_FILE, JSON.stringify(merged, null, 2));
    }
    return merged;
  } catch {
    const seeded = buildSeedDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2));
    return seeded;
  }
}

// حفظ حالة قاعدة البيانات المحلية في .local-db/data.json.
function save(data: DB) {
  ensure();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// إعادة ضبط قاعدة البيانات إلى البيانات التجريبية الأولية (Reset Demo Data).
function reset(): DB {
  const seeded = buildSeedDb();
  save(seeded);
  return seeded;
}

function uid() {
  return crypto.randomUUID();
}

export const db = {
  load,
  save,
  reset,
  uid,
  uploadsDir: UPLOADS_DIR,
};
