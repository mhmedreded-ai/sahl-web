import { createServerFn } from "@tanstack/react-start";
import {
  evaluatePropertyWithAI,
  evaluateRidePricingWithAI,
  getAiRuntimeConfig,
  handleStudentChat,
  requestGeminiCompletion,
  triageVerificationWithAI,
  validateRidePrice,
} from "@/lib/aiService";
import {
  db,
  type ComplaintRecord,
  type OfferRecord,
  type RideRecord,
  type StudySpotRecord,
  type VerificationRecord,
} from "@/lib/db";

// TODO: استبدال دوال db المحلية داخل هذا الملف باستعلامات Supabase / API حقيقية في بيئة الإنتاج.

// ==================== Rides CRUD ====================

export type RideInput = Omit<RideRecord, "id" | "status" | "created_at" | "updated_at"> & {
  id?: string;
  status?: RideRecord["status"];
};

// استرجاع قائمة الرحلات والمواصلات مرتبة بالأحدث.
export const listRides = createServerFn({ method: "GET" }).handler(async () => {
  const d = db.load();
  const items = [...d.rides].sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
  return { data: items, error: null };
});

export const getRide = createServerFn({ method: "GET" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    const item = d.rides.find((r) => r.id === id) ?? null;
    return { data: item, error: null };
  });

// إضافة رحلة جديدة مع فرض حد أقصى للسعر (AI Max Price Cap Validation).
export const createRide = createServerFn({ method: "POST" })
  .inputValidator((input: RideInput) => input)
  .handler(async ({ data: input }) => {
    const check = validateRidePrice(input.distance_km, input.price);
    if (!check.valid) {
      return {
        data: null,
        error: {
          message: check.errorMessage ?? "السعر يتجاوز الحد الأقصى المسموح به",
          maxAllowedPrice: check.maxAllowedPrice,
        },
      };
    }

    const d = db.load();
    const now = new Date().toISOString();
    const ride: RideRecord = {
      id: db.uid(),
      driver_name: input.driver_name.trim(),
      driver_phone: input.driver_phone.trim(),
      title: input.title.trim(),
      from_location: input.from_location.trim(),
      to_location: input.to_location.trim(),
      city: input.city.trim(),
      distance_km: Number(input.distance_km),
      price: Number(input.price),
      available_seats: Number(input.available_seats),
      departure_time: input.departure_time.trim(),
      car_model: input.car_model.trim(),
      status: input.status ?? "active",
      created_at: now,
      updated_at: now,
    };
    d.rides.unshift(ride);
    db.save(d);
    return { data: ride, error: null };
  });

// تعديل رحلة قائمة مع إعادة التحقق من سقف السعر المسموح.
export const updateRide = createServerFn({ method: "POST" })
  .inputValidator((input: Partial<RideInput> & { id: string }) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const idx = d.rides.findIndex((r) => r.id === input.id);
    if (idx === -1) return { data: null, error: { message: "الرحلة غير موجودة" } };

    const current = d.rides[idx];
    const nextDistance = input.distance_km ?? current.distance_km;
    const nextPrice = input.price ?? current.price;
    const check = validateRidePrice(nextDistance, nextPrice);
    if (!check.valid) {
      return {
        data: null,
        error: {
          message: check.errorMessage ?? "السعر يتجاوز الحد الأقصى المسموح به",
          maxAllowedPrice: check.maxAllowedPrice,
        },
      };
    }

    const updated: RideRecord = {
      ...current,
      ...input,
      id: current.id,
      distance_km: Number(nextDistance),
      price: Number(nextPrice),
      available_seats: Number(input.available_seats ?? current.available_seats),
      status: input.status ?? (Number(nextPrice) <= check.maxAllowedPrice ? "active" : "flagged"),
      updated_at: new Date().toISOString(),
    };
    d.rides[idx] = updated;
    db.save(d);
    return { data: updated, error: null };
  });

export const deleteRide = createServerFn({ method: "POST" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    d.rides = d.rides.filter((r) => r.id !== id);
    db.save(d);
    return { error: null };
  });

// ==================== Study Spots CRUD ====================

export type StudySpotInput = Omit<StudySpotRecord, "id" | "created_at" | "updated_at">;

export const listStudySpots = createServerFn({ method: "GET" }).handler(async () => {
  const d = db.load();
  const items = [...d.study_spots].sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
  return { data: items, error: null };
});

export const getStudySpot = createServerFn({ method: "GET" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    const item = d.study_spots.find((s) => s.id === id) ?? null;
    return { data: item, error: null };
  });

export const createStudySpot = createServerFn({ method: "POST" })
  .inputValidator((input: StudySpotInput) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const now = new Date().toISOString();
    const spot: StudySpotRecord = {
      id: db.uid(),
      ...input,
      hourly_price: Number(input.hourly_price),
      rating: Number(input.rating || 4.5),
      created_at: now,
      updated_at: now,
    };
    d.study_spots.unshift(spot);
    db.save(d);
    return { data: spot, error: null };
  });

