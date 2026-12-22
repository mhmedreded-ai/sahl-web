import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Building2,
  CarFront,
  CheckCircle2,
  Eye,
  Loader2,
  MessageSquareWarning,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { USERS_KEY, useAuth } from "@/hooks/useAuth";
import type { PropertyAiEvaluation, RidePriceAudit, VerificationAiTriage } from "@/lib/aiService";
import {
  deleteComplaint,
  deleteRide,
  deleteVerification,
  getAdminAiInsights,
  resetDemoData,
  updateComplaint,
  updateRide,
  updateVerificationStatus,
} from "@/lib/api/platform-fn";
import {
  getAdminStats,
  toggleFeatured,
  togglePremium,
  updatePropertyPrice,
} from "@/lib/api/properties-fn";
import type { ComplaintRecord, RideRecord, VerificationRecord } from "@/lib/db";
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

interface AdminAiInsightsState {
  engine: "mock" | "gemini";
  modeLabel: string;
  propertyEvaluations: PropertyAiEvaluation[];
  rideAudits: RidePriceAudit[];
  verificationTriages: VerificationAiTriage[];
  rides: RideRecord[];
  verifications: VerificationRecord[];
  complaints: ComplaintRecord[];
}

const COMPLAINT_CAT_LABEL: Record<ComplaintRecord["category"], string> = {
  housing: "سكن وعقارات",
  ride: "مواصلات",
  offer: "عروض",
  study_spot: "أماكن مذاكرة",
  account: "حساب",
  general: "عام",
};

