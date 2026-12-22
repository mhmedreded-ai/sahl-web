import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, Loader2, Lock, Save, User } from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "الملف الشخصي | SAHL سهل" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, loading: authLoading, updateProfile } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [avatar, setAvatar] = useState<string | undefined>(undefined);
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (user) {
      setFullName(user.user_metadata?.full_name ?? "");
      setPhone(user.user_metadata?.phone ?? "");
    }
  }, [user]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setAvatar(dataUrl);
      setAvatarPreview(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await updateProfile({
        full_name: fullName,
        phone,
        password: password || undefined,
        avatar: avatar ?? undefined,
      });
      if (error) throw error;
      toast.success("تم حفظ التغييرات");
      setPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#07998e]" />
      </div>
    );
  }

  const inputClass =
    "w-full rounded-[12px] border border-[#dce8e5] bg-white px-4 py-3 text-sm text-[#173246] focus:border-[#07998e] focus:outline-none";

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <div className="flex items-start gap-3">
          <Link
            to="/"
            className="mt-1 rounded-[12px] border border-[#dce8e5] bg-white p-2.5 text-[#536a75] transition-colors hover:bg-[#e9f7f4] hover:text-[#078d83]"
            aria-label="العودة للرئيسية"
          >
            <ArrowRight className="h-5 w-5" />
          </Link>
          <div>
            <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">MY SAHL</span>
            <h1 className="mt-1 text-3xl font-bold text-[#17394b]">الملف الشخصي</h1>
            <p className="mt-1 text-sm text-[#6b8089]">تعديل بياناتك الشخصية وصورة الحساب</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-8 space-y-6">
          <div className="flex flex-col items-center gap-4 rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]">
            <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-[#d7efea] bg-[#e6f6f2]">
              {avatarPreview || user?.avatar ? (
                <img
                  src={avatarPreview ?? user?.avatar}
                  alt="الصورة الشخصية"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-4xl font-bold text-[#078e84]">
                  {user?.user_metadata?.full_name?.[0] ?? "س"}
                </div>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFile}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#dce8e5] bg-[#f7faf9] px-4 py-2 text-sm font-semibold text-[#17394b] transition-colors hover:bg-[#e9f7f4] hover:text-[#078d83]"
            >
              <Camera className="h-4 w-4 text-[#07998e]" />
              تغيير الصورة
            </button>
          </div>

          <div className="rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-[#17394b]">
              <User className="h-5 w-5 text-[#07998e]" />
              المعلومات الأساسية
            </h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#536a75]">
                  البريد الإلكتروني
                </label>
                <input
                  value={user?.email ?? ""}
                  disabled
                  className="w-full rounded-[12px] border border-[#e4eeeb] bg-[#edf4f2] px-4 py-3 text-sm text-[#6b8089]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#536a75]">
                  الاسم بالكامل
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="الاسم بالكامل"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#536a75]">
                  رقم التليفون
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="رقم التليفون"
                  type="tel"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)]">
            <h2 className="mb-1.5 flex items-center gap-2 text-lg font-bold text-[#17394b]">
              <Lock className="h-5 w-5 text-[#07998e]" />
              تغيير كلمة المرور
            </h2>
            <p className="mb-4 text-sm text-[#6b8089]">اترك الحقل فارغاً إذا لم ترد التغيير</p>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة المرور الجديدة"
              type="password"
              minLength={4}
              className={inputClass}
            />
          </div>

          <button
            disabled={busy}
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#07998e] py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#087e77] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            حفظ التغييرات
          </button>
        </form>
      </main>

      <SiteFooter />
    </div>
  );
}
