import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";
import { createProperty } from "@/lib/api/properties-fn";

export const Route = createFileRoute("/add-property")({
  head: () => ({ meta: [{ title: "أضف عقار | SAHL سهل" }] }),
  component: AddPropertyPage,
});

function AddPropertyPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "apartment",
    listing_type: "sale" as "sale" | "rent",
    price: "",
    location: "",
    city: "",
    area: "",
    bedrooms: "",
    bathrooms: "",
    contact_phone: "",
    rent_price_monthly: "",
    rent_price_yearly: "",
  });

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7faf9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#07998e]" />
      </div>
    );
  }

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []).slice(0, 8);
    setFiles(list);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      toast.error("ارفع صورة واحدة على الأقل");
      return;
    }
    setBusy(true);

    try {
      const salePrice = form.listing_type === "sale" ? Number(form.price) : 0;
      const rentMonthly = form.listing_type === "rent" ? Number(form.rent_price_monthly) : 0;
      const rentYearly =
        form.listing_type === "rent"
          ? form.rent_price_yearly
            ? Number(form.rent_price_yearly)
            : rentMonthly * 12
          : 0;

      const images = await Promise.all(
        files.map(
          (file, i) =>
            new Promise<{ fileName: string; mimeType: string; fileBase64: string; order: number }>(
              (resolve) => {
                const reader = new FileReader();
                reader.onload = () => {
                  const result = reader.result as string;
                  resolve({
                    fileName: file.name,
                    mimeType: file.type,
                    fileBase64: result.split(",")[1],
                    order: i,
                  });
                };
                reader.readAsDataURL(file);
              },
            ),
        ),
      );

      const createRes = await createProperty({
        data: {
          owner_id: user.id,
          title: form.title,
          description: form.description,
          type: form.type,
          listing_type: form.listing_type,
          price: salePrice || rentYearly,
          rent_price_monthly: form.listing_type === "rent" ? rentMonthly : null,
          rent_price_yearly: form.listing_type === "rent" ? rentYearly : null,
          location: form.location,
          city: form.city,
          area: form.area ? Number(form.area) : null,
          bedrooms: form.bedrooms ? Number(form.bedrooms) : 0,
          bathrooms: form.bathrooms ? Number(form.bathrooms) : 0,
          contact_phone: form.contact_phone,
          images,
        },
      });
      const prop = createRes?.data;
      const pErr = createRes?.error as { message?: string } | null;

      if (pErr) throw new Error(pErr.message ?? "فشل النشر");
      if (!prop) throw new Error("تعذر حفظ الإعلان");

      toast.success("تم نشر العقار بنجاح!");
      navigate({ to: "/properties/$id", params: { id: prop.id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "فشل النشر، حاول مرة أخرى");
    } finally {
      setBusy(false);
    }
  };

  const input =
    "w-full rounded-[12px] border border-[#dce8e5] bg-white px-4 py-3 text-sm text-[#173246] placeholder:text-[#7d929b] focus:border-[#07998e] focus:outline-none";

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf9]" dir="rtl">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        <span className="text-xs font-bold tracking-[0.14em] text-[#07998e]">ADD TO SAHL</span>
        <h1 className="mt-2 text-3xl font-bold text-[#17394b]">أضف عقاراً جديداً</h1>
        <p className="mt-2 text-sm text-[#6b8089]">
          املأ تفاصيل سكنك أو عقارك وارفع الصور ليظهر مباشرة على منصة سهل
        </p>

        <form
          onSubmit={submit}
          className="mt-8 space-y-5 rounded-[20px] border border-[#e4eeeb] bg-white p-6 shadow-[var(--shadow-sahl-card)] sm:p-8"
        >
          <div>
            <label className="mb-2 block text-sm font-bold text-[#17394b]">عنوان الإعلان *</label>
            <input
              required
              className={input}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="مثال: شقة 3 غرف بإطلالة رائعة"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-[#17394b]">الوصف</label>
            <textarea
              rows={4}
              className={input}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="وصف تفصيلي للعقار والمميزات القريبة..."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">النوع *</label>
              <select
                className={input}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="apartment">شقة</option>
                <option value="villa">فيلا</option>
                <option value="shop">محل</option>
                <option value="office">مكتب</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">نوع الإعلان *</label>
              <div className="flex rounded-[12px] border border-[#dce8e5] bg-[#f7faf9] p-1">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      listing_type: "sale",
                      rent_price_monthly: "",
                      rent_price_yearly: "",
                    })
                  }
                  className={`flex-1 rounded-[9px] px-4 py-2.5 text-sm font-bold transition-all ${
                    form.listing_type === "sale"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-[#536a75] hover:text-[#17394b]"
                  }`}
                >
                  للبيع
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, listing_type: "rent", price: "" })}
                  className={`flex-1 rounded-[9px] px-4 py-2.5 text-sm font-bold transition-all ${
                    form.listing_type === "rent"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-[#536a75] hover:text-[#17394b]"
                  }`}
                >
                  للإيجار
                </button>
              </div>
            </div>

            {form.listing_type === "sale" ? (
              <div>
                <label className="mb-2 block text-sm font-bold text-[#17394b]">
                  سعر البيع الإجمالي (ج.م) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  className={input}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="مثال: 2500000"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-2 block text-sm font-bold text-[#17394b]">
                    سعر الإيجار الشهري (ج.م) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    className={input}
                    value={form.rent_price_monthly}
                    onChange={(e) => {
                      const monthly = e.target.value;
                      setForm({
                        ...form,
                        rent_price_monthly: monthly,
                        rent_price_yearly: monthly ? String(Number(monthly) * 12) : "",
                      });
                    }}
                    placeholder="مثال: 15000"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-[#17394b]">
                    الإيجار السنوي (ج.م)
                  </label>
                  <input
                    type="number"
                    min="1"
                    className={input}
                    value={form.rent_price_yearly}
                    onChange={(e) => setForm({ ...form, rent_price_yearly: e.target.value })}
                    placeholder="يُحسب تلقائياً (شهري × 12)"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">المنطقة *</label>
              <input
                required
                className={input}
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="التجمع الخامس، القاهرة"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">المدينة</label>
              <input
                className={input}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="القاهرة"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">المساحة (م²)</label>
              <input
                type="number"
                min="0"
                className={input}
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">رقم التواصل</label>
              <input
                type="tel"
                className={input}
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">عدد الغرف</label>
              <input
                type="number"
                min="0"
                className={input}
                value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#17394b]">عدد الحمامات</label>
              <input
                type="number"
                min="0"
                className={input}
                value={form.bathrooms}
                onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-[#17394b]">
              الصور * (حتى 8 صور)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-[#dce8e5] bg-[#f7faf9] py-8 transition-colors hover:border-[#07998e] hover:bg-[#e9f7f4]/50">
              <Upload className="h-8 w-8 text-[#07998e]" />
              <span className="mt-2 text-sm font-medium text-[#6b8089]">اضغط لاختيار الصور</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFiles}
                className="hidden"
              />
            </label>
            {files.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-2">
                {files.map((f, i) => (
                  <div
                    key={`${f.name}-${i}`}
                    className="relative aspect-square overflow-hidden rounded-[12px] border border-[#e4eeeb] bg-[#edf4f2]"
                  >
                    <img src={previews[i]} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFiles(files.filter((_, j) => j !== i))}
                      className="absolute right-1 top-1 rounded-full bg-[#b42318] p-1 text-white"
                      aria-label="حذف الصورة"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              disabled={busy}
              type="submit"
              className="flex flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#07998e] py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#087e77] disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? "جاري النشر..." : "نشر العقار"}
            </button>
            <Link
              to="/"
              className="rounded-[12px] border border-[#dce8e5] bg-white px-6 py-3.5 text-sm font-semibold text-[#17394b] transition-colors hover:bg-[#e9f7f4]"
            >
              إلغاء
            </Link>
          </div>
        </form>
      </main>

      <SiteFooter />
    </div>
  );
}
