import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CarFront,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Plug,
  ShieldCheck,
  Star,
  Ticket,
  Wifi,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { calculateRideMaxPriceCap } from "@/lib/aiService";
import { getOffer, getRide, getStudySpot } from "@/lib/api/platform-fn";
import type { OfferRecord, RideRecord, StudySpotRecord } from "@/lib/db";

export const Route = createFileRoute("/services/$kind/$id")({
  head: () => ({ meta: [{ title: "تفاصيل الخدمة | SAHL سهل" }] }),
  component: ServiceDetailPage,
});

function ServiceDetailPage() {
  const { kind, id } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [ride, setRide] = useState<RideRecord | null>(null);
  const [spot, setSpot] = useState<StudySpotRecord | null>(null);
  const [offer, setOffer] = useState<OfferRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setRide(null);
      setSpot(null);
      setOffer(null);
      try {
        if (kind === "ride") {
          const res = await getRide({ data: id });
          if (!cancelled) setRide(res.data ?? null);
        } else if (kind === "study_spot") {
          const res = await getStudySpot({ data: id });
          if (!cancelled) setSpot(res.data ?? null);
        } else if (kind === "offer") {
          const res = await getOffer({ data: id });
          if (!cancelled) setOffer(res.data ?? null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [kind, id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#07998e]" />
      </div>
    );
  }

  const backTab =
    kind === "ride" ? "rides" : kind === "study_spot" ? "study_spots" : ("offers" as const);
  const notFound =
    (kind === "ride" && !ride) || (kind === "study_spot" && !spot) || (kind === "offer" && !offer);

  if (notFound || (kind !== "ride" && kind !== "study_spot" && kind !== "offer")) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-6 py-20">
          <div className="w-full rounded-[20px] border border-[#e4eeeb] bg-white p-10 text-center shadow-[var(--shadow-sahl-card)]">
            <h1 className="text-2xl font-bold text-[#17394b]">الخدمة غير موجودة</h1>
            <Link
              to="/services"
              className="mt-6 inline-block rounded-[12px] bg-[#07998e] px-6 py-3 text-sm font-bold text-white"
            >
              العودة للخدمات الطلابية
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        <Link
          to="/services"
          search={{ tab: backTab }}
          className="mb-6 inline-flex items-center gap-1.5 rounded-[10px] border border-[#dce8e5] bg-white px-4 py-2 text-sm font-medium text-[#536a75] hover:bg-[#e9f7f4] hover:text-[#078d83]"
        >
          <ArrowRight className="h-4 w-4" />
          العودة إلى الخدمات
        </Link>

        {ride &&
          (() => {
            const cap = calculateRideMaxPriceCap(ride.distance_km);
            const overCap = ride.price > cap.maxAllowedPrice;
            return (
              <div className="rounded-[20px] border border-[#e4eeeb] bg-white p-7 shadow-[var(--shadow-sahl-card)]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f6f2] px-3 py-1 text-xs font-bold text-[#078e84]">
                    <CarFront className="h-3.5 w-3.5" />
                    مواصلات ورحلات
                  </span>
                  {overCap ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fff1f0] px-3 py-1 text-xs font-bold text-[#b42318]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      تنبيه: يتخطى الحد الأقصى ({cap.maxAllowedPrice} ج.م)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e9f7f4] px-3 py-1 text-xs font-bold text-[#078d83]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      ضمن الحد الأقصى العادل ({cap.maxAllowedPrice} ج.م)
                    </span>
                  )}
                </div>
                <h1 className="mt-4 text-3xl font-bold text-[#17394b]">{ride.title}</h1>
                <div className="mt-4 grid gap-3 rounded-[14px] bg-[#f7faf9] p-4 text-sm text-[#536a75] sm:grid-cols-2">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#07998e]" />
                    {ride.from_location} ← {ride.to_location}
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#07998e]" />
                    {ride.departure_time}
                  </p>
                  <p>المسافة: {ride.distance_km} كم</p>
                  <p>المقاعد المتاحة: {ride.available_seats}</p>
                  <p>السيارة: {ride.car_model}</p>
                  <p>السائق: {ride.driver_name}</p>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#e4eeeb] pt-5">
                  <div>
                    <p className="text-xs text-[#7d929b]">سعر المقعد</p>
                    <p className="text-3xl font-bold text-[#07998e]">{ride.price} ج.م</p>
                  </div>
                  <a
                    href={`tel:${ride.driver_phone}`}
                    className="inline-flex items-center gap-2 rounded-[12px] bg-[#07998e] px-6 py-3 text-sm font-bold text-white hover:bg-[#087e77]"
                  >
                    <Phone className="h-4 w-4" />
                    <span dir="ltr">{ride.driver_phone}</span>
                  </a>
                </div>
              </div>
            );
          })()}

        {spot && (
          <div className="rounded-[20px] border border-[#e4eeeb] bg-white p-7 shadow-[var(--shadow-sahl-card)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f6f2] px-3 py-1 text-xs font-bold text-[#078e84]">
                <BookOpen className="h-3.5 w-3.5" />
                مكان مذاكرة
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#12384c] dark:border dark:border-[#2f5a71] dark:bg-[#091f2c] px-3 py-1 text-xs font-bold text-white">
                <Star className="h-3 w-3 fill-white" />
                {spot.rating}
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-bold text-[#17394b]">{spot.name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-[#6b8089]">
              <MapPin className="h-4 w-4 text-[#07998e]" />
              {spot.location} — {spot.city}
            </p>
            <p className="mt-4 text-sm leading-8 text-[#536a75]">{spot.description}</p>
            <div className="mt-6 grid gap-3 rounded-[14px] bg-[#f7faf9] p-4 text-sm text-[#536a75] sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <Wifi className="h-4 w-4 text-[#07998e]" />
                {spot.has_wifi ? "إنترنت سريع متاح" : "لا يوجد إنترنت"}
              </p>
              <p className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-[#07998e]" />
                {spot.has_power ? "مقابس كهرباء لكل مقعد" : "مقابس محدودة"}
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#07998e]" />
                {spot.opening_hours}
              </p>
              <p>
                مستوى الهدوء:{" "}
                {spot.noise_level === "quiet"
                  ? "هادئ"
                  : spot.noise_level === "moderate"
                    ? "متوسط"
                    : "حيوي"}
              </p>
            </div>
            <p className="mt-6 text-2xl font-bold text-[#07998e]">
              {spot.hourly_price === 0 ? "مجاني تماماً" : `${spot.hourly_price} ج.م / ساعة`}
            </p>
          </div>
        )}

        {offer && (
          <div className="rounded-[20px] border border-[#e4eeeb] bg-white p-7 shadow-[var(--shadow-sahl-card)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f6f2] px-3 py-1 text-xs font-bold text-[#078e84]">
                <Ticket className="h-3.5 w-3.5" />
                عرض طلابي
              </span>
              <span className="rounded-full bg-[#12384c] dark:border dark:border-[#2f5a71] dark:bg-[#091f2c] px-3 py-1 text-xs font-bold text-white">
                خصم {offer.discount_percent}%
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-bold text-[#17394b]">{offer.title}</h1>
            <p className="mt-2 text-sm text-[#6b8089]">
              مقدم من <b className="text-[#17394b]">{offer.vendor_name}</b> — {offer.city}
            </p>
            <p className="mt-4 text-sm leading-8 text-[#536a75]">{offer.description}</p>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-dashed border-[#07998e]/40 bg-[#e9f7f4] p-5">
              <div>
                <p className="text-xs font-semibold text-[#536a75]">كود الخصم</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#078d83]">
                  {offer.promo_code}
                </p>
                <p className="mt-1 text-xs text-[#6b8089]">
                  متاح: {offer.stock} · ينتهي في {offer.expires_at}
                </p>
              </div>
              <div className="text-end">
                <p className="text-sm text-[#7d929b] line-through">{offer.original_price} ج.م</p>
                <p className="text-3xl font-bold text-[#07998e]">{offer.discount_price} ج.م</p>
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
