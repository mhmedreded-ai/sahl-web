import { createServerFn } from "@tanstack/react-start";
import { db, type PropertyImageRecord, type PropertyRecord } from "@/lib/db";

type UploadedImageInput = {
  fileName: string;
  mimeType: string;
  fileBase64: string;
  order: number;
};

export type CreatePropertyInput = {
  owner_id: string;
  title: string;
  description?: string;
  type: string;
  listing_type?: "sale" | "rent";
  price: number;
  rent_price_monthly?: number | null;
  rent_price_yearly?: number | null;
  location: string;
  city?: string;
  area?: number | null;
  bedrooms?: number;
  bathrooms?: number;
  contact_phone?: string;
  images?: UploadedImageInput[];
};

export type UpdatePropertyPriceInput = {
  propertyId: string;
  price?: number;
  rent_price_monthly?: number;
  rent_price_yearly?: number;
};

function sortImages(images: PropertyImageRecord[], propertyId: string): PropertyImageRecord[] {
  return images
    .filter((img) => String(img.property_id) === String(propertyId))
    .sort((a, b) => a.display_order - b.display_order);
}

// TODO: استبدال استعلامات db المحلية بـ Supabase client عند الانتقال للإنتاج.
// جلب قائمة العقارات مع ترتيب المميز والأحدث أولاً وإرفاق الصور.
export const listProperties = createServerFn({ method: "GET" }).handler(async () => {
  const data = db.load();
  const items: PropertyRecord[] = [...data.properties]
    .sort((a, b) => {
      if (Boolean(a.is_premium) !== Boolean(b.is_premium)) return a.is_premium ? -1 : 1;
      return a.created_at > b.created_at ? -1 : 1;
    })
    .map((p) => ({
      ...p,
      property_images: sortImages(data.property_images ?? [], p.id),
    }));
  return { data: items, error: null };
});

export const getProperty = createServerFn({ method: "GET" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    const found = d.properties.find((p) => String(p.id) === id) ?? null;
    if (!found) {
      return { data: null, error: null };
    }
    const prop: PropertyRecord = {
      ...found,
      property_images: sortImages(d.property_images ?? [], found.id),
    };
    return { data: prop, error: null };
  });

export const createProperty = createServerFn({ method: "POST" })
  .inputValidator((input: CreatePropertyInput) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const now = new Date().toISOString();
    const prop: PropertyRecord = {
      id: db.uid(),
      owner_id: input.owner_id,
      title: input.title,
      description: input.description ?? "",
      type: input.type,
      listing_type: input.listing_type ?? "sale",
      price: Number(input.price),
      rent_price_monthly: input.rent_price_monthly ? Number(input.rent_price_monthly) : null,
      rent_price_yearly: input.rent_price_yearly ? Number(input.rent_price_yearly) : null,
      location: input.location,
      city: input.city ?? "",
      area: input.area ? Number(input.area) : null,
      bedrooms: input.bedrooms ? Number(input.bedrooms) : 0,
      bathrooms: input.bathrooms ? Number(input.bathrooms) : 0,
      contact_phone: input.contact_phone ?? "",
      status: "available",
      is_featured: false,
      is_premium: false,
      view_count: 0,
      created_at: now,
      updated_at: now,
    };
    d.properties.push(prop);

    if (Array.isArray(input.images)) {
      for (const img of input.images) {
        d.property_images.push({
          id: db.uid(),
          property_id: prop.id,
          url: `data:${img.mimeType};base64,${img.fileBase64}`,
          display_order: img.order,
          created_at: now,
        });
      }
    }

    db.save(d);
    return { data: prop, error: null };
  });

export const deleteProperty = createServerFn({ method: "POST" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    d.properties = d.properties.filter((p) => p.id !== id);
    d.property_images = d.property_images.filter((img) => img.property_id !== id);
    db.save(d);
    return { error: null };
  });

export const signUpUser = createServerFn({ method: "POST" }).handler(async () => {
  return { error: { message: "الرجاء استخدام صفحة التسجيل" } };
});

export const signInUser = createServerFn({ method: "POST" }).handler(async () => {
  return { error: { message: "الرجاء استخدام صفحة الدخول" } };
});

