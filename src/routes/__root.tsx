import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { SahlBrand } from "@/components/SahlBrand";
import { StudentAssistantWidget } from "@/components/StudentAssistantWidget";
import { Toaster } from "@/components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { trackVisit } from "@/lib/api/properties-fn";

function NotFoundComponent() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-[#f7faf9] px-4 py-12"
      dir="rtl"
    >
      <div className="w-full max-w-md rounded-[20px] border border-[#e4eeeb] bg-white p-10 text-center shadow-[var(--shadow-sahl-auth)]">
        <div className="mb-6 flex justify-center">
          <SahlBrand size="sm" showSubtitle={false} />
        </div>
        <h1 className="text-7xl font-bold text-[#07998e]">404</h1>
        <h2 className="mt-3 text-xl font-bold text-[#17394b]">الصفحة غير موجودة</h2>
        <p className="mt-2 text-sm leading-7 text-[#6b8089]">
          الصفحة التي تبحث عنها غير موجودة أو تم نقلها إلى رابط آخر.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-[12px] bg-[#07998e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#087e77]"
          >
            العودة للرئيسية
          </Link>
          <Link
            to="/properties"
            className="inline-flex items-center justify-center rounded-[12px] border border-[#dce8e5] bg-white px-5 py-2.5 text-sm font-semibold text-[#17394b] transition-colors hover:bg-[#e9f7f4]"
          >
            تصفح العقارات
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-[#f7faf9] px-4 py-12"
      dir="rtl"
    >
      <div className="w-full max-w-md rounded-[20px] border border-[#e4eeeb] bg-white p-10 text-center shadow-[var(--shadow-sahl-auth)]">
        <div className="mb-6 flex justify-center">
          <SahlBrand size="sm" showSubtitle={false} />
        </div>
        <h1 className="text-xl font-bold text-[#17394b]">حدث خطأ غير متوقع</h1>
        <p className="mt-2 text-sm leading-7 text-[#6b8089]">
          حدث خطأ من جانبنا. يمكنك المحاولة مجدداً أو العودة إلى الرئيسية في سهل.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-[12px] bg-[#07998e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#087e77]"
          >
            حاول مجدداً
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-[12px] border border-[#dce8e5] bg-white px-5 py-2.5 text-sm font-semibold text-[#17394b] transition-colors hover:bg-[#e9f7f4]"
          >
            العودة للرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#102b3f" },
      { title: "SAHL — سهل | منصة السكن والعقارات الأسهل في مصر" },
      {
        name: "description",
        content:
          "ابحث عن سكنك أو عقارك في مصر بسهولة مع SAHL (سهل). شقق للإيجار والبيع، فيلات، محلات، ومكاتب مع تواصل مباشر مع الملاك.",
      },
      { name: "author", content: "SAHL" },
      { property: "og:title", content: "SAHL — سهل | منصة السكن والعقارات الأسهل في مصر" },
      {
        property: "og:description",
        content: "سكن وعقارات للإيجار والبيع بتجربة بحث واضحة ومباشرة على منصة سهل.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "SAHL — سهل | منصة السكن والعقارات الأسهل في مصر" },
      {
        name: "twitter:description",
        content: "سكن وعقارات للإيجار والبيع بتجربة بحث واضحة ومباشرة على منصة سهل.",
      },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var t=localStorage.getItem("sahl_theme");if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}else{document.documentElement.classList.remove("dark");document.documentElement.style.colorScheme="light";}}catch(e){}})();',
          }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    trackVisit().catch(() => {
      // Ignore transient analytics tracking failures
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <StudentAssistantWidget />
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  );
}
