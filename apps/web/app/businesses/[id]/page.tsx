"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Building2, Store } from "lucide-react";
import { errorText, get, type Branch, type Business } from "@/lib/api";
import { useAction } from "@/lib/hooks";
import { btn, card, input } from "@/lib/ui";
import { BranchCard, EmptyState, ErrorBox, Skeletons } from "@/components/ui";

export default function BusinessPage() {
  const { id } = useParams<{ id: string }>();
  const [business, setBusiness] = useState<Business | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const action = useAction();

  useEffect(() => {
    Promise.all([get<Business>(`/businesses/${id}`), get<Branch[]>(`/branches?businessId=${id}&limit=100`)])
      .then(([b, list]) => {
        setBusiness(b);
        setBranches(list);
      })
      .catch((e) => setError(errorText(e)));
  }, [id]);

  if (error) return <ErrorBox message={error} />;
  if (!business) return <Skeletons count={3} />;

  const verified = branches.filter((b) => b.verificationStatus === "verified").length;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-to-bl from-primary/15 to-transparent p-6">
        <span className="rounded-2xl bg-primary p-4 text-primary-foreground"><Building2 className="h-10 w-10" aria-hidden /></span>
        <div>
          <h1 className="text-3xl font-extrabold">{business.nameAr}</h1>
          <p className="text-muted">{business.nameEn}</p>
        </div>
      </header>
      <section className="grid gap-3 sm:grid-cols-2">
        <div className={card}><p className="text-sm text-muted">الفروع المعروضة</p><p className="text-3xl font-extrabold">{branches.length}</p></div>
        <div className={card}>
          <p className="text-sm text-muted">ملخص مجمع: الفروع الموثقة</p>
          <p className="text-3xl font-extrabold">{verified} من {branches.length}</p>
          <p className="text-xs text-muted">كل فرع بيتوثق لوحده. العلامة نفسها ما بتورثش اعتماد أي فرع.</p>
        </div>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-bold">الفروع</h2>
        {branches.length === 0 ? <EmptyState icon={Store} title="مفيش فروع معروضة لسه" /> : (
          <div className="grid gap-3 md:grid-cols-2">{branches.map((b) => <BranchCard key={b.id} branch={b} />)}</div>
        )}
      </section>
      <details className={card}>
        <summary className="cursor-pointer font-bold">ده نشاطك؟ اثبت ملكيتك</summary>
        <form
          className="mt-4 max-w-md space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            void action.run("POST", "/claims", { businessId: id, type: form.get("type"), proofUrls: [String(form.get("proof"))] });
          }}
        >
          <select name="type" className={input}>
            <option value="commercial_register">سجل تجاري</option>
            <option value="tax_card">بطاقة ضريبية</option>
            <option value="utility_bill">إيصال مرافق</option>
            <option value="domain">ملكية دومين</option>
          </select>
          <input name="proof" type="url" required placeholder="رابط المستند (https://)" dir="ltr" className={input} />
          <button className={btn}>إرسال للمراجعة</button>
          {action.message && <p role="status" className="text-sm">{action.message}</p>}
        </form>
      </details>
    </div>
  );
}
