import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Building2, Eye, Loader2, Shield, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { USERS_KEY, useAuth } from "@/hooks/useAuth";
import {
  getAdminStats,
  toggleFeatured,
  togglePremium,
  updatePropertyPrice,
} from "@/lib/api/properties-fn";
import { TYPE_LABEL } from "@/lib/property-assets";

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  is_admin: boolean;
  created_at: string;
  avatar?: string;
}

interface AdminPropertyRow {
  id: string;
  title: string;
  view_count: number;
  is_premium: boolean;
  is_featured: boolean;
  price: number;
  listing_type: "sale" | "rent";
  type: string;
  owner_id: string;
  created_at: string;
}

interface AdminStats {
  total_visits: number;
  today_visits: number;
  total_users: number;
  total_properties: number;
  total_images: number;
  properties: AdminPropertyRow[];
  users: AdminUserRow[];
}

function loadLocalUsers(): AdminUserRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const users = JSON.parse(raw) as AdminUserRow[];
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      is_admin: u.is_admin,
      created_at: u.created_at ?? new Date().toISOString(),
      avatar: u.avatar,
    }));
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "لوحة التحكم | SAHL سهل" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.is_admin ?? false;
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [busy, setBusy] = useState(true);
  const [editingPrice, setEditingPrice] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  async function reloadStats() {
    const res = await getAdminStats();
    const rawData = res?.data;
    const users: AdminUserRow[] = [...(rawData?.users ?? [])];
    const localUsers = loadLocalUsers();
    for (const lu of localUsers) {
      if (!users.find((u) => u.email === lu.email)) {
        users.push({
          id: lu.id ?? "local",
          email: lu.email,
          full_name: lu.full_name,
          is_admin: lu.is_admin,
          created_at: lu.created_at ?? new Date().toISOString(),
          avatar: lu.avatar,
        });
      }
    }
    setStats({
      total_visits: rawData?.total_visits ?? 0,
      today_visits: rawData?.today_visits ?? 0,
      total_properties: rawData?.total_properties ?? 0,
      total_images: rawData?.total_images ?? 0,
      properties: (rawData?.properties ?? []) as AdminPropertyRow[],
      users,
      total_users: users.length,
    });
  }

  useEffect(() => {
    if (user && isAdmin) {
      setBusy(true);
      reloadStats().finally(() => setBusy(false));
    } else if (user && !isAdmin) {
      setBusy(false);
    }
  }, [user, isAdmin]);

  if (authLoading || busy) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#07998e]" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-6 py-20">
          <div className="w-full rounded-[20px] border border-[#e4eeeb] bg-white p-10 text-center shadow-[var(--shadow-sahl-card)]">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-[16px] bg-[#e6f6f2] text-[#078e84]">
              <Shield className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-[#17394b]">غير مصرح بالدخول</h1>
            <p className="mt-2 text-sm text-[#6b8089]">هذه الصفحة مخصصة للمشرفين فقط</p>
            <Link
              to="/"
              className="mt-6 inline-block rounded-[12px] bg-[#07998e] px-6 py-3 text-sm font-bold text-white hover:bg-[#087e77]"
            >
              العودة للرئيسية
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const safeStats: AdminStats = stats ?? {
    total_visits: 0,
    today_visits: 0,
    total_users: 0,
    total_properties: 0,
    total_images: 0,
    properties: [],
    users: [],
  };

  const card =
    "rounded-[18px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]";
  const input =
    "rounded-[10px] border border-[#dce8e5] bg-[#f7faf9] px-3 py-1.5 text-sm text-[#173246] focus:border-[#07998e] focus:bg-white focus:outline-none";

  const kpis = [
    { icon: Users, value: safeStats.total_users, label: "إجمالي المستخدمين" },
    { icon: Building2, value: safeStats.total_properties, label: "إجمالي العقارات" },
    { icon: Eye, value: safeStats.total_visits, label: "إجمالي الزيارات" },
    { icon: TrendingUp, value: safeStats.today_visits, label: "زيارات اليوم" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">SAHL ADMIN</span>
            <h1 className="mt-2 text-3xl font-bold text-[#17394b]">لوحة التحكم</h1>
            <p className="mt-1 text-sm text-[#6b8089]">
              إدارة العقارات والمستخدمين وإحصائيات منصة سهل
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/profile"
              className="rounded-[10px] border border-[#dce8e5] bg-white px-4 py-2 text-sm font-semibold text-[#17394b] hover:bg-[#e9f7f4]"
            >
              الملف الشخصي
            </Link>
            <Link
              to="/"
              className="rounded-[10px] bg-[#12384c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d2b3c]"
            >
              الرئيسية
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {kpis.map(({ icon: Icon, value, label }) => (
            <div key={label} className={card}>
              <div className="grid h-11 w-11 place-items-center rounded-[13px] bg-[#e6f6f2] text-[#078e84]">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-3xl font-bold text-[#17394b]">{value}</p>
              <p className="mt-1 text-xs font-medium text-[#6b8089]">{label}</p>
            </div>
          ))}
        </div>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-[#17394b]">العقارات المنشورة</h2>
          <div className="mt-4 space-y-3">
            {safeStats.properties.length === 0 && (
              <div className="rounded-[18px] border border-dashed border-[#dce8e5] bg-white py-12 text-center">
                <p className="text-sm text-[#6b8089]">لا توجد عقارات بعد</p>
              </div>
            )}
            {safeStats.properties.map((prop) => (
              <div
                key={prop.id}
                className="flex flex-wrap items-center gap-4 rounded-[16px] border border-[#e4eeeb] bg-white p-4 shadow-[var(--shadow-sahl-card)]"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to="/properties/$id"
                    params={{ id: prop.id }}
                    className="font-bold text-[#17394b] hover:text-[#07998e]"
                  >
                    {prop.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-[#6b8089]">
                    {TYPE_LABEL[prop.type] ?? prop.type} ·{" "}
                    {prop.listing_type === "rent" ? "إيجار" : "بيع"} ·{" "}
                    {Number(prop.price).toLocaleString("ar-EG")} ج.م
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#7d929b]">
                    <Eye className="h-3.5 w-3.5 text-[#07998e]" />
                    {prop.view_count ?? 0} مشاهدة
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {prop.is_premium && (
                    <span className="rounded-full bg-[#0d9d91] px-2.5 py-0.5 text-xs font-bold text-white">
                      مميز
                    </span>
                  )}
                  {prop.is_featured && (
                    <span className="rounded-full bg-[#12384c] px-2.5 py-0.5 text-xs font-bold text-white">
                      مفعل
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await togglePremium({ data: { propertyId: prop.id } });
                      toast.success(prop.is_premium ? "إلغاء التميّز" : "تم التميّز");
                      reloadStats();
                    }}
                    className={`rounded-[9px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      prop.is_premium
                        ? "border-[#0d9d91] bg-[#e9f7f4] text-[#078d83]"
                        : "border-[#dce8e5] bg-white text-[#536a75] hover:bg-[#e9f7f4]"
                    }`}
                  >
                    {prop.is_premium ? "إلغاء التميّز" : "تميّز"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await toggleFeatured({ data: { propertyId: prop.id } });
                      toast.success(prop.is_featured ? "إلغاء التفعيل" : "تم التفعيل");
                      reloadStats();
                    }}
                    className={`rounded-[9px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      prop.is_featured
                        ? "border-[#12384c] bg-[#12384c]/10 text-[#12384c]"
                        : "border-[#dce8e5] bg-white text-[#536a75] hover:bg-[#e9f7f4]"
                    }`}
                  >
                    {prop.is_featured ? "إلغاء التفعيل" : "تفعيل"}
                  </button>
                  {editingPrice === prop.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        className={`${input} w-28`}
                        type="number"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="السعر"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await updatePropertyPrice({
                            data: { propertyId: prop.id, price: Number(editPrice) },
                          });
                          toast.success("تم تحديث السعر");
                          setEditingPrice(null);
                          reloadStats();
                        }}
                        className="rounded-[9px] bg-[#07998e] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#087e77]"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPrice(null)}
                        className="rounded-[9px] border border-[#dce8e5] px-2.5 py-1.5 text-xs text-[#536a75]"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPrice(prop.id);
                        setEditPrice(String(prop.price));
                      }}
                      className="rounded-[9px] border border-[#dce8e5] bg-white px-3 py-1.5 text-xs font-semibold text-[#536a75] hover:bg-[#e9f7f4] hover:text-[#078d83]"
                    >
                      تعديل السعر
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-[#17394b]">المستخدمون</h2>
          <div className="mt-4 space-y-2.5">
            {safeStats.users.length === 0 && (
              <div className="rounded-[18px] border border-dashed border-[#dce8e5] bg-white py-12 text-center">
                <p className="text-sm text-[#6b8089]">لا يوجد مستخدمون</p>
              </div>
            )}
            {safeStats.users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-4 rounded-[16px] border border-[#e4eeeb] bg-white p-4 shadow-[var(--shadow-sahl-card)]"
              >
                {u.avatar ? (
                  <img src={u.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e6f6f2] font-bold text-[#078e84]">
                    {u.full_name?.[0] ?? "س"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#17394b]">{u.full_name || "مستخدم"}</p>
                  <p className="text-xs text-[#6b8089]">{u.email}</p>
                </div>
                {u.is_admin && (
                  <span className="rounded-full bg-[#e9f7f4] px-3 py-1 text-xs font-bold text-[#078d83]">
                    مشرف
                  </span>
                )}
                <span className="text-xs text-[#7d929b]">{u.created_at?.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
