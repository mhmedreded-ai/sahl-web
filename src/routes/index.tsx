import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Home,
  MapPin,
  PhoneCall,
  PlusCircle,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";
import { PropertyCard, type Property } from "@/components/PropertyCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { listProperties } from "@/lib/api/properties-fn";
import { getFallbackImage, TYPE_LABEL } from "@/lib/property-assets";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SAHL — سهل | منصة السكن والعقارات الأسهل في مصر" },
      {
        name: "description",
        content:
          "ابحث عن شقق وسكن للإيجار والبيع، فيلات، محلات، ومكاتب إدارية في كل أنحاء مصر بسهولة وموثوقية عبر SAHL.",
      },
      { property: "og:title", content: "SAHL — سهل | منصة السكن والعقارات الأسهل في مصر" },
      {
        property: "og:description",
        content: "سكن وعقارات للإيجار والبيع — كل ده في مكان واحد مع سهل.",
      },
    ],
  }),
  component: Index,
});

const categories = [
  {
    icon: Home,
    label: "شقق وسكن",
    type: "apartment",
    desc: "شقق سكنية ومفروشة قريبة من الجامعات والمواصلات والخدمات.",
  },
  {
    icon: Building2,
    label: "فيلات",
    type: "villa",
    desc: "فيلات مستقلة وتاون هاوس في أرقى الكمبوندات والمدن الجديدة.",
  },
  {
    icon: Store,
    label: "محلات تجارية",
    type: "shop",
    desc: "مواقع تجارية حيوية مناسبة للأنشطة الخدمية والمشروعات الناشئة.",
  },
  {
    icon: Briefcase,
    label: "مكاتب إدارية",
    type: "office",
    desc: "مساحات عمل ومكاتب مجهزة في مراكز الأعمال والمحاور الرئيسية.",
  },
];

const steps = [
  {
    num: "01",
    title: "ابحث وصفِّ بسهولة",
    desc: "حدد نوع الوحدة والمنطقة المناسبة لك وشاهد الخيارات المتاحة بالأسعار والتفاصيل الكاملة.",
  },
  {
    num: "02",
    title: "قارن واختر الأفضل",
    desc: "تصفح الصور والمساحة وعدد الغرف وطريقة العرض (بيع أو إيجار) لاختيار الأنسب لميزانيتك.",
  },
  {
    num: "03",
    title: "تواصل مباشرة مع المالك",
    desc: "اتصل بالمعلن أو صاحب العقار بدون وسطاء معقدين ورتّب المعاينة في الوقت المناسب لك.",
  },
];

const metrics = [
  { value: "+2,500", label: "عقار ووحدة سكنية" },
  { value: "+15,000", label: "مستخدم نشط" },
  { value: "98%", label: "رضا العملاء" },
];