export const updateStudySpot = createServerFn({ method: "POST" })
  .inputValidator((input: Partial<StudySpotInput> & { id: string }) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const idx = d.study_spots.findIndex((s) => s.id === input.id);
    if (idx === -1) return { data: null, error: { message: "مكان المذاكرة غير موجود" } };
    const updated: StudySpotRecord = {
      ...d.study_spots[idx],
      ...input,
      id: d.study_spots[idx].id,
      hourly_price: Number(input.hourly_price ?? d.study_spots[idx].hourly_price),
      rating: Number(input.rating ?? d.study_spots[idx].rating),
      updated_at: new Date().toISOString(),
    };
    d.study_spots[idx] = updated;
    db.save(d);
    return { data: updated, error: null };
  });

export const deleteStudySpot = createServerFn({ method: "POST" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    d.study_spots = d.study_spots.filter((s) => s.id !== id);
    db.save(d);
    return { error: null };
  });

// ==================== Offers CRUD ====================

export type OfferInput = Omit<OfferRecord, "id" | "discount_percent" | "created_at" | "updated_at">;

export const listOffers = createServerFn({ method: "GET" }).handler(async () => {
  const d = db.load();
  const items = [...d.offers].sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
  return { data: items, error: null };
});

export const getOffer = createServerFn({ method: "GET" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    const item = d.offers.find((o) => o.id === id) ?? null;
    return { data: item, error: null };
  });

function computeDiscountPercent(original: number, discounted: number): number {
  if (original <= 0 || discounted >= original) return 0;
  return Math.round(((original - discounted) / original) * 100);
}

export const createOffer = createServerFn({ method: "POST" })
  .inputValidator((input: OfferInput) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const now = new Date().toISOString();
    const originalPrice = Number(input.original_price);
    const discountPrice = Number(input.discount_price);
    const offer: OfferRecord = {
      id: db.uid(),
      ...input,
      original_price: originalPrice,
      discount_price: discountPrice,
      discount_percent: computeDiscountPercent(originalPrice, discountPrice),
      stock: Number(input.stock),
      created_at: now,
      updated_at: now,
    };
    d.offers.unshift(offer);
    db.save(d);
    return { data: offer, error: null };
  });

export const updateOffer = createServerFn({ method: "POST" })
  .inputValidator((input: Partial<OfferInput> & { id: string }) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const idx = d.offers.findIndex((o) => o.id === input.id);
    if (idx === -1) return { data: null, error: { message: "العرض غير موجود" } };
    const current = d.offers[idx];
    const originalPrice = Number(input.original_price ?? current.original_price);
    const discountPrice = Number(input.discount_price ?? current.discount_price);
    const updated: OfferRecord = {
      ...current,
      ...input,
      id: current.id,
      original_price: originalPrice,
      discount_price: discountPrice,
      discount_percent: computeDiscountPercent(originalPrice, discountPrice),
      stock: Number(input.stock ?? current.stock),
      updated_at: new Date().toISOString(),
    };
    d.offers[idx] = updated;
    db.save(d);
    return { data: updated, error: null };
  });

export const deleteOffer = createServerFn({ method: "POST" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    d.offers = d.offers.filter((o) => o.id !== id);
    db.save(d);
    return { error: null };
  });

// ==================== Verifications CRUD ====================

export type VerificationInput = Omit<
  VerificationRecord,
  "id" | "status" | "created_at" | "updated_at"
>;

export const listVerifications = createServerFn({ method: "GET" }).handler(async () => {
  const d = db.load();
  const items = [...d.verifications].sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
  return { data: items, error: null };
});

export const createVerification = createServerFn({ method: "POST" })
  .inputValidator((input: VerificationInput) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const now = new Date().toISOString();
    const rec: VerificationRecord = {
      id: db.uid(),
      ...input,
      status: "pending",
      created_at: now,
      updated_at: now,
    };
    d.verifications.unshift(rec);
    db.save(d);
    return { data: rec, error: null };
  });

export const updateVerificationStatus = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; status: VerificationRecord["status"] }) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const idx = d.verifications.findIndex((v) => v.id === input.id);
    if (idx === -1) return { data: null, error: { message: "الطلب غير موجود" } };
    d.verifications[idx] = {
      ...d.verifications[idx],
      status: input.status,
      updated_at: new Date().toISOString(),
    };
    db.save(d);
    return { data: d.verifications[idx], error: null };
  });

export const deleteVerification = createServerFn({ method: "POST" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    d.verifications = d.verifications.filter((v) => v.id !== id);
    db.save(d);
    return { error: null };
  });

