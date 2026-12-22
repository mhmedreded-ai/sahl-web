import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Home, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { SahlBrand } from "@/components/SahlBrand";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "تسجيل الدخول | SAHL سهل" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, signUp, login } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!authLoading && user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#07998e]" />
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await signUp(email, password, fullName, phone);
        if (error) throw error;
        toast.success("تم إنشاء الحساب وتسجيل الدخول!");
        navigate({ to: "/" });
      } else {
        const { error } = await login(email, password);
        if (error) throw error;
        toast.success("أهلاً بعودتك إلى سهل!");
        navigate({ to: "/" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "w-full rounded-[12px] border border-[#dce7e4] bg-white px-4 py-3 text-sm text-[#173246] placeholder:text-[#7d929b] focus:border-[#07998e] focus:outline-none";

  return (
    <div
      className="grid min-h-screen place-items-center bg-[#f7faf9] px-4 py-12"
      style={{ background: "var(--gradient-sahl-hero)" }}
      dir="rtl"
    >
      <div className="w-full max-w-[460px] rounded-[20px] border border-[#e4eeeb] bg-white p-8 shadow-[var(--shadow-sahl-auth)] sm:p-9">
        <div className="mb-6 flex justify-center">
          <Link to="/">
            <SahlBrand />
          </Link>
        </div>

        <div className="text-center">
          <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">SAHL ACCOUNT</span>
          <h1 className="mt-2 text-2xl font-bold text-[#17394b]">
            {mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}
          </h1>
          <p className="mt-1.5 text-sm text-[#6b8089]">
            {mode === "login"
              ? "أدخل بياناتك للمتابعة على منصة سهل"
              : "انضم لآلاف الملاك والباحثين عن السكن والعقارات"}
          </p>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-3.5">
          {mode === "signup" && (
            <>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="الاسم بالكامل"
                className={inputClass}
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="رقم التليفون"
                type="tel"
                className={inputClass}
              />
            </>
          )}
          <input
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="البريد الإلكتروني"
            type="email"
            className={inputClass}
          />
          <input
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة المرور"
            type="password"
            minLength={4}
            className={inputClass}
          />
          <button
            disabled={busy}
            type="submit"
            className="w-full rounded-[12px] bg-[#07998e] py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#087e77] disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="mx-auto h-5 w-5 animate-spin" />
            ) : mode === "login" ? (
              "دخول"
            ) : (
              "إنشاء حساب"
            )}
          </button>
        </form>

        {mode === "login" && (
          <div className="mt-5 flex items-start gap-2.5 rounded-[12px] border border-[#d7efea] bg-[#e9f7f4] p-3 text-xs text-[#17394b]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#07998e]" />
            <div>
              <p className="font-bold text-[#078d83]">حساب المشرف التجريبي</p>
              <p className="mt-0.5 text-[#536a75]" dir="ltr">
                admin@test.com / admin123
              </p>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-[#6b8089]">
          {mode === "login" ? "ليس لديك حساب؟" : "لديك حساب بالفعل؟"}{" "}
          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="font-bold text-[#078e84] hover:underline"
          >
            {mode === "login" ? "أنشئ حساباً" : "سجل دخول"}
          </button>
        </p>

        <Link
          to="/"
          className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-[#7d929b] transition-colors hover:text-[#07998e]"
        >
          <Home className="h-3.5 w-3.5" />
          العودة للرئيسية
        </Link>
      </div>
    </div>
  );
}
