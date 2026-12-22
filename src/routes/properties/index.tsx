import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Building2, Loader2, Search } from "lucide-react";
import { z } from "zod";
import { PropertyCard, type Property } from "@/components/PropertyCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { listProperties } from "@/lib/api/properties-fn";
import { getFallbackImage, TYPE_LABEL } from "@/lib/property-assets";

const searchSchema = z.object({
  type: z.string().optional(),
  city: z.string().optional(),
  q: z.string().optional(),
});

export const Route = createFileRoute("/properties/")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "العقارات والسكن | SAHL سهل" }] }),
  component: PropertiesPage,
});

function PropertiesPage() {
  const search = useSearch({ from: "/properties/" });
  const navigate = useNavigate({ from: "/properties/" });
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [listingFilter, setListingFilter] = useState<"all" | "sale" | "rent">("all");
  const [filters, setFilters] = useState({
    type: search.type ?? "",
    city: search.city ?? "",
    q: search.q ?? "",
  });

  useEffect(() => {
    setFilters({
      type: search.type ?? "",
      city: search.city ?? "",
      q: search.q ?? "",
    });
  }, [search.type, search.city, search.q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    listProperties()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error(error);
          setItems([]);
          return;
        }
        let filtered = data ?? [];
        if (filters.type) filtered = filtered.filter((r) => r.type === filters.type);
        if (filters.city) {
          const term = filters.city.toLowerCase();
          filtered = filtered.filter(
            (r) =>
              (r.location ?? "").toLowerCase().includes(term) ||
              (r.city ?? "").toLowerCase().includes(term),
          );
        }
        if (filters.q) {
          const q = filters.q.toLowerCase();
          filtered = filtered.filter(
            (r) =>
              (r.title ?? "").toLowerCase().includes(q) ||
              (r.description ?? "").toLowerCase().includes(q),
          );
        }
        if (listingFilter !== "all") {
          filtered = filtered.filter((r) => r.listing_type === listingFilter);
        }
        setItems(
          filtered.map((r) => {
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
  }, [filters, listingFilter]);

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      search: {
        type: filters.type || undefined,
        city: filters.city || undefined,
        q: filters.q || undefined,
      },
    });
  };

  const resetFilters = () => {
    setFilters({ type: "", city: "", q: "" });
    setListingFilter("all");
    navigate({ search: {} });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">
              DISCOVER SAHL
            </span>
            <h1 className="mt-2 text-3xl font-bold text-[#17394b] sm:text-[38px]">
              جميع العقارات والسكن
            </h1>
            <p className="mt-2 text-sm text-[#7b8c93]">
              اعثر على الوحدة المناسبة لك من بين{" "}
              <strong className="font-bold text-[#07998e]">{items.length}</strong> إعلان متاح
            </p>
          </div>

          <div className="inline-flex rounded-[12px] border border-[#dce8e5] bg-white p-1">
            {(
              [
                ["all", "الكل"],
                ["rent", "للإيجار"],
                ["sale", "للبيع"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setListingFilter(value)}
                className={`rounded-[9px] px-4 py-2 text-xs font-semibold transition-colors ${
                  listingFilter === value
                    ? "bg-[#07998e] text-white"
                    : "text-[#536a75] hover:bg-[#e9f7f4] hover:text-[#078d83]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={apply}
          className="mt-7 grid grid-cols-1 gap-3 rounded-[18px] border border-[#e4eeeb] bg-white p-4 shadow-[var(--shadow-sahl-card)] md:grid-cols-[1.2fr_0.8fr_1fr_auto]"
        >
          <input
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="ابحث بالعنوان أو الوصف..."
            className="rounded-[12px] border border-[#dce8e5] bg-[#f7faf9] px-4 py-3 text-sm text-[#173246] placeholder:text-[#7d929b] focus:border-[#07998e] focus:bg-white focus:outline-none"
          />
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            aria-label="نوع العقار"
            className="rounded-[12px] border border-[#dce8e5] bg-[#f7faf9] px-4 py-3 text-sm text-[#173246] focus:border-[#07998e] focus:bg-white focus:outline-none"
          >
            <option value="">كل الأنواع</option>
            <option value="apartment">شقة</option>
            <option value="villa">فيلا</option>
            <option value="shop">محل</option>
            <option value="office">مكتب</option>
          </select>
          <input
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
            placeholder="المنطقة أو المدينة"
            className="rounded-[12px] border border-[#dce8e5] bg-[#f7faf9] px-4 py-3 text-sm text-[#173246] placeholder:text-[#7d929b] focus:border-[#07998e] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#07998e] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#087e77]"
          >
            <Search className="h-4 w-4" />
            ابحث
          </button>
        </form>

        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-[#07998e]" />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-[18px] border border-dashed border-[#dce8e5] bg-white py-20 text-center">
            <Building2 className="mx-auto h-10 w-10 text-[#07998e]/70" />
            <h2 className="mt-3 text-lg font-bold text-[#17394b]">لا توجد عقارات مطابقة</h2>
            <p className="mt-1 text-sm text-[#7b8c93]">جرّب تغيير معايير البحث أو إزالة الفلاتر.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-[10px] border border-[#dce8e5] bg-[#e9f7f4] px-5 py-2 text-sm font-semibold text-[#078d83] hover:bg-[#d7efea]"
            >
              إعادة ضبط البحث
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
