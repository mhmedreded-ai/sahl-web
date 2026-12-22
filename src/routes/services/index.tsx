import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CarFront,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Plug,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Ticket,
  Trash2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { calculateRideMaxPriceCap, validateRidePrice } from "@/lib/aiService";
import {
  createOffer,
  createRide,
  createStudySpot,
  createVerification,
  deleteOffer,
  deleteRide,
  deleteStudySpot,
  deleteVerification,
  listOffers,
  listRides,
  listStudySpots,
  listVerifications,
  updateOffer,
  updateRide,
  updateStudySpot,
} from "@/lib/api/platform-fn";
import type { OfferRecord, RideRecord, StudySpotRecord, VerificationRecord } from "@/lib/db";

const searchSchema = z.object({
  tab: z.enum(["rides", "study_spots", "offers", "verification"]).optional(),
  q: z.string().optional(),
});

export const Route = createFileRoute("/services/")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "الخدمات الطلابية | SAHL سهل" }] }),
  component: ServicesPage,
});

type TabKey = "rides" | "study_spots" | "offers" | "verification";

const TABS: { key: TabKey; label: string; icon: typeof CarFront }[] = [
  { key: "rides", label: "المواصلات والرحلات", icon: CarFront },
  { key: "study_spots", label: "أماكن المذاكرة", icon: BookOpen },
  { key: "offers", label: "عروض الطلاب", icon: Ticket },
  { key: "verification", label: "طلبات التوثيق", icon: ShieldCheck },
];

const NOISE_LABEL: Record<StudySpotRecord["noise_level"], string> = {
  quiet: "هادئ",
  moderate: "متوسط",
  lively: "حيوي",
};

const OFFER_CAT_LABEL: Record<OfferRecord["category"], string> = {
  food: "طعام",
  books: "كتب",
  printing: "طباعة",
  tech: "تقنية",
  fitness: "لياقة",
};

const ROLE_LABEL: Record<VerificationRecord["role_requested"], string> = {
  driver: "سائق",
  owner: "مالك عقار",
  business: "نشاط تجاري",
};

const inputCls =
  "w-full rounded-[12px] border border-[#dce8e5] bg-white px-4 py-2.5 text-sm text-[#173246] placeholder:text-[#7d929b] focus:border-[#07998e] focus:outline-none";

