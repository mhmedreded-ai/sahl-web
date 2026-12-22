import { Link } from "@tanstack/react-router";
import { Bath, Bed, MapPin, Maximize } from "lucide-react";

export interface Property {
  id: string;
  title: string;
  location: string;
  price: number;
  type: string;
  listing_type?: "sale" | "rent";
  rent_price_monthly?: number | null;
  rent_price_yearly?: number | null;
  beds: number;
  baths: number;
  area: number;
  image: string;
  badge?: string;
}

export function PropertyCard({ property }: { property: Property }) {
  const isRent = property.listing_type === "rent";

  return (
    <Link
      to="/properties/$id"
      params={{ id: property.id }}
      className="group block overflow-hidden rounded-[18px] border border-[#e4eeeb] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#07998e]/40 hover:shadow-[var(--shadow-sahl-card)]"
    >
      <article className="flex h-full flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-[#edf4f2]">
          <img
            src={property.image}
            alt={property.title}
            loading="lazy"
            width={1024}
            height={768}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm ${
                isRent
                  ? "bg-[#07998e]"
                  : "bg-[#12384c] dark:border dark:border-[#2f5a71] dark:bg-[#091f2c]"
              }`}
            >
              {isRent ? "للإيجار" : "للبيع"}
            </span>
            {property.badge && (
              <span className="rounded-full bg-[#0d9d91] px-3 py-1 text-xs font-bold text-white shadow-sm">
                {property.badge}
              </span>
            )}
          </div>
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#078e84] shadow-sm backdrop-blur-sm">
            {property.type}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-4 p-5">
          <div>
            <h3 className="line-clamp-1 text-lg font-bold text-[#17394b] transition-colors group-hover:text-[#07998e]">
              {property.title}
            </h3>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#6b8089]">
              <MapPin className="h-4 w-4 shrink-0 text-[#07998e]" />
              <span className="line-clamp-1">{property.location}</span>
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-[#e4eeeb] pt-3.5 text-xs font-medium text-[#617581]">
            <span className="flex items-center gap-1.5">
              <Bed className="h-4 w-4 text-[#078e84]" />
              {property.beds} غرف
            </span>
            <span className="flex items-center gap-1.5">
              <Bath className="h-4 w-4 text-[#078e84]" />
              {property.baths} حمام
            </span>
            <span className="flex items-center gap-1.5">
              <Maximize className="h-4 w-4 text-[#078e84]" />
              {property.area} م²
            </span>
          </div>

          <div className="mt-auto flex items-end justify-between gap-2 pt-1">
            <div>
              {isRent ? (
                <>
                  <p className="text-[11px] font-medium text-[#7d929b]">الإيجار الشهري</p>
                  <p className="text-xl font-bold text-[#07998e]">
                    {Number(property.rent_price_monthly ?? property.price).toLocaleString("ar-EG")}{" "}
                    ج.م
                    <span className="text-xs font-medium text-[#6b8089]"> / شهرياً</span>
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[11px] font-medium text-[#7d929b]">سعر البيع الإجمالي</p>
                  <p className="text-xl font-bold text-[#07998e]">
                    {property.price.toLocaleString("ar-EG")} ج.م
                  </p>
                </>
              )}
            </div>
            <span className="shrink-0 rounded-[10px] bg-[#e9f7f4] px-3.5 py-2 text-xs font-bold text-[#078d83] transition-colors group-hover:bg-[#07998e] group-hover:text-white">
              التفاصيل
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