// ==================== Complaints CRUD ====================

export type ComplaintInput = Omit<ComplaintRecord, "id" | "status" | "created_at" | "updated_at">;

export const listComplaints = createServerFn({ method: "GET" }).handler(async () => {
  const d = db.load();
  const items = [...d.complaints].sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
  return { data: items, error: null };
});

export const createComplaint = createServerFn({ method: "POST" })
  .inputValidator((input: ComplaintInput) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    const now = new Date().toISOString();
    const complaint: ComplaintRecord = {
      id: db.uid(),
      ...input,
      status: "open",
      created_at: now,
      updated_at: now,
    };
    d.complaints.unshift(complaint);
    db.save(d);
    return { data: complaint, error: null };
  });

export const updateComplaint = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { id: string; status?: ComplaintRecord["status"]; admin_reply?: string }) => input,
  )
  .handler(async ({ data: input }) => {
    const d = db.load();
    const idx = d.complaints.findIndex((c) => c.id === input.id);
    if (idx === -1) return { data: null, error: { message: "الشكوى غير موجودة" } };
    d.complaints[idx] = {
      ...d.complaints[idx],
      status: input.status ?? d.complaints[idx].status,
      admin_reply: input.admin_reply ?? d.complaints[idx].admin_reply,
      updated_at: new Date().toISOString(),
    };
    db.save(d);
    return { data: d.complaints[idx], error: null };
  });

export const deleteComplaint = createServerFn({ method: "POST" })
  .inputValidator((id: string) => String(id ?? ""))
  .handler(async ({ data: id }) => {
    const d = db.load();
    d.complaints = d.complaints.filter((c) => c.id !== id);
    db.save(d);
    return { error: null };
  });

// ==================== Demo Reset & AI Server Functions ====================

// إعادة ضبط البيانات التجريبية بالكامل من لوحة تحكم الأدمن (Reset Demo Data).
export const resetDemoData = createServerFn({ method: "POST" }).handler(async () => {
  const seeded = db.reset();
  return {
    data: {
      properties: seeded.properties.length,
      rides: seeded.rides.length,
      study_spots: seeded.study_spots.length,
      offers: seeded.offers.length,
      verifications: seeded.verifications.length,
      complaints: seeded.complaints.length,
    },
    error: null,
  };
});

// استرجاع تحليلات الإدارة الذكية (تقييم العقارات، تدقيق أسعار الرحلات، فرز التوثيق، والشكاوى).
export const getAdminAiInsights = createServerFn({ method: "GET" }).handler(async () => {
  const d = db.load();
  const config = getAiRuntimeConfig();
  const propertyEvaluations = d.properties.map((p) => evaluatePropertyWithAI(p, d.properties));
  const rideAudits = d.rides.map((r) => evaluateRidePricingWithAI(r));
  const verificationTriages = d.verifications.map((v) => triageVerificationWithAI(v));

  return {
    data: {
      engine: config.mode,
      modeLabel: config.modeLabel,
      propertyEvaluations,
      rideAudits,
      verificationTriages,
      rides: [...d.rides].sort((a, b) => (a.created_at > b.created_at ? -1 : 1)),
      verifications: [...d.verifications].sort((a, b) => (a.created_at > b.created_at ? -1 : 1)),
      complaints: [...d.complaints].sort((a, b) => (a.created_at > b.created_at ? -1 : 1)),
    },
    error: null,
  };
});

// نقطة اتصال المساعد الشخصي للطالب (بحث مباشر + تسجيل الشكاوى في قاعدة البيانات).
export const askStudentAssistant = createServerFn({ method: "POST" })
  .inputValidator((input: { message: string; userName?: string; userEmail?: string }) => input)
  .handler(async ({ data: input }) => {
    const d = db.load();
    // TODO: تمرير نتائج البحث أو المحادثة إلى Gemini API عبر requestGeminiCompletion عند التفعيل.
    await requestGeminiCompletion(input.message);
    const response = handleStudentChat(input.message, d);

    let createdComplaint: ComplaintRecord | null = null;
    if (response.intent === "complaint" && response.complaintDraft) {
      const now = new Date().toISOString();
      createdComplaint = {
        id: db.uid(),
        reporter_name: input.userName?.trim() || "طالب عبر مساعد سهل",
        reporter_email: input.userEmail?.trim() || "student@sahl.local",
        category: response.complaintDraft.category,
        priority: response.complaintDraft.priority,
        subject: response.complaintDraft.subject,
        message: response.complaintDraft.message,
        source: "ai_chat",
        status: "open",
        created_at: now,
        updated_at: now,
      };
      d.complaints.unshift(createdComplaint);
      db.save(d);
    }

    return {
      data: {
        ...response,
        createdComplaint,
      },
      error: null,
    };
  });
