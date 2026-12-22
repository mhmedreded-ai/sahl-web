import { Link } from "@tanstack/react-router";
import { SahlBrand } from "@/components/SahlBrand";

export function SiteFooter() {
  return (
    <footer
      className="bg-[#0d2b3c] text-white dark:border-t dark:border-[#244b60] dark:bg-[#091f2c]"
      dir="rtl"
    >
      <div className="mx-auto max-w-7xl px-6 pb-6 pt-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Link to="/" className="inline-flex">
              <SahlBrand variant="dark" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-[#a9bdc4]">
              منصة سهل تجمع لك خيارات السكن والإيجار والعقارات التجارية والإدارية في مصر بتجربة بحث
              واضحة وتواصل مباشر مع الملاك.
            </p>
            <p className="mt-2 text-xs font-medium tracking-wide text-[#56c9b8]">
              Make Living Easier
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-white">الخدمات والفئات</h3>
            <div className="flex flex-col items-start gap-1.5 text-sm text-[#bcd0d3]">
              <Link to="/properties" className="py-0.5 transition-colors hover:text-[#56c9b8]">
                جميع العقارات والسكن
              </Link>
              <Link
                to="/properties"
                search={{ type: "apartment" }}
                className="py-0.5 transition-colors hover:text-[#56c9b8]"
              >
                شقق وسكن
              </Link>
              <Link
                to="/properties"
                search={{ type: "villa" }}
                className="py-0.5 transition-colors hover:text-[#56c9b8]"
              >
                فيلات
              </Link>
              <Link
                to="/properties"
                search={{ type: "shop" }}
                className="py-0.5 transition-colors hover:text-[#56c9b8]"
              >
                محلات تجارية
              </Link>
              <Link
                to="/properties"
                search={{ type: "office" }}
                className="py-0.5 transition-colors hover:text-[#56c9b8]"
              >
                مكاتب إدارية
              </Link>
              <Link to="/services" className="py-0.5 font-semibold text-[#56c9b8] hover:underline">
                الخدمات الطلابية والمواصلات
              </Link>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-white">الحساب</h3>
            <div className="flex flex-col items-start gap-1.5 text-sm text-[#bcd0d3]">
              <Link to="/auth" className="py-0.5 transition-colors hover:text-[#56c9b8]">
                تسجيل الدخول
              </Link>
              <Link to="/add-property" className="py-0.5 transition-colors hover:text-[#56c9b8]">
                أضف إعلان جديد
              </Link>
              <Link to="/profile" className="py-0.5 transition-colors hover:text-[#56c9b8]">
                الملف الشخصي
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[#365160] pt-5 text-xs text-[#a9bdc4] sm:flex-row">
          <small className="text-xs text-[#a9bdc4]">© 2026 SAHL — سهل. جميع الحقوق محفوظة.</small>
          <span className="text-[#56c9b8]/90">SAHL Housing & Real Estate Platform</span>
        </div>
      </div>
    </footer>
  );
}
