import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { SahlBrand } from "@/components/SahlBrand";
import { toast } from "sonner";
import {
  Building2,
  Home,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Shield,
  Sparkles,
  Sun,
  User,
  X,
} from "lucide-react";

const navLinkBase =
  "flex items-center gap-1.5 rounded-[10px] px-3 py-2.5 text-sm font-medium text-[#536a75] transition-colors hover:bg-[#e9f7f4] hover:text-[#078d83]";
const navLinkActive = "bg-[#e9f7f4] text-[#078d83] font-semibold";

export function SiteHeader() {
  const { user, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const isAdmin = user?.is_admin ?? false;

  return (
    <header
      className="sticky top-0 z-50 border-b border-[#e9efed] bg-white/95 backdrop-blur-md dark:border-[#244b60] dark:bg-[#0d2b3c]/95"
      dir="rtl"
    >
      <div className="mx-auto flex min-h-[82px] max-w-7xl items-center justify-between gap-4 px-5 py-3 md:px-8">
        <Link to="/" className="shrink-0" onClick={() => setOpen(false)}>
          <SahlBrand />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1.5 md:flex" aria-label="التنقل الرئيسي">
          <Link
            to="/"
            activeOptions={{ exact: true }}
            className={navLinkBase}
            activeProps={{ className: navLinkActive }}
          >
            <Home className="h-[17px] w-[17px]" />
            الرئيسية
          </Link>
          <Link to="/properties" className={navLinkBase} activeProps={{ className: navLinkActive }}>
            <Building2 className="h-[17px] w-[17px]" />
            العقارات والسكن
          </Link>
          <Link to="/services" className={navLinkBase} activeProps={{ className: navLinkActive }}>
            <Sparkles className="h-[17px] w-[17px]" />
            الخدمات الطلابية
          </Link>
          {user && (
            <Link
              to="/add-property"
              className={navLinkBase}
              activeProps={{ className: navLinkActive }}
            >
              <PlusCircle className="h-[17px] w-[17px]" />
              أضف إعلان
            </Link>
          )}
          {user && (
            <Link to="/profile" className={navLinkBase} activeProps={{ className: navLinkActive }}>
              <User className="h-[17px] w-[17px]" />
              حسابي
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-[10px] px-3 py-2.5 text-sm font-semibold text-[#12384c] transition-colors hover:bg-[#e9f7f4] hover:text-[#078d83] dark:text-[#56c9b8] dark:hover:bg-[#18455c]"
              activeProps={{
                className:
                  "bg-[#12384c] text-white hover:bg-[#12384c] hover:text-white dark:bg-[#0d9d91] dark:text-white dark:hover:bg-[#07998e]",
              }}
            >
              <Shield className="h-[17px] w-[17px]" />
              لوحة الإدارة
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {/* Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            data-testid="theme-toggle"
            aria-label={isDark ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن"}
            title={isDark ? "الوضع الفاتح" : "الوضع الداكن"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#dce8e5] bg-white text-[#17394b] transition-colors hover:bg-[#e9f7f4] dark:border-[#2f5a71] dark:bg-[#173f55] dark:text-[#56c9b8] dark:hover:bg-[#1f526d]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-[#56c9b8]" />
            ) : (
              <Moon className="h-4 w-4 text-[#12384c]" />
            )}
          </button>

          {user ? (
            <>
              <Link
                to="/add-property"
                className="hidden items-center gap-1.5 rounded-[10px] bg-[#07998e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#087e77] sm:inline-flex"
              >
                <PlusCircle className="h-4 w-4" />
                أضف عقار
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-[10px] border border-[#dce8e5] bg-white px-3 py-2 text-sm font-medium text-[#17394b] transition-colors hover:bg-[#e9f7f4]"
                title="الملف الشخصي"
              >
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e6f6f2] text-xs font-bold text-[#078e84]">
                    {user.user_metadata?.full_name?.[0] ?? "س"}
                  </span>
                )}
                <span className="hidden max-w-[130px] truncate sm:inline">
                  {user.user_metadata?.full_name || "حسابي"}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  toast.success("تم تسجيل الخروج");
                  setOpen(false);
                }}
                className="inline-flex items-center justify-center rounded-[10px] border border-[#dce8e5] bg-white p-2.5 text-[#536a75] transition-colors hover:bg-[#fff1f0] hover:text-[#b42318]"
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#12384c] px-[18px] py-[11px] text-sm font-semibold text-white transition-colors hover:bg-[#0d2b3c] dark:bg-[#0d9d91] dark:hover:bg-[#07998e]"
            >
              <User className="h-4 w-4" />
              دخول
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-[10px] border border-[#dce8e5] bg-white p-2.5 text-[#17394b] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="القائمة"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {open && (
        <div
          className="border-t border-[#e9efed] bg-white px-5 py-4 shadow-[0_12px_25px_rgba(18,56,76,0.08)] md:hidden"
          dir="rtl"
        >
          <nav className="flex flex-col gap-1.5" aria-label="قائمة الجوال">
            <Link
              to="/"
              activeOptions={{ exact: true }}
              onClick={() => setOpen(false)}
              className={navLinkBase}
              activeProps={{ className: navLinkActive }}
            >
              <Home className="h-4 w-4" />
              الرئيسية
            </Link>
            <Link
              to="/properties"
              onClick={() => setOpen(false)}
              className={navLinkBase}
              activeProps={{ className: navLinkActive }}
            >
              <Building2 className="h-4 w-4" />
              العقارات والسكن
            </Link>
            <Link
              to="/services"
              onClick={() => setOpen(false)}
              className={navLinkBase}
              activeProps={{ className: navLinkActive }}
            >
              <Sparkles className="h-4 w-4" />
              الخدمات الطلابية
            </Link>
            {user ? (
              <>
                <Link
                  to="/add-property"
                  onClick={() => setOpen(false)}
                  className={navLinkBase}
                  activeProps={{ className: navLinkActive }}
                >
                  <PlusCircle className="h-4 w-4" />
                  أضف إعلان
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className={navLinkBase}
                    activeProps={{ className: navLinkActive }}
                  >
                    <Shield className="h-4 w-4" />
                    لوحة الإدارة
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className={navLinkBase}
                  activeProps={{ className: navLinkActive }}
                >
                  <User className="h-4 w-4" />
                  الملف الشخصي
                </Link>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setOpen(false)}
                className="mt-1 flex items-center justify-center gap-2 rounded-[10px] bg-[#12384c] px-4 py-2.5 text-sm font-semibold text-white dark:bg-[#0d9d91] dark:hover:bg-[#07998e]"
              >
                <User className="h-4 w-4" />
                تسجيل الدخول
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