const ROLE_LABEL: Record<VerificationRecord["role_requested"], string> = {
  driver: "سائق",
  owner: "مالك عقار",
  business: "نشاط تجاري",
};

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
  const [ai, setAi] = useState<AdminAiInsightsState | null>(null);
  const [busy, setBusy] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [editingPrice, setEditingPrice] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  const reloadAll = useCallback(async () => {
    const [res, aiRes] = await Promise.all([getAdminStats(), getAdminAiInsights()]);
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
    if (aiRes?.data) {
      setAi(aiRes.data);
    }
  }, []);

  useEffect(() => {
    if (user && isAdmin) {
      setBusy(true);
      reloadAll().finally(() => setBusy(false));
    } else if (user && !isAdmin) {
      setBusy(false);
    }
  }, [user, isAdmin, reloadAll]);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemoData();
      await reloadAll();
      toast.success("تمت إعادة ضبط البيانات التجريبية بنجاح");
    } catch {
      toast.error("فشل إعادة ضبط البيانات");
    } finally {
      setResetting(false);
    }
  };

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

  const propEvalMap = new Map((ai?.propertyEvaluations ?? []).map((e) => [e.propertyId, e]));
  const rideAuditMap = new Map((ai?.rideAudits ?? []).map((a) => [a.rideId, a]));
  const verTriageMap = new Map((ai?.verificationTriages ?? []).map((t) => [t.verificationId, t]));
  const anomalyRides = (ai?.rides ?? []).filter((r) => rideAuditMap.get(r.id)?.isAnomaly);
  const openComplaintsCount = (ai?.complaints ?? []).filter((c) => c.status === "open").length;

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
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">SAHL ADMIN</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#12384c] px-2.5 py-0.5 text-[11px] font-semibold text-[#56c9b8] dark:border dark:border-[#2f5a71] dark:bg-[#091f2c]">
                <Bot className="h-3 w-3" />
                AI Engine: {ai?.modeLabel ?? "Mock Mode (Local)"}
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-bold text-[#17394b]">لوحة التحكم</h1>
            <p className="mt-1 text-sm text-[#6b8089]">
              إدارة العقارات، تحليلات الذكاء الاصطناعي، تنبيهات الرحلات، فرز التوثيق، والشكاوى
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resetting}
              data-testid="reset-demo-btn"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#07998e]/40 bg-[#e9f7f4] px-4 py-2 text-sm font-bold text-[#078d83] transition-colors hover:bg-[#d7efea] disabled:opacity-50"
            >
              {resetting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              إعادة ضبط البيانات التجريبية
            </button>
            <Link
              to="/profile"
              className="rounded-[10px] border border-[#dce8e5] bg-white px-4 py-2 text-sm font-semibold text-[#17394b] hover:bg-[#e9f7f4]"
            >
              الملف الشخصي
            </Link>
            <Link
              to="/"
              className="rounded-[10px] bg-[#12384c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d2b3c] dark:bg-[#0d9d91] dark:hover:bg-[#07998e]"
            >
              الرئيسية
            </Link>
          </div>
        </div>

        {/* Phase 1 KPIs */}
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

        {/* Properties + AI Evaluation */}
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xl font-bold text-[#17394b]">
              <Sparkles className="h-5 w-5 text-[#07998e]" />
              العقارات المنشورة (مع تقييم AI التلقائي)
            </h2>
            <span className="text-xs text-[#6b8089]">
              يقارن الأسعار بمتوسط نفس المنطقة من البيانات المحلية
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {safeStats.properties.length === 0 && (
              <div className="rounded-[18px] border border-dashed border-[#dce8e5] bg-white py-12 text-center">
                <p className="text-sm text-[#6b8089]">لا توجد عقارات بعد</p>
              </div>
            )}
            {safeStats.properties.map((prop) => {
              const evaluation = propEvalMap.get(prop.id);
              return (
                <div
                  key={prop.id}
                  className="rounded-[16px] border border-[#e4eeeb] bg-white p-4 shadow-[var(--shadow-sahl-card)]"
                >
                  <div className="flex flex-wrap items-center gap-4">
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
                        <span className="rounded-full bg-[#12384c] px-2.5 py-0.5 text-xs font-bold text-white dark:border dark:border-[#2f5a71] dark:bg-[#091f2c]">
                          مفعل
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await togglePremium({ data: { propertyId: prop.id } });
                          toast.success(prop.is_premium ? "إلغاء التميّز" : "تم التميّز");
                          reloadAll();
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
                          reloadAll();
                        }}
                        className={`rounded-[9px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          prop.is_featured
                            ? "border-[#12384c] bg-[#12384c]/10 text-[#12384c] dark:border-[#56c9b8] dark:bg-[#56c9b8]/15 dark:text-[#56c9b8]"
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
                              reloadAll();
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

                  {evaluation && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#d7efea] bg-[#f7faf9] px-3.5 py-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          data-testid="ai-property-score"
                          className="rounded-full bg-[#12384c] px-2.5 py-0.5 font-bold text-[#56c9b8] dark:border dark:border-[#2f5a71] dark:bg-[#091f2c]"
                        >
                          تقييم AI: {evaluation.score}/100 ({evaluation.grade})
                        </span>
                        <span className="rounded-full bg-[#e9f7f4] px-2.5 py-0.5 font-semibold text-[#078d83]">
                          {evaluation.comparisonLabel}
                        </span>
                      </div>
                      <p className="text-[#536a75]">{evaluation.summaryNote}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Ride Price Cap Alerts */}
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xl font-bold text-[#17394b]">
              <CarFront className="h-5 w-5 text-[#07998e]" />
              مراقبة أسعار الرحلات — AI Price Cap
            </h2>
            {anomalyRides.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fff1f0] px-3 py-1 text-xs font-bold text-[#b42318]">
                <AlertTriangle className="h-3.5 w-3.5" />
                {anomalyRides.length} تنبيه سعر غير منطقي
              </span>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {(ai?.rides ?? []).map((ride) => {
              const audit = rideAuditMap.get(ride.id);
              const isAnomaly = Boolean(audit?.isAnomaly);
              return (
                <div
                  key={ride.id}
                  data-testid={isAnomaly ? "ai-ride-anomaly" : "ai-ride-ok"}
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-[16px] border p-4 shadow-[var(--shadow-sahl-card)] ${
                    isAnomaly ? "border-[#fecdca] bg-[#fff1f0]/60" : "border-[#e4eeeb] bg-white"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/services/$kind/$id"
                        params={{ kind: "ride", id: ride.id }}
                        className="font-bold text-[#17394b] hover:text-[#07998e]"
                      >
                        {ride.title}
                      </Link>
                      {isAnomaly ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#b42318] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <AlertTriangle className="h-3 w-3" />
                          تجاوز السقف
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#e9f7f4] px-2.5 py-0.5 text-[11px] font-bold text-[#078d83]">
                          سعر منطقي
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#6b8089]">
                      المسافة: {ride.distance_km} كم · السعر الحالي: <b>{ride.price} ج.م</b> · الحد
                      الأقصى: <b>{audit?.maxAllowedPrice} ج.م</b>
                    </p>
                    {audit && (
                      <p
                        className={`mt-1 text-xs font-medium ${
                          isAnomaly ? "text-[#b42318]" : "text-[#078d83]"
                        }`}
                      >
                        {audit.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isAnomaly && audit && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateRide({
                            data: {
                              id: ride.id,
                              price: audit.maxAllowedPrice,
                              status: "active",
                            },
                          });
                          toast.success(`تم ضبط السعر للحد الأقصى (${audit.maxAllowedPrice} ج.م)`);
                          reloadAll();
                        }}
                        className="rounded-[9px] bg-[#07998e] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#087e77]"
                      >
                        ضبط للحد الأقصى
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="حذف الرحلة"
                      onClick={async () => {
                        await deleteRide({ data: ride.id });
                        toast.success("تم حذف الرحلة");
                        reloadAll();
                      }}
                      className="rounded-[9px] border border-[#fecdca] bg-white p-2 text-[#b42318] hover:bg-[#fff1f0]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Verification AI Triage */}
        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-xl font-bold text-[#17394b]">
            <ShieldCheck className="h-5 w-5 text-[#07998e]" />
            طلبات التوثيق — فرز AI تلقائي
          </h2>
          <div className="mt-4 space-y-3">
            {(ai?.verifications ?? []).map((v) => {
              const triage = verTriageMap.get(v.id);
              const isClean = triage?.decision === "سليم";
              return (
                <div
                  key={v.id}
                  data-testid="ai-verification-row"
                  className="rounded-[16px] border border-[#e4eeeb] bg-white p-4 shadow-[var(--shadow-sahl-card)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="text-[#17394b]">{v.applicant_name}</b>
                        <span className="rounded-full bg-[#e6f6f2] px-2.5 py-0.5 text-xs font-bold text-[#078e84]">
                          {ROLE_LABEL[v.role_requested]}
                        </span>
                        {triage && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isClean
                                ? "bg-[#e9f7f4] text-[#078d83]"
                                : "bg-[#fff1f0] text-[#b42318]"
                            }`}
                          >
                            {triage.decision} ({triage.confidence}%)
                          </span>
                        )}
                        <span className="rounded-full bg-[#edf4f2] px-2.5 py-0.5 text-[11px] font-semibold text-[#536a75]">
                          {v.status === "approved"
                            ? "معتمد"
                            : v.status === "rejected"
                              ? "مرفوض"
                              : "قيد الانتظار"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6b8089]">
                        {v.applicant_email} · {v.applicant_phone} · الرقم القومي: {v.national_id}
                      </p>
                      {triage && (
                        <ul className="mt-2 space-y-1 text-xs">
                          {triage.reasons.map((reason) => (
                            <li
                              key={reason}
                              className={`flex items-center gap-1.5 ${
                                isClean ? "text-[#078d83]" : "text-[#b42318]"
                              }`}
                            >
                              {isClean ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              )}
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateVerificationStatus({
                            data: { id: v.id, status: "approved" },
                          });
                          toast.success("تم اعتماد الطلب");
                          reloadAll();
                        }}
                        className="rounded-[9px] bg-[#07998e] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#087e77]"
                      >
                        موافقة
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateVerificationStatus({
                            data: { id: v.id, status: "rejected" },
                          });
                          toast.success("تم رفض الطلب");
                          reloadAll();
                        }}
                        className="rounded-[9px] border border-[#dce8e5] px-3 py-1.5 text-xs font-semibold text-[#536a75] hover:bg-[#fff1f0] hover:text-[#b42318]"
                      >
                        رفض
                      </button>
                      <button
                        type="button"
                        aria-label="حذف الطلب"
                        onClick={async () => {
                          await deleteVerification({ data: v.id });
                          toast.success("تم حذف الطلب");
                          reloadAll();
                        }}
                        className="rounded-[9px] border border-[#fecdca] p-1.5 text-[#b42318] hover:bg-[#fff1f0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Complaints Management Table */}
        <section className="mt-10" data-testid="admin-complaints-table">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xl font-bold text-[#17394b]">
              <MessageSquareWarning className="h-5 w-5 text-[#07998e]" />
              الشكاوى والبلاغات
            </h2>
            <span className="rounded-full bg-[#e9f7f4] px-3 py-1 text-xs font-bold text-[#078d83]">
              {openComplaintsCount} مفتوحة / {ai?.complaints.length ?? 0} إجمالي
            </span>
          </div>

          <div className="mt-4 overflow-x-auto rounded-[18px] border border-[#e4eeeb] bg-white shadow-[var(--shadow-sahl-card)]">
            <table className="w-full min-w-[760px] text-start text-sm">
              <thead className="border-b border-[#e4eeeb] bg-[#f7faf9] text-xs font-bold text-[#536a75]">
                <tr>
                  <th className="px-4 py-3 text-start">الشكوى / الموضوع</th>
                  <th className="px-4 py-3 text-start">القسم</th>
                  <th className="px-4 py-3 text-start">المصدر</th>
                  <th className="px-4 py-3 text-start">المرسل</th>
                  <th className="px-4 py-3 text-start">الحالة</th>
                  <th className="px-4 py-3 text-start">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4eeeb]">
                {(ai?.complaints ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#6b8089]">
                      لا توجد شكاوى مسجلة حالياً
                    </td>
                  </tr>
                ) : (
                  (ai?.complaints ?? []).map((c) => (
                    <tr key={c.id} className="hover:bg-[#f7faf9]/60">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#17394b]">{c.subject}</p>
                        <p className="mt-0.5 text-xs text-[#6b8089]">{c.message}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[#536a75]">
                        {COMPLAINT_CAT_LABEL[c.category]}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            c.source === "ai_chat"
                              ? "bg-[#12384c] text-[#56c9b8] dark:border dark:border-[#2f5a71] dark:bg-[#091f2c]"
                              : "bg-[#e6f6f2] text-[#078e84]"
                          }`}
                        >
                          {c.source === "ai_chat" ? "من شات المساعد" : "نموذج الموقع"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6b8089]">
                        <p className="font-semibold text-[#17394b]">{c.reporter_name}</p>
                        <p>{c.reporter_email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label="حالة الشكوى"
                          value={c.status}
                          onChange={async (e) => {
                            await updateComplaint({
                              data: {
                                id: c.id,
                                status: e.target.value as ComplaintRecord["status"],
                              },
                            });
                            toast.success("تم تحديث حالة الشكوى");
                            reloadAll();
                          }}
                          className={input}
                        >
                          <option value="open">مفتوحة</option>
                          <option value="in_progress">قيد المعالجة</option>
                          <option value="resolved">تم الحل</option>
                          <option value="dismissed">مرفوضة</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          data-testid="delete-complaint-btn"
                          onClick={async () => {
                            await deleteComplaint({ data: c.id });
                            toast.success("تم حذف الشكوى");
                            reloadAll();
                          }}
                          className="inline-flex items-center gap-1 rounded-[9px] border border-[#fecdca] px-2.5 py-1.5 text-xs font-semibold text-[#b42318] hover:bg-[#fff1f0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Users List */}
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
