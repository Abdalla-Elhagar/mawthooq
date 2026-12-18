"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, Building2, Search } from "lucide-react";
import { api, type Business, type Category } from "@/lib/api";
import { CategoryIcon, VerificationBadge } from "@/components/ui";
import { input } from "@/lib/ui";
import { cn } from "@/lib/utils";

const VERIFICATION: Array<{ value: string; label: string }> = [
  { value: "all", label: "كل الحالات" },
  { value: "verified", label: "موثّق" },
  { value: "pending", label: "قيد الانتظار" },
];

export function ExploreClient() {
  const params = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [categoryId, setCategoryId] = useState("");
  const [verification, setVerification] = useState("all");

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.categories(), api.businesses()])
      .then(([c, b]) => {
        if (cancelled) return;
        setCategories(c);
        setBusinesses(b);
        setState("ready");
      })
      .catch(() => !cancelled && setState("error"));
    return () => {
      cancelled = true;
    };
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return businesses.filter(
      (b) =>
        (!categoryId || b.categoryId === categoryId) &&
        (verification === "all" || b.verificationStatus === verification) &&
        (!q || b.nameAr.toLowerCase().includes(q) || b.nameEn.toLowerCase().includes(q)),
    );
  }, [businesses, categoryId, verification, query]);

  return (
    <div className="grid gap-8 lg:grid-cols-4">
      <aside className="h-fit space-y-6 rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-20 lg:col-span-1">
        <h2 className="text-xl font-bold">فلترة الأنشطة</h2>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="اسم النشاط..."
            className={input + " ps-9"}
          />
        </div>
        <div>
          <h3 className="mb-2 text-xs font-semibold text-muted">الفئة</h3>
          <div className="max-h-64 space-y-1 overflow-y-auto pe-1">
            {[{ id: "", nameAr: "الكل" }, ...categories].map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  "block w-full rounded-xl px-3 py-2 text-start text-sm font-medium transition",
                  categoryId === c.id ? "bg-primary/10 font-bold text-primary" : "text-muted hover:bg-surface",
                )}
              >
                {c.nameAr}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-2 text-xs font-semibold text-muted">حالة التحقق</h3>
          <div className="flex flex-wrap gap-2">
            {VERIFICATION.map((v) => (
              <button
                key={v.value}
                onClick={() => setVerification(v.value)}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                  verification === v.value ? "bg-primary text-primary-foreground" : "bg-surface text-muted hover:text-primary",
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section className="lg:col-span-3">
        <h2 className="mb-6 text-xl font-extrabold">الأنشطة ({results.length})</h2>
        {state === "loading" && <p className="text-muted">جاري التحميل...</p>}
        {state === "error" && (
          <p className="text-destructive">تعذّر الاتصال بالسيرفر. تأكد إن الـ API شغّال وإن NEXT_PUBLIC_API_URL صحيح.</p>
        )}
        {state === "ready" && results.length === 0 && <p className="text-muted">مفيش نتائج مطابقة.</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((b) => (
            <Link
              key={b.id}
              href={`/businesses/${b.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    {b.category ? <CategoryIcon slug={b.category.slug} /> : <Building2 className="h-5 w-5" aria-hidden />}
                  </div>
                  <VerificationBadge status={b.verificationStatus} />
                </div>
                <h3 className="font-bold group-hover:text-primary">{b.nameAr}</h3>
                <p className="text-xs text-muted">{b.nameEn}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  {b.verificationStatus === "verified" && <BadgeCheck className="h-3.5 w-3.5" aria-hidden />}
                  {b.category?.nameAr ?? "نشاط"}
                </span>
                <span className="text-muted">{b.branchesCount} فرع</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
