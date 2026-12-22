import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Bath, Bed, Loader2, MapPin, Maximize, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";
import {
  deleteProperty as deleteProp,
  getProfile,
  getProperty,
  trackPropertyView,
} from "@/lib/api/properties-fn";
import type { ProfileRecord, PropertyRecord } from "@/lib/db";
import { getFallbackImage, TYPE_LABEL } from "@/lib/property-assets";

export const Route = createFileRoute("/properties/$id")({
  head: () => ({ meta: [{ title: "تفاصيل العقار | SAHL سهل" }] }),
  component: PropertyDetail,
  errorComponent: () => (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />
      <div className="flex flex-1 items-center justify-center px-6 py-20">
        <div className="max-w-md rounded-[20px] border border-[#e4eeeb] bg-white p-10 text-center shadow-[var(--shadow-sahl-card)]">
          <h1 className="text-2xl font-bold text-[#17394b]">حدث خطأ في تحميل العقار</h1>
          <Link
            to="/properties"
            className="mt-5 inline-block rounded-[10px] bg-[#07998e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#087e77]"
          >
            عودة للعقارات
          </Link>
        </div>
      </div>
      <SiteFooter />
    </div>
  ),
});

function PropertyDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<PropertyRecord | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        setActiveImg(0);

        const res = await getProperty({ data: id });
        if (cancelled) return;
        const prop = res?.data ?? null;
        const pErr = res?.error as { message?: string } | null;

        if (pErr) {
          setError(pErr.message ?? "خطأ في تحميل العقار");
          setData(null);
          return;
        }

        if (prop) {
          setData(prop);
          const profileRes = await getProfile({ data: prop.owner_id });
          if (!cancelled && profileRes?.data) setProfile(profileRes.data);
          trackPropertyView({ data: id }).catch(() => {
            // Ignore transient view tracking errors
          });
        } else {
          setData(null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "خطأ في تحميل العقار");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDelete = async () => {
    if (!confirm("هل أنت متأكد من حذف هذا العقار؟")) return;
    setDeleting(true);
    const delRes = await deleteProp({ data: id });
    if (delRes?.error) {
      toast.error("فشل الحذف، حاول مرة أخرى");
      setDeleting(false);
    } else {
      toast.success("تم حذف العقار");
      navigate({ to: "/properties" });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#07998e]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-6 py-20">
          <div className="w-full rounded-[20px] border border-[#e4eeeb] bg-white p-10 text-center shadow-[var(--shadow-sahl-card)]">
            <h1 className="text-2xl font-bold text-[#17394b]">
              {error ? "خطأ في التحميل" : "العقار غير موجود"}
            </h1>
            {error && <p className="mt-2 text-sm text-[#b42318]">{error}</p>}
            <Link
              to="/properties"
              className="mt-6 inline-block rounded-[12px] bg-[#07998e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#087e77]"
            >
              عودة للعقارات
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const imgs = [...(data.property_images ?? [])].sort((a, b) => a.display_order - b.display_order);
  const mainImg = imgs[activeImg]?.url ?? getFallbackImage(data.type);
  const contactPhone = data.contact_phone || profile?.phone;
  const isOwner = user?.id === data.owner_id || Boolean(user?.is_admin);
  const isRent = data.listing_type === "rent";

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#dce8e5] bg-white px-4 py-2 text-sm font-medium text-[#536a75] transition-colors hover:bg-[#e9f7f4] hover:text-[#078d83]"
          >
            <ArrowRight className="h-4 w-4" />
            العودة للعقارات
          </Link>
          {isOwner && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#fecdca] bg-[#fff1f0] px-4 py-2 text-sm font-semibold text-[#b42318] transition-colors hover:bg-[#b42318] hover:text-white disabled:opacity-50"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              حذف العقار
            </button>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div>
            <div className="overflow-hidden rounded-[20px] border border-[#e4eeeb] bg-white shadow-[var(--shadow-sahl-card)]">
              <img src={mainImg} alt={data.title} className="aspect-[4/3] w-full object-cover" />
            </div>

            {imgs.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {imgs.map((img, i) => (
                  <button
                    key={img.id ?? img.url}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={`overflow-hidden rounded-[12px] border-2 bg-white transition-all ${
                      activeImg === i
                        ? "border-[#07998e] shadow-sm"
                        : "border-[#e4eeeb] hover:border-[#07998e]/40"
                    }`}
                  >
                    <img src={img.url} alt="" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-6 rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold text-white ${
                    isRent
                      ? "bg-[#07998e]"
                      : "bg-[#12384c] dark:border dark:border-[#2f5a71] dark:bg-[#091f2c]"
                  }`}
                >
                  {isRent ? "للإيجار" : "للبيع"}
                </span>
                <span className="rounded-full bg-[#e6f6f2] px-3 py-1 text-xs font-bold text-[#078e84]">
                  {TYPE_LABEL[data.type] ?? data.type}
                </span>
                {data.is_premium && (
                  <span className="rounded-full bg-[#0d9d91] px-3 py-1 text-xs font-bold text-white">
                    إعلان مميز
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-2xl font-bold text-[#17394b] sm:text-3xl">{data.title}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[#6b8089]">
                <MapPin className="h-4 w-4 text-[#07998e]" />
                {data.location}
                {data.city ? ` — ${data.city}` : ""}
              </p>

              <div className="mt-6 flex flex-wrap gap-6 border-y border-[#e4eeeb] py-4 text-sm font-medium text-[#536a75]">
                {data.bedrooms > 0 && (
                  <span className="flex items-center gap-2">
                    <Bed className="h-5 w-5 text-[#07998e]" />
                    {data.bedrooms} غرف
                  </span>
                )}
                {data.bathrooms > 0 && (
                  <span className="flex items-center gap-2">
                    <Bath className="h-5 w-5 text-[#07998e]" />
                    {data.bathrooms} حمام
                  </span>
                )}
                {data.area && (
                  <span className="flex items-center gap-2">
                    <Maximize className="h-5 w-5 text-[#07998e]" />
                    {data.area} م²
                  </span>
                )}
              </div>

              {data.description && (
                <div className="mt-6">
                  <h2 className="text-lg font-bold text-[#17394b]">تفاصيل العقار</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-8 text-[#6b8089]">
                    {data.description}
                  </p>
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]">
              <span className="text-[11px] font-bold tracking-[0.12em] text-[#07998e]">
                {isRent ? "RENTAL PRICE" : "SALE PRICE"}
              </span>
              {isRent ? (
                <>
                  <p className="mt-2 text-xs text-[#7d929b]">الإيجار الشهري</p>
                  <p className="mt-1 text-3xl font-bold text-[#07998e]">
                    {Number(data.rent_price_monthly ?? data.price).toLocaleString("ar-EG")} ج.م
                    <span className="text-sm font-medium text-[#6b8089]"> / الشهر</span>
                  </p>
                  {data.rent_price_yearly && (
                    <p className="mt-2 text-sm text-[#6b8089]">
                      {Number(data.rent_price_yearly).toLocaleString("ar-EG")} ج.م / سنوياً
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="mt-2 text-xs text-[#7d929b]">سعر البيع الإجمالي</p>
                  <p className="mt-1 text-3xl font-bold text-[#07998e]">
                    {Number(data.price).toLocaleString("ar-EG")} ج.م
                  </p>
                </>
              )}
            </div>

            <div className="rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]">
              <h3 className="text-sm font-bold text-[#17394b]">المالك / المعلن</h3>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e6f6f2] text-lg font-bold text-[#078e84]">
                  {profile?.full_name?.[0] ?? "س"}
                </div>
                <div>
                  <p className="font-bold text-[#17394b]">{profile?.full_name ?? "مالك العقار"}</p>
                  <p className="text-xs text-[#7d929b]">معلن عبر منصة سهل</p>
                </div>
              </div>
              {contactPhone ? (
                <a
                  href={`tel:${contactPhone}`}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#07998e] py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#087e77]"
                >
                  <Phone className="h-4 w-4" />
                  <span dir="ltr">{contactPhone}</span>
                </a>
              ) : (
                <p className="mt-4 rounded-[10px] bg-[#f7faf9] p-3 text-center text-xs text-[#7d929b]">
                  لم يتم إضافة رقم تواصل بعد
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
