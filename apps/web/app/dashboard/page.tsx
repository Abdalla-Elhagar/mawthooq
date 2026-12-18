"use client";

import { useState } from "react";
import { authedSend, errorText, get, type Review } from "@/lib/api";
import { useAction, useLoad } from "@/lib/hooks";
import { btn, card, input, verificationLabel } from "@/lib/ui";

type Decision = { id: string; decision: string; decidedAt: string; reasonAr: string | null };
type Managed = {
  permissionLevel: "owner" | "manager" | "viewer";
  business: {
    id: string;
    nameAr: string;
    status: string;
    branches: Array<{
      id: string;
      nameAr: string;
      nameEn: string;
      address: string;
      description: string | null;
      phone: string | null;
      whatsapp: string | null;
      openingHours: string | null;
      status: string;
      verificationStatus: string;
      inspections: Array<{ verificationDecision: Decision | null }>;
    }>;
  };
};
type BranchRow = Managed["business"]["branches"][number];

function BranchCard({ branch, canEdit, reload }: { branch: BranchRow; canEdit: boolean; reload: () => void }) {
  const action = useAction(reload);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function loadReviews() {
    get<Review[]>(`/reviews/branch/${branch.id}`)
      .then(setReviews)
      .catch((e) => setMessage(errorText(e)));
  }

  async function reply(e: React.FormEvent<HTMLFormElement>, reviewId: string) {
    e.preventDefault();
    const contentAr = String(new FormData(e.currentTarget).get("reply"));
    setMessage(null);
    try {
      await authedSend("POST", `/reviews/${reviewId}/reply`, { contentAr });
      loadReviews();
    } catch (err) {
      setMessage(errorText(err));
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <p className="font-medium">{branch.nameAr} · {verificationLabel[branch.verificationStatus]}</p>
      <p className="text-sm text-muted">{branch.address}</p>
      {canEdit && branch.status === "active" && (
        <details>
          <summary className="cursor-pointer text-sm text-primary">تعديل بيانات الفرع</summary>
          <form
            className="mt-2 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const optional = (k: string) => String(f.get(k) ?? "").trim() || null;
              void action.run("PATCH", `/branches/${branch.id}`, {
                nameAr: f.get("nameAr"),
                nameEn: f.get("nameEn"),
                description: optional("description"),
                phone: optional("phone"),
                whatsapp: optional("whatsapp"),
                openingHours: optional("openingHours"),
              });
            }}
          >
            <input name="nameAr" required defaultValue={branch.nameAr} className={input} />
            <input name="nameEn" required defaultValue={branch.nameEn} dir="ltr" className={input} />
            <textarea name="description" maxLength={3000} rows={3} defaultValue={branch.description ?? ""} placeholder="وصف الفرع" className={input} />
            <input name="phone" type="tel" defaultValue={branch.phone ?? ""} placeholder="التليفون" dir="ltr" className={input} />
            <input name="whatsapp" type="tel" defaultValue={branch.whatsapp ?? ""} placeholder="واتساب بكود الدولة: 2010..." dir="ltr" className={input} />
            <textarea name="openingHours" maxLength={1000} rows={3} defaultValue={branch.openingHours ?? ""} placeholder={"مواعيد العمل، مثلاً:\nالسبت - الخميس: 9ص - 10م\nالجمعة: مقفول"} className={input} />
            <button className={btn}>حفظ</button>
          </form>
        </details>
      )}
      {canEdit && branch.status === "active" && (
        <details>
          <summary className="cursor-pointer text-sm text-primary">طلب إعادة فحص</summary>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void action.run("POST", `/branches/${branch.id}/inspection-request`, { reason: String(new FormData(e.currentTarget).get("reason")) });
            }}
          >
            <input name="reason" required minLength={5} placeholder="السبب" className={input} />
            <button className={btn}>إرسال</button>
          </form>
        </details>
      )}
      {branch.inspections.map(({ verificationDecision: d }) =>
        d ? (
          <details key={d.id} className="text-sm">
            <summary className="cursor-pointer">
              قرار {new Date(d.decidedAt).toLocaleDateString("ar-EG")}: {verificationLabel[d.decision === "approved" ? "verified" : d.decision]}
            </summary>
            {d.reasonAr && <p className="mt-2 text-muted">{d.reasonAr}</p>}
            {canEdit && (
              <form
                className="mt-2 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const title = String(f.get("title"));
                  void action.run("POST", "/verification/appeals", { decisionId: d.id, titleAr: title, titleEn: title, groundsAr: String(f.get("grounds")) });
                }}
              >
                <input name="title" required placeholder="عنوان الاعتراض" className={input} />
                <textarea name="grounds" required placeholder="أسباب الاعتراض" className={input} />
                <button className={btn}>تقديم اعتراض</button>
              </form>
            )}
          </details>
        ) : null,
      )}
      <button className="text-sm text-primary" onClick={loadReviews}>عرض التقييمات</button>
      {reviews?.length === 0 && <p className="text-sm text-muted">مفيش تقييمات.</p>}
      {reviews?.map((r) => (
        <div key={r.id} className="rounded-lg bg-background p-3 text-sm">
          <p>{r.titleAr} · {r.rating}/5</p>
          {r.contentAr && <p className="mt-1">{r.contentAr}</p>}
          {r.replies.map((x) => <p key={x.id} className="mt-2 text-muted">ردك: {x.contentAr}</p>)}
          {canEdit && r.replies.length === 0 && (
            <form onSubmit={(e) => reply(e, r.id)} className="mt-2 flex gap-2">
              <input name="reply" required maxLength={5000} placeholder="اكتب رد" className={input} />
              <button className={btn}>رد</button>
            </form>
          )}
        </div>
      ))}
      {(message ?? action.message) && <p role="status" className="text-sm">{message ?? action.message}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const { data, error, reload } = useLoad<Managed[]>("/me/businesses");
  const action = useAction();
  if (error) return <p className="text-destructive">{error}</p>;
  if (!data) return <p className="text-muted">جاري التحميل...</p>;
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">أنشطتي</h1>
      {data.length === 0 && <p className="text-muted">مفيش أنشطة مربوطة بحسابك. تقدر تطلب إثبات ملكية من صفحة النشاط.</p>}
      {action.message && <p role="status" className="text-sm">{action.message}</p>}
      {data.map(({ permissionLevel, business }) => {
        const canEdit = permissionLevel !== "viewer";
        return (
          <section key={business.id} className={card}>
            <h2 className="text-xl font-bold">{business.nameAr}</h2>
            {business.branches.map((b) => <BranchCard key={b.id} branch={b} canEdit={canEdit} reload={reload} />)}
            {canEdit && (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void action.run("POST", "/branches/requests", { businessId: business.id, reason: String(new FormData(e.currentTarget).get("reason")) });
                }}
              >
                <input name="reason" required minLength={5} placeholder="طلب فرع جديد: العنوان والتفاصيل" className={input} />
                <button className={btn}>إرسال</button>
              </form>
            )}
          </section>
        );
      })}
    </div>
  );
}