function Index() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    listProperties()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("[featured]", error);
          setFeatured([]);
          return;
        }
        setFeatured(
          (data ?? []).slice(0, 6).map((r) => {
            const imgs = [...(r.property_images ?? [])].sort(
              (a, b) => a.display_order - b.display_order,
            );
            return {
              id: r.id,
              title: r.title,
              location: r.location,
              price: Number(r.price),
              type: TYPE_LABEL[r.type] ?? r.type,
              listing_type: r.listing_type,
              beds: r.bedrooms ?? 0,
              baths: r.bathrooms ?? 0,
              area: Number(r.area ?? 0),
              rent_price_monthly: r.rent_price_monthly,
              rent_price_yearly: r.rent_price_yearly,
              image: imgs[0]?.url ?? getFallbackImage(r.type),
              badge: r.is_premium ? "مميز" : undefined,
            };
          }),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      {/* Section 1: Signature SAHL Split Light Hero */}
      <section
        className="overflow-hidden border-b border-[#e4eeeb]"
        style={{ background: "var(--gradient-sahl-hero)" }}
      >
        <div className="mx-auto grid min-h-[560px] max-w-7xl grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-[1.08fr_0.92fr] lg:py-20">
          <div>
            <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">
              SAHL LIVING PLATFORM
            </span>
            <h1 className="mt-4 text-4xl font-bold leading-[1.28] text-[#17394b] sm:text-5xl lg:text-[58px]">
              ابحث عن سكنك وعقارك،
              <span className="mt-1 block text-[#07998e]">أسهل مع سهل.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-[#6b8089] sm:text-[17px]">
              شقق وسكن للإيجار، فيلات، محلات تجارية، ومكاتب إدارية في كل أنحاء مصر — تجربة بحث بسيطة
              وتواصل مباشر في مكان واحد.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/properties"
                className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#07998e] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#087e77]"
              >
                استكشف العقارات
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link
                to="/add-property"
                className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#dce8e5] bg-white px-6 py-3.5 text-sm font-semibold text-[#17394b] transition-colors hover:bg-[#e9f7f4]"
              >
                <PlusCircle className="h-4 w-4 text-[#07998e]" />
                أضف إعلانك مجاناً
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#dce8e5] bg-[#e9f7f4] px-5 py-3.5 text-sm font-semibold text-[#078d83] transition-colors hover:bg-[#d7efea]"
              >
                الخدمات الطلابية
              </Link>
            </div>

            {/* Integrated Search Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                navigate({
                  to: "/properties",
                  search: {
                    type: (f.get("type") as string) || undefined,
                    city: (f.get("city") as string) || undefined,
                  },
                });
              }}
              className="mt-8 rounded-[16px] border border-[#dce8e5] bg-white p-2 shadow-[var(--shadow-sahl-card)]"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.2fr_auto]">
                <select
                  name="type"
                  aria-label="نوع العقار"
                  className="rounded-[12px] border border-transparent bg-[#f7faf9] px-4 py-3 text-sm font-medium text-[#173246] focus:border-[#07998e] focus:bg-white focus:outline-none"
                >
                  <option value="">كل أنواع العقارات</option>
                  <option value="apartment">شقة</option>
                  <option value="villa">فيلا</option>
                  <option value="shop">محل</option>
                  <option value="office">مكتب</option>
                </select>
                <input
                  name="city"
                  placeholder="ابحث بالمنطقة أو المدينة (مثال: الدقي)"
                  className="rounded-[12px] border border-transparent bg-[#f7faf9] px-4 py-3 text-sm font-medium text-[#173246] placeholder:text-[#7d929b] focus:border-[#07998e] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#07998e] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#087e77]"
                >
                  <Search className="h-4 w-4" />
                  ابحث
                </button>
              </div>
            </form>

            <div className="mt-5 flex items-center gap-2 text-xs font-medium text-[#6e858d]">
              <ShieldCheck className="h-[18px] w-[18px] text-[#07998e]" />
              <span>إعلانات موثقة ومحدثة مع تواصل مباشر وآمن مع الملاك</span>
            </div>
          </div>

          {/* Signature SAHL Hero Visual Card */}
          <div className="relative mx-auto grid h-[350px] w-full max-w-[440px] place-items-center sm:h-[410px]">
            <div
              className="absolute h-[280px] w-[280px] rounded-full bg-[#d7efea] sm:h-[340px] sm:w-[340px]"
              aria-hidden="true"
            />
            <div className="relative z-10 flex h-[245px] w-[215px] -rotate-3 flex-col items-center justify-center gap-2.5 rounded-[26px] border border-[#e4eeeb] bg-white shadow-[var(--shadow-sahl-hero)] transition-transform duration-300 hover:rotate-0 sm:h-[260px] sm:w-[230px]">
              <div className="grid h-[82px] w-[82px] place-items-center rounded-[25px] bg-[#0b9c90] text-[50px] font-bold text-white shadow-sm">
                س
              </div>
              <b className="text-2xl font-bold tracking-tight text-[#17394b]">SAHL</b>
              <span className="text-xs font-medium text-[#81939a]">Make Living Easier</span>
            </div>

            <div className="absolute right-0 top-8 z-20 flex items-center gap-2.5 rounded-[14px] border border-[#e4eeeb] bg-white px-4 py-3 text-xs font-semibold text-[#17394b] shadow-[var(--shadow-sahl-float)]">
              <ShieldCheck className="h-4 w-4 text-[#07998e]" />
              <span>سكن وعقارات موثقة</span>
            </div>

            <div className="absolute bottom-16 left-0 z-20 flex items-center gap-2.5 rounded-[14px] border border-[#e4eeeb] bg-white px-4 py-3 text-xs font-semibold text-[#17394b] shadow-[var(--shadow-sahl-float)]">
              <MapPin className="h-4 w-4 text-[#07998e]" />
              <span>+50 مدينة ومنطقة</span>
            </div>

            <div className="absolute bottom-2 right-6 z-20 flex items-center gap-2.5 rounded-[14px] border border-[#e4eeeb] bg-white px-4 py-3 text-xs font-semibold text-[#17394b] shadow-[var(--shadow-sahl-float)]">
              <PhoneCall className="h-4 w-4 text-[#07998e]" />
              <span>تواصل مباشر مع المالك</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Categories (EXPLORE SAHL) */}
      <section id="categories" className="mx-auto max-w-7xl px-6 py-20">
        <div className="text-center">
          <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">EXPLORE SAHL</span>
          <h2 className="mt-2 text-3xl font-bold text-[#17394b]">
            كل خيارات السكن والعقارات في مكان واحد
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#6b8089]">
            اختر الفئة المناسبة لاحتياجك واستعرض الإعلانات المتاحة فوراً
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map(({ icon: Icon, label, type, desc }) => (
            <Link
              key={type}
              to="/properties"
              search={{ type }}
              className="group rounded-[18px] border border-[#e4eeeb] bg-white p-6 text-start transition-all duration-200 hover:-translate-y-1 hover:border-[#07998e]/40 hover:shadow-[var(--shadow-sahl-card)]"
            >
              <div className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#e6f6f2] text-[#078e84] transition-colors group-hover:bg-[#07998e] group-hover:text-white">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#17394b]">{label}</h3>
              <p className="mt-2 min-h-[52px] text-[13px] leading-6 text-[#71858d]">{desc}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#07998e]">
                اكتشف المزيد
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 3: Latest Listings (DISCOVER SAHL) */}
      <section id="properties" className="border-y border-[#e4eeeb] bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">
                DISCOVER SAHL
              </span>
              <h2 className="mt-2 text-3xl font-bold text-[#17394b]">أحدث العقارات والسكن</h2>
              <p className="mt-2 text-sm text-[#6b8089]">
                أحدث الإعلانات المضافة على منصة سهل جاهزة للمعاينة والتواصل
              </p>
            </div>
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#dce8e5] bg-[#f7faf9] px-4 py-2.5 text-sm font-semibold text-[#078d83] transition-colors hover:bg-[#e9f7f4]"
            >
              عرض جميع العقارات
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[360px] animate-pulse rounded-[18px] border border-[#e4eeeb] bg-[#f7faf9]"
                />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="mt-10 rounded-[18px] border border-dashed border-[#dce8e5] bg-[#f7faf9] py-20 text-center">
              <p className="text-lg font-bold text-[#17394b]">لا توجد عقارات منشورة بعد</p>
              <p className="mt-2 text-sm text-[#6b8089]">كن أول من يضيف إعلانه على منصة سهل.</p>
              <Link
                to="/add-property"
                className="mt-6 inline-flex items-center gap-2 rounded-[12px] bg-[#07998e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#087e77]"
              >
                <PlusCircle className="h-4 w-4" />
                أضف عقارك الآن
              </Link>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 4: Signature SAHL Dark Navy Band (HOW SAHL WORKS) */}
      <section className="bg-[#12384c] py-20 text-white dark:border-y dark:border-[#244b60] dark:bg-[#091f2c]">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <span className="text-xs font-bold tracking-[0.14em] text-[#56c9b8]">
                HOW SAHL WORKS
              </span>
              <h2 className="mt-3 max-w-md text-3xl font-bold leading-snug text-white">
                كيف تجد سكنك أو عقارك المناسب مع سهل؟
              </h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-[#b6c9cd]">
                صممنا خطوات بسيطة وواضحة توفر وقتك وتوصلك للخيارات الحقيقية بدون تعقيد.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#4d7180]/60 pt-6">
                {metrics.map((m) => (
                  <div key={m.label}>
                    <div className="text-2xl font-bold text-[#56c9b8] sm:text-3xl">{m.value}</div>
                    <div className="mt-1 text-xs text-[#b6c9cd]">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              {steps.map((step) => (
                <article key={step.num} className="border-t border-[#4d7180] pt-5">
                  <b className="text-3xl font-bold text-[#56c9b8]">{step.num}</b>
                  <h3 className="mt-3 text-base font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-[13px] leading-7 text-[#b6c9cd]">{step.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Clean Owner CTA Banner */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="flex flex-col items-center justify-between gap-6 rounded-[24px] border border-[#e4eeeb] bg-white p-10 text-center shadow-[var(--shadow-sahl-card)] md:flex-row md:p-14 md:text-start">
          <div>
            <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">
              LIST WITH SAHL
            </span>
            <h2 className="mt-2 text-2xl font-bold text-[#17394b] sm:text-3xl">
              عندك شقة أو عقار للإيجار أو البيع؟
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-[#6b8089]">
              انشر إعلانك في دقائق مع الصور والتفاصيل الكاملة وتواصل مباشرة مع الباحثين المهتمين.
            </p>
          </div>
          <Link
            to="/add-property"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[#07998e] px-7 py-4 text-sm font-bold text-white transition-colors hover:bg-[#087e77]"
          >
            <PlusCircle className="h-5 w-5" />
            أضف إعلانك مجاناً
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
