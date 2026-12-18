"use client";

import { LocationPicker } from "@/components/LocationPicker";

import { input } from "@/lib/ui";

import { useEffect, useState } from "react";
import { errorText, get, post, type Place } from "@/lib/api";


export default function SubmitPage() {
  const [categories, setCategories] = useState<Place[]>([]);
  const [governorates, setGovernorates] = useState<Place[]>([]);
  const [cities, setCities] = useState<Place[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([get<Place[]>("/categories"), get<Place[]>("/geography/governorates")])
      .then(([c, g]) => {
        setCategories(c);
        setGovernorates(g);
      })
      .catch((e) => setMessage(errorText(e)));
  }, []);

  function onGovernorate(id: string) {
    setCities([]);
    if (!id) return;
    get<Place[]>(`/geography/governorates/${id}/cities`)
      .then(setCities)
      .catch((e) => setMessage(errorText(e)));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const f = new FormData(el);
    const s = (k: string) => String(f.get(k));
    setBusy(true);
    setMessage(null);
    try {
      await post("/submissions", {
        nameAr: s("nameAr"),
        nameEn: s("nameEn"),
        categoryId: s("categoryId"),
        managerName: s("managerName"),
        managerEmail: s("managerEmail"),
        managerPhone: s("managerPhone"),
        branch: {
          nameAr: s("branchNameAr"),
          nameEn: s("branchNameEn"),
          address: s("address"),
          governorateId: s("governorateId"),
          cityId: s("cityId"),
          latitude: Number(s("latitude")),
          longitude: Number(s("longitude")),
        },
      });
      el.reset();
      setCities([]);
      setMessage("طلبك اتبعت وهيظهر بعد موافقة الإدارة");
    } catch (err) {
      setMessage(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-card p-6">
      <h1 className="mb-6 text-2xl font-bold">أضف نشاطك</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input name="nameAr" required minLength={2} placeholder="اسم النشاط بالعربي" className={input} />
        <input name="nameEn" required minLength={2} placeholder="Business name in English" dir="ltr" className={input} />
        <select name="categoryId" required className={input}>
          <option value="">اختار الفئة</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
        </select>
        <h2 className="pt-3 font-medium">الفرع الرئيسي</h2>
        <input name="branchNameAr" required minLength={2} placeholder="اسم الفرع بالعربي" className={input} />
        <input name="branchNameEn" required minLength={2} placeholder="Branch name in English" dir="ltr" className={input} />
        <input name="address" required minLength={3} placeholder="العنوان" className={input} />
        <select name="governorateId" required onChange={(e) => onGovernorate(e.target.value)} className={input}>
          <option value="">اختار المحافظة</option>
          {governorates.map((g) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
        </select>
        <select name="cityId" required className={input}>
          <option value="">اختار المدينة</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
        </select>
        <LocationPicker />
        <h2 className="pt-3 font-medium">بيانات المسؤول</h2>
        <input name="managerName" required minLength={2} placeholder="الاسم" className={input} />
        <input name="managerEmail" type="email" required placeholder="البريد الإلكتروني" dir="ltr" className={input} />
        <input name="managerPhone" type="tel" required minLength={6} placeholder="رقم الموبايل" dir="ltr" className={input} />
        {message && <p role="status" className="text-sm">{message}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-primary py-2 font-medium text-primary-foreground disabled:opacity-60">
          {busy ? "..." : "إرسال الطلب"}
        </button>
      </form>
    </div>
  );
}