function ServicesPage() {
  const search = useSearch({ from: "/services/" });
  const navigate = useNavigate({ from: "/services/" });
  const activeTab: TabKey = search.tab ?? "rides";
  const [query, setQuery] = useState(search.q ?? "");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [rides, setRides] = useState<RideRecord[]>([]);
  const [spots, setSpots] = useState<StudySpotRecord[]>([]);
  const [offers, setOffers] = useState<OfferRecord[]>([]);
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);

  // Ride form state
  const [editingRideId, setEditingRideId] = useState<string | null>(null);
  const [rideError, setRideError] = useState("");
  const [rideForm, setRideForm] = useState({
    title: "",
    driver_name: "",
    driver_phone: "",
    from_location: "",
    to_location: "",
    city: "القاهرة",
    distance_km: "20",
    price: "55",
    available_seats: "3",
    departure_time: "08:00 صباحاً",
    car_model: "",
  });

  // Study spot form state
  const [editingSpotId, setEditingSpotId] = useState<string | null>(null);
  const [spotForm, setSpotForm] = useState({
    name: "",
    city: "الجيزة",
    location: "",
    hourly_price: "25",
    has_wifi: true,
    has_power: true,
    noise_level: "quiet" as StudySpotRecord["noise_level"],
    opening_hours: "9:00 صباحاً - 11:00 مساءً",
    description: "",
    rating: "4.6",
  });

  // Offer form state
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [offerForm, setOfferForm] = useState({
    title: "",
    vendor_name: "",
    category: "food" as OfferRecord["category"],
    city: "الجيزة",
    original_price: "100",
    discount_price: "70",
    promo_code: "SAHLNEW",
    description: "",
    stock: "50",
    expires_at: "2027-03-01",
  });

  // Verification form state
  const [verForm, setVerForm] = useState({
    applicant_name: "",
    applicant_email: "",
    applicant_phone: "",
    role_requested: "driver" as VerificationRecord["role_requested"],
    national_id: "",
    document_name: "",
    document_complete: true,
    notes: "",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, sRes, oRes, vRes] = await Promise.all([
        listRides(),
        listStudySpots(),
        listOffers(),
        listVerifications(),
      ]);
      setRides(rRes.data ?? []);
      setSpots(sRes.data ?? []);
      setOffers(oRes.data ?? []);
      setVerifications(vRes.data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const switchTab = (tab: TabKey) => {
    setShowForm(false);
    setRideError("");
    setEditingRideId(null);
    setEditingSpotId(null);
    setEditingOfferId(null);
    navigate({ search: { tab, q: query || undefined } });
  };

  const liveCap = calculateRideMaxPriceCap(Number(rideForm.distance_km) || 1);

  const submitRide = async (e: React.FormEvent) => {
    e.preventDefault();
    setRideError("");
    const distanceKm = Number(rideForm.distance_km);
    const price = Number(rideForm.price);
    const check = validateRidePrice(distanceKm, price);
    if (!check.valid) {
      setRideError(check.errorMessage ?? "السعر يتجاوز الحد الأقصى المسموح به");
      return;
    }

    const payload = {
      ...rideForm,
      distance_km: distanceKm,
      price,
      available_seats: Number(rideForm.available_seats),
    };
    const res = editingRideId
      ? await updateRide({ data: { id: editingRideId, ...payload } })
      : await createRide({ data: payload });

    if (res.error) {
      setRideError(res.error.message);
      return;
    }
    toast.success(editingRideId ? "تم تحديث الرحلة" : "تم نشر الرحلة بنجاح");
    setEditingRideId(null);
    setShowForm(false);
    await loadAll();
  };

  const submitSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...spotForm,
      hourly_price: Number(spotForm.hourly_price),
      rating: Number(spotForm.rating),
    };
    const res = editingSpotId
      ? await updateStudySpot({ data: { id: editingSpotId, ...payload } })
      : await createStudySpot({ data: payload });
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    toast.success(editingSpotId ? "تم تحديث مكان المذاكرة" : "تمت إضافة مكان المذاكرة");
    setEditingSpotId(null);
    setShowForm(false);
    await loadAll();
  };

  const submitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...offerForm,
      original_price: Number(offerForm.original_price),
      discount_price: Number(offerForm.discount_price),
      stock: Number(offerForm.stock),
    };
    const res = editingOfferId
      ? await updateOffer({ data: { id: editingOfferId, ...payload } })
      : await createOffer({ data: payload });
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    toast.success(editingOfferId ? "تم تحديث العرض" : "تمت إضافة العرض");
    setEditingOfferId(null);
    setShowForm(false);
    await loadAll();
  };

  const submitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createVerification({ data: verForm });
    if (res.error) {
      toast.error("تعذر إرسال الطلب");
      return;
    }
    toast.success("تم إرسال طلب التوثيق وسيتم فرزه تلقائياً في لوحة الإدارة");
    setVerForm({
      applicant_name: "",
      applicant_email: "",
      applicant_phone: "",
      role_requested: "driver",
      national_id: "",
      document_name: "",
      document_complete: true,
      notes: "",
    });
    setShowForm(false);
    await loadAll();
  };

  const qLower = query.trim().toLowerCase();
  const filteredRides = rides.filter(
    (r) =>
      !qLower ||
      `${r.title} ${r.from_location} ${r.to_location} ${r.city}`.toLowerCase().includes(qLower),
  );
  const filteredSpots = spots.filter(
    (s) => !qLower || `${s.name} ${s.location} ${s.city}`.toLowerCase().includes(qLower),
  );
  const filteredOffers = offers.filter(
    (o) => !qLower || `${o.title} ${o.vendor_name} ${o.city}`.toLowerCase().includes(qLower),
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">
              SAHL STUDENT SERVICES
            </span>
            <h1 className="mt-2 text-3xl font-bold text-[#17394b]">خدمات سهل الطلابية</h1>
            <p className="mt-1.5 text-sm text-[#6b8089]">
              مواصلات بسقف سعري عادل، أماكن مذاكرة، عروض طلابية، وطلبات توثيق مقدمي الخدمة.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-[12px] border border-[#dce8e5] bg-white px-3.5 py-2">
            <Search className="h-4 w-4 text-[#7d929b]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث داخل القسم..."
              className="w-48 bg-transparent text-sm text-[#173246] placeholder:text-[#7d929b] focus:outline-none"
            />
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="mt-7 flex flex-wrap gap-2">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => switchTab(key)}
              data-testid={`services-tab-${key}`}
              className={`inline-flex items-center gap-2 rounded-[12px] border px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === key
                  ? "border-[#07998e] bg-[#07998e] text-white"
                  : "border-[#dce8e5] bg-white text-[#536a75] hover:bg-[#e9f7f4] hover:text-[#078d83]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="text-xs font-medium text-[#7d929b]">
            {activeTab === "rides" && `${filteredRides.length} رحلة متاحة`}
            {activeTab === "study_spots" && `${filteredSpots.length} مكان مذاكرة`}
            {activeTab === "offers" && `${filteredOffers.length} عرض طلابي`}
            {activeTab === "verification" && `${verifications.length} طلب توثيق`}
          </p>
          <button
            type="button"
            onClick={() => {
              setShowForm((v) => !v);
              setRideError("");
              setEditingRideId(null);
              setEditingSpotId(null);
              setEditingOfferId(null);
            }}
            data-testid="services-add-btn"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#12384c] px-4 py-2 text-xs font-bold text-white hover:bg-[#0d2b3c] dark:bg-[#0d9d91] dark:hover:bg-[#07998e]"
          >
            <Plus className="h-4 w-4" />
            {showForm ? "إغلاق النموذج" : "إضافة جديدة"}
          </button>
        </div>

        {/* ---------- RIDES TAB ---------- */}
        {activeTab === "rides" && (
          <div className="mt-5 space-y-6">
            {showForm && (
              <form
                onSubmit={submitRide}
                className="space-y-4 rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#17394b]">
                    {editingRideId ? "تعديل رحلة" : "نشر رحلة جديدة"}
                  </h2>
                  <span className="rounded-full bg-[#e9f7f4] px-3 py-1 text-xs font-bold text-[#078d83]">
                    {liveCap.formulaNote}
                  </span>
                </div>

                {rideError && (
                  <div
                    data-testid="ride-price-error"
                    className="flex items-center gap-2 rounded-[12px] border border-[#fecdca] bg-[#fff1f0] px-4 py-3 text-sm font-medium text-[#b42318]"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{rideError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <input
                    required
                    className={inputCls}
                    placeholder="عنوان الرحلة"
                    value={rideForm.title}
                    onChange={(e) => setRideForm({ ...rideForm, title: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="اسم السائق"
                    value={rideForm.driver_name}
                    onChange={(e) => setRideForm({ ...rideForm, driver_name: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="رقم الهاتف"
                    value={rideForm.driver_phone}
                    onChange={(e) => setRideForm({ ...rideForm, driver_phone: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="من"
                    value={rideForm.from_location}
                    onChange={(e) => setRideForm({ ...rideForm, from_location: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="إلى"
                    value={rideForm.to_location}
                    onChange={(e) => setRideForm({ ...rideForm, to_location: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="المدينة"
                    value={rideForm.city}
                    onChange={(e) => setRideForm({ ...rideForm, city: e.target.value })}
                  />
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#536a75]">
                      المسافة (كم)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      data-testid="ride-distance-input"
                      className={inputCls}
                      value={rideForm.distance_km}
                      onChange={(e) => setRideForm({ ...rideForm, distance_km: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#536a75]">
                      السعر (ج.م) — الحد الأقصى {liveCap.maxAllowedPrice}
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      data-testid="ride-price-input"
                      className={inputCls}
                      value={rideForm.price}
                      onChange={(e) => setRideForm({ ...rideForm, price: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#536a75]">
                      المقاعد المتاحة
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="8"
                      className={inputCls}
                      value={rideForm.available_seats}
                      onChange={(e) =>
                        setRideForm({ ...rideForm, available_seats: e.target.value })
                      }
                    />
                  </div>
                  <input
                    required
                    className={inputCls}
                    placeholder="موعد الانطلاق"
                    value={rideForm.departure_time}
                    onChange={(e) => setRideForm({ ...rideForm, departure_time: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="نوع السيارة"
                    value={rideForm.car_model}
                    onChange={(e) => setRideForm({ ...rideForm, car_model: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  data-testid="ride-submit-btn"
                  className="rounded-[12px] bg-[#07998e] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#087e77]"
                >
                  {editingRideId ? "حفظ التعديل" : "نشر الرحلة"}
                </button>
              </form>
            )}

            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-7 w-7 animate-spin text-[#07998e]" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredRides.map((r) => {
                  const cap = calculateRideMaxPriceCap(r.distance_km);
                  const overCap = r.price > cap.maxAllowedPrice;
                  return (
                    <article
                      key={r.id}
                      className="flex flex-col rounded-[18px] border border-[#e4eeeb] bg-white p-5 shadow-[var(--shadow-sahl-card)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#e6f6f2] px-2.5 py-1 text-xs font-bold text-[#078e84]">
                          {r.distance_km} كم · {r.available_seats} مقاعد
                        </span>
                        {overCap ? (
                          <span className="rounded-full bg-[#fff1f0] px-2.5 py-1 text-[11px] font-bold text-[#b42318]">
                            تجاوز السقف ({cap.maxAllowedPrice})
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#e9f7f4] px-2.5 py-1 text-[11px] font-bold text-[#078d83]">
                            سعر عادل
                          </span>
                        )}
                      </div>
                      <Link
                        to="/services/$kind/$id"
                        params={{ kind: "ride", id: r.id }}
                        className="mt-3 text-base font-bold text-[#17394b] hover:text-[#07998e]"
                      >
                        {r.title}
                      </Link>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#6b8089]">
                        <MapPin className="h-3.5 w-3.5 text-[#07998e]" />
                        {r.from_location} ← {r.to_location}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#7d929b]">
                        <Clock className="h-3.5 w-3.5 text-[#07998e]" />
                        {r.departure_time} · {r.car_model}
                      </p>
                      <div className="mt-auto flex items-center justify-between border-t border-[#e4eeeb] pt-4">
                        <b className="text-xl font-bold text-[#07998e]">{r.price} ج.م</b>
                        <div className="flex items-center gap-1.5">
                          <Link
                            to="/services/$kind/$id"
                            params={{ kind: "ride", id: r.id }}
                            className="rounded-[9px] bg-[#e9f7f4] px-3 py-1.5 text-xs font-bold text-[#078d83]"
                          >
                            التفاصيل
                          </Link>
                          <button
                            type="button"
                            aria-label="تعديل"
                            onClick={() => {
                              setEditingRideId(r.id);
                              setRideForm({
                                title: r.title,
                                driver_name: r.driver_name,
                                driver_phone: r.driver_phone,
                                from_location: r.from_location,
                                to_location: r.to_location,
                                city: r.city,
                                distance_km: String(r.distance_km),
                                price: String(r.price),
                                available_seats: String(r.available_seats),
                                departure_time: r.departure_time,
                                car_model: r.car_model,
                              });
                              setRideError("");
                              setShowForm(true);
                            }}
                            className="rounded-[9px] border border-[#dce8e5] p-1.5 text-[#536a75] hover:bg-[#e9f7f4]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="حذف"
                            onClick={async () => {
                              await deleteRide({ data: r.id });
                              toast.success("تم حذف الرحلة");
                              await loadAll();
                            }}
                            className="rounded-[9px] border border-[#fecdca] p-1.5 text-[#b42318] hover:bg-[#fff1f0]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------- STUDY SPOTS TAB ---------- */}
        {activeTab === "study_spots" && (
          <div className="mt-5 space-y-6">
            {showForm && (
              <form
                onSubmit={submitSpot}
                className="space-y-4 rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]"
              >
                <h2 className="text-lg font-bold text-[#17394b]">
                  {editingSpotId ? "تعديل مكان مذاكرة" : "إضافة مكان مذاكرة"}
                </h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <input
                    required
                    className={inputCls}
                    placeholder="اسم المكان"
                    value={spotForm.name}
                    onChange={(e) => setSpotForm({ ...spotForm, name: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="المدينة"
                    value={spotForm.city}
                    onChange={(e) => setSpotForm({ ...spotForm, city: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="العنوان"
                    value={spotForm.location}
                    onChange={(e) => setSpotForm({ ...spotForm, location: e.target.value })}
                  />
                  <input
                    required
                    type="number"
                    min="0"
                    className={inputCls}
                    placeholder="السعر بالساعة (0 = مجاني)"
                    value={spotForm.hourly_price}
                    onChange={(e) => setSpotForm({ ...spotForm, hourly_price: e.target.value })}
                  />
                  <select
                    className={inputCls}
                    value={spotForm.noise_level}
                    onChange={(e) =>
                      setSpotForm({
                        ...spotForm,
                        noise_level: e.target.value as StudySpotRecord["noise_level"],
                      })
                    }
                  >
                    <option value="quiet">هادئ</option>
                    <option value="moderate">متوسط</option>
                    <option value="lively">حيوي</option>
                  </select>
                  <input
                    required
                    className={inputCls}
                    placeholder="مواعيد العمل"
                    value={spotForm.opening_hours}
                    onChange={(e) => setSpotForm({ ...spotForm, opening_hours: e.target.value })}
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  className={inputCls}
                  placeholder="وصف المكان والمميزات"
                  value={spotForm.description}
                  onChange={(e) => setSpotForm({ ...spotForm, description: e.target.value })}
                />
                <div className="flex flex-wrap items-center gap-5 text-sm text-[#536a75]">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={spotForm.has_wifi}
                      onChange={(e) => setSpotForm({ ...spotForm, has_wifi: e.target.checked })}
                    />
                    إنترنت متاح (WiFi)
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={spotForm.has_power}
                      onChange={(e) => setSpotForm({ ...spotForm, has_power: e.target.checked })}
                    />
                    مقابس كهرباء
                  </label>
                </div>
                <button
                  type="submit"
                  className="rounded-[12px] bg-[#07998e] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#087e77]"
                >
                  {editingSpotId ? "حفظ التعديل" : "إضافة المكان"}
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredSpots.map((s) => (
                <article
                  key={s.id}
                  className="flex flex-col rounded-[18px] border border-[#e4eeeb] bg-white p-5 shadow-[var(--shadow-sahl-card)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#e6f6f2] px-2.5 py-1 text-xs font-bold text-[#078e84]">
                      {NOISE_LABEL[s.noise_level]}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#12384c]">
                      <Star className="h-3.5 w-3.5 fill-[#07998e] text-[#07998e]" />
                      {s.rating}
                    </span>
                  </div>
                  <Link
                    to="/services/$kind/$id"
                    params={{ kind: "study_spot", id: s.id }}
                    className="mt-3 text-base font-bold text-[#17394b] hover:text-[#07998e]"
                  >
                    {s.name}
                  </Link>
                  <p className="mt-1.5 text-xs leading-6 text-[#6b8089]">{s.description}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#617581]">
                    <span className="flex items-center gap-1">
                      <Wifi className="h-3.5 w-3.5 text-[#07998e]" />
                      {s.has_wifi ? "WiFi" : "بدون WiFi"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Plug className="h-3.5 w-3.5 text-[#07998e]" />
                      {s.has_power ? "كهرباء" : "محدود"}
                    </span>
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-[#e4eeeb] pt-4">
                    <b className="text-lg font-bold text-[#07998e]">
                      {s.hourly_price === 0 ? "مجاني" : `${s.hourly_price} ج.م / ساعة`}
                    </b>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to="/services/$kind/$id"
                        params={{ kind: "study_spot", id: s.id }}
                        className="rounded-[9px] bg-[#e9f7f4] px-3 py-1.5 text-xs font-bold text-[#078d83]"
                      >
                        التفاصيل
                      </Link>
                      <button
                        type="button"
                        aria-label="حذف"
                        onClick={async () => {
                          await deleteStudySpot({ data: s.id });
                          toast.success("تم حذف المكان");
                          await loadAll();
                        }}
                        className="rounded-[9px] border border-[#fecdca] p-1.5 text-[#b42318] hover:bg-[#fff1f0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ---------- OFFERS TAB ---------- */}
        {activeTab === "offers" && (
          <div className="mt-5 space-y-6">
            {showForm && (
              <form
                onSubmit={submitOffer}
                className="space-y-4 rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]"
              >
                <h2 className="text-lg font-bold text-[#17394b]">
                  {editingOfferId ? "تعديل عرض" : "إضافة عرض طلابي"}
                </h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <input
                    required
                    className={inputCls}
                    placeholder="عنوان العرض"
                    value={offerForm.title}
                    onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="اسم النشاط التجاري"
                    value={offerForm.vendor_name}
                    onChange={(e) => setOfferForm({ ...offerForm, vendor_name: e.target.value })}
                  />
                  <select
                    className={inputCls}
                    value={offerForm.category}
                    onChange={(e) =>
                      setOfferForm({
                        ...offerForm,
                        category: e.target.value as OfferRecord["category"],
                      })
                    }
                  >
                    <option value="food">طعام</option>
                    <option value="printing">طباعة</option>
                    <option value="books">كتب</option>
                    <option value="tech">تقنية</option>
                    <option value="fitness">لياقة</option>
                  </select>
                  <input
                    required
                    className={inputCls}
                    placeholder="المدينة"
                    value={offerForm.city}
                    onChange={(e) => setOfferForm({ ...offerForm, city: e.target.value })}
                  />
                  <input
                    required
                    type="number"
                    min="1"
                    className={inputCls}
                    placeholder="السعر قبل الخصم"
                    value={offerForm.original_price}
                    onChange={(e) => setOfferForm({ ...offerForm, original_price: e.target.value })}
                  />
                  <input
                    required
                    type="number"
                    min="1"
                    className={inputCls}
                    placeholder="السعر بعد الخصم"
                    value={offerForm.discount_price}
                    onChange={(e) => setOfferForm({ ...offerForm, discount_price: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="كود الخصم"
                    value={offerForm.promo_code}
                    onChange={(e) => setOfferForm({ ...offerForm, promo_code: e.target.value })}
                  />
                  <input
                    required
                    type="number"
                    min="1"
                    className={inputCls}
                    placeholder="المخزون"
                    value={offerForm.stock}
                    onChange={(e) => setOfferForm({ ...offerForm, stock: e.target.value })}
                  />
                  <input
                    required
                    type="date"
                    className={inputCls}
                    value={offerForm.expires_at}
                    onChange={(e) => setOfferForm({ ...offerForm, expires_at: e.target.value })}
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  className={inputCls}
                  placeholder="تفاصيل العرض وشروط الاستخدام"
                  value={offerForm.description}
                  onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                />
                <button
                  type="submit"
                  className="rounded-[12px] bg-[#07998e] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#087e77]"
                >
                  {editingOfferId ? "حفظ التعديل" : "نشر العرض"}
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredOffers.map((o) => (
                <article
                  key={o.id}
                  className="flex flex-col rounded-[18px] border border-[#e4eeeb] bg-white p-5 shadow-[var(--shadow-sahl-card)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#e6f6f2] px-2.5 py-1 text-xs font-bold text-[#078e84]">
                      {OFFER_CAT_LABEL[o.category]}
                    </span>
                    <span className="rounded-full bg-[#12384c] px-2.5 py-1 text-xs font-bold text-white dark:border dark:border-[#2f5a71] dark:bg-[#091f2c]">
                      خصم {o.discount_percent}%
                    </span>
                  </div>
                  <Link
                    to="/services/$kind/$id"
                    params={{ kind: "offer", id: o.id }}
                    className="mt-3 text-base font-bold text-[#17394b] hover:text-[#07998e]"
                  >
                    {o.title}
                  </Link>
                  <p className="mt-1 text-xs text-[#6b8089]">
                    {o.vendor_name} · {o.city}
                  </p>
                  <p className="mt-2 inline-flex w-fit items-center gap-1 rounded-[8px] border border-dashed border-[#07998e]/40 bg-[#e9f7f4] px-2.5 py-1 font-mono text-xs font-bold text-[#078d83]">
                    {o.promo_code}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-[#e4eeeb] pt-4">
                    <div>
                      <span className="text-xs text-[#7d929b] line-through">
                        {o.original_price} ج.م
                      </span>
                      <b className="ms-2 text-lg font-bold text-[#07998e]">
                        {o.discount_price} ج.م
                      </b>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to="/services/$kind/$id"
                        params={{ kind: "offer", id: o.id }}
                        className="rounded-[9px] bg-[#e9f7f4] px-3 py-1.5 text-xs font-bold text-[#078d83]"
                      >
                        التفاصيل
                      </Link>
                      <button
                        type="button"
                        aria-label="حذف"
                        onClick={async () => {
                          await deleteOffer({ data: o.id });
                          toast.success("تم حذف العرض");
                          await loadAll();
                        }}
                        className="rounded-[9px] border border-[#fecdca] p-1.5 text-[#b42318] hover:bg-[#fff1f0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ---------- VERIFICATIONS TAB ---------- */}
        {activeTab === "verification" && (
          <div className="mt-5 space-y-6">
            {showForm && (
              <form
                onSubmit={submitVerification}
                className="space-y-4 rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]"
              >
                <h2 className="text-lg font-bold text-[#17394b]">تقديم طلب توثيق مقدم خدمة</h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <input
                    required
                    className={inputCls}
                    placeholder="الاسم بالكامل"
                    value={verForm.applicant_name}
                    onChange={(e) => setVerForm({ ...verForm, applicant_name: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="البريد الإلكتروني"
                    value={verForm.applicant_email}
                    onChange={(e) => setVerForm({ ...verForm, applicant_email: e.target.value })}
                  />
                  <input
                    required
                    className={inputCls}
                    placeholder="رقم الهاتف (01xxxxxxxxx)"
                    value={verForm.applicant_phone}
                    onChange={(e) => setVerForm({ ...verForm, applicant_phone: e.target.value })}
                  />
                  <select
                    className={inputCls}
                    value={verForm.role_requested}
                    onChange={(e) =>
                      setVerForm({
                        ...verForm,
                        role_requested: e.target.value as VerificationRecord["role_requested"],
                      })
                    }
                  >
                    <option value="driver">سائق</option>
                    <option value="owner">مالك عقار</option>
                    <option value="business">نشاط تجاري</option>
                  </select>
                  <input
                    required
                    className={inputCls}
                    placeholder="الرقم القومي (14 رقماً)"
                    value={verForm.national_id}
                    onChange={(e) => setVerForm({ ...verForm, national_id: e.target.value })}
                  />
                  <input
                    className={inputCls}
                    placeholder="اسم المستند المرفق"
                    value={verForm.document_name}
                    onChange={(e) => setVerForm({ ...verForm, document_name: e.target.value })}
                  />
                </div>
                <textarea
                  rows={2}
                  className={inputCls}
                  placeholder="ملاحظات عن نشاطك أو خط رحلتك"
                  value={verForm.notes}
                  onChange={(e) => setVerForm({ ...verForm, notes: e.target.value })}
                />
                <label className="flex items-center gap-2 text-sm text-[#536a75]">
                  <input
                    type="checkbox"
                    checked={verForm.document_complete}
                    onChange={(e) =>
                      setVerForm({ ...verForm, document_complete: e.target.checked })
                    }
                  />
                  أؤكد أن جميع المستندات المطلوبة مكتملة وواضحة
                </label>
                <button
                  type="submit"
                  className="rounded-[12px] bg-[#07998e] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#087e77]"
                >
                  إرسال الطلب للمراجعة
                </button>
              </form>
            )}

            <div className="space-y-3">
              {verifications.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#e4eeeb] bg-white p-4 shadow-[var(--shadow-sahl-card)]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <b className="text-[#17394b]">{v.applicant_name}</b>
                      <span className="rounded-full bg-[#e6f6f2] px-2.5 py-0.5 text-xs font-bold text-[#078e84]">
                        {ROLE_LABEL[v.role_requested]}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          v.status === "approved"
                            ? "bg-[#e9f7f4] text-[#078d83]"
                            : v.status === "rejected"
                              ? "bg-[#fff1f0] text-[#b42318]"
                              : "bg-[#edf4f2] text-[#536a75]"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {v.status === "approved"
                          ? "معتمد"
                          : v.status === "rejected"
                            ? "مرفوض"
                            : "قيد المراجعة"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6b8089]">
                      {v.applicant_email} · {v.applicant_phone} · المستند:{" "}
                      {v.document_name || "غير مرفق"}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="حذف"
                    onClick={async () => {
                      await deleteVerification({ data: v.id });
                      toast.success("تم حذف طلب التوثيق");
                      await loadAll();
                    }}
                    className="rounded-[9px] border border-[#fecdca] p-2 text-[#b42318] hover:bg-[#fff1f0]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
