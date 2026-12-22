import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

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

type DB = {
  users: UserRecord[];
  profiles: ProfileRecord[];
  properties: PropertyRecord[];
  property_images: PropertyImageRecord[];
  visits: number;
  site_stats: { total_visits: number; daily_visits: Record<string, number> };
};

function buildSeedDb(): DB {
  const now = new Date().toISOString();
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
        created_at: new Date(Date.now() - 3600_000).toISOString(),
        updated_at: new Date(Date.now() - 3600_000).toISOString(),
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
        created_at: new Date(Date.now() - 7200_000).toISOString(),
        updated_at: new Date(Date.now() - 7200_000).toISOString(),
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
        created_at: new Date(Date.now() - 10800_000).toISOString(),
        updated_at: new Date(Date.now() - 10800_000).toISOString(),
      },
    ],
    property_images: [],
    visits: 0,
    site_stats: { total_visits: 0, daily_visits: {} },
  };
}

function load(): DB {
  ensure();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(raw) as DB;
  } catch {
    const seeded = buildSeedDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2));
    return seeded;
  }
}

function save(data: DB) {
  ensure();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function uid() {
  return crypto.randomUUID();
}

export type { DB };

export const db = {
  load,
  save,
  uid,
  uploadsDir: UPLOADS_DIR,
};