export const getProfile = createServerFn({ method: "GET" })
  .inputValidator((userId: string) => String(userId ?? ""))
  .handler(async ({ data: userId }) => {
    const d = db.load();
    const profile = d.profiles.find((p) => String(p.user_id) === userId) ?? null;
    return { data: profile, error: null };
  });

export const getAdminStats = createServerFn({ method: "GET" }).handler(async () => {
  const d = db.load();
  const today = new Date().toISOString().slice(0, 10);
  return {
    data: {
      total_visits: d.site_stats.total_visits,
      today_visits: d.site_stats.daily_visits[today] ?? 0,
      total_users: d.users.length,
      total_properties: d.properties.length,
      total_images: d.property_images.length,
      properties: d.properties.map((p) => ({
        id: p.id,
        title: p.title,
        view_count: p.view_count ?? 0,
        is_premium: p.is_premium ?? false,
        is_featured: p.is_featured ?? false,
        price: p.price,
        listing_type: p.listing_type,
        type: p.type,
        owner_id: p.owner_id,
        created_at: p.created_at,
      })),
      users: d.users.map((u) => ({
        id: u.id,
        email: u.email,
        is_admin: u.is_admin ?? false,
        full_name: u.user_metadata?.full_name ?? "",
        created_at: u.created_at,
      })),
    },
    error: null,
  };
});

export const togglePremium = createServerFn({ method: "POST" })
  .inputValidator((input: { propertyId: string }) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const prop = d.properties.find((p) => p.id === input.propertyId);
    if (!prop) return { error: { message: "العقار غير موجود" } };
    prop.is_premium = !prop.is_premium;
    db.save(d);
    return { data: { is_premium: prop.is_premium }, error: null };
  });

export const toggleFeatured = createServerFn({ method: "POST" })
  .inputValidator((input: { propertyId: string }) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const prop = d.properties.find((p) => p.id === input.propertyId);
    if (!prop) return { error: { message: "العقار غير موجود" } };
    prop.is_featured = !prop.is_featured;
    db.save(d);
    return { data: { is_featured: prop.is_featured }, error: null };
  });

export const updatePropertyPrice = createServerFn({ method: "POST" })
  .inputValidator((input: UpdatePropertyPriceInput) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const prop = d.properties.find((p) => p.id === input.propertyId);
    if (!prop) return { error: { message: "العقار غير موجود" } };
    if (input.price !== undefined) prop.price = Number(input.price);
    if (input.rent_price_monthly !== undefined) {
      prop.rent_price_monthly = Number(input.rent_price_monthly);
    }
    if (input.rent_price_yearly !== undefined) {
      prop.rent_price_yearly = Number(input.rent_price_yearly);
    }
    prop.updated_at = new Date().toISOString();
    db.save(d);
    return { data: prop, error: null };
  });

export const trackVisit = createServerFn({ method: "POST" }).handler(async () => {
  const d = db.load();
  d.visits = (d.visits ?? 0) + 1;
  d.site_stats.total_visits = (d.site_stats.total_visits ?? 0) + 1;
  const today = new Date().toISOString().slice(0, 10);
  d.site_stats.daily_visits = d.site_stats.daily_visits ?? {};
  d.site_stats.daily_visits[today] = (d.site_stats.daily_visits[today] ?? 0) + 1;
  db.save(d);
  return { error: null };
});

export const trackPropertyView = createServerFn({ method: "POST" })
  .inputValidator((propertyId: string) => String(propertyId ?? ""))
  .handler(async ({ data: propertyId }) => {
    const d = db.load();
    const prop = d.properties.find((p) => p.id === propertyId);
    if (prop) {
      prop.view_count = (prop.view_count ?? 0) + 1;
      db.save(d);
    }
    return { error: null };
  });

export const checkIsAdmin = createServerFn({ method: "GET" })
  .inputValidator((userId: string) => String(userId ?? ""))
  .handler(async ({ data: userId }) => {
    const d = db.load();
    const user = d.users.find((u) => String(u.id) === userId);
    return { data: { is_admin: user?.is_admin ?? false }, error: null };
  });
