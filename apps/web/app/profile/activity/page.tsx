"use client";

import Link from "next/link";
import { useAction, useLoad } from "@/lib/hooks";
import { btn, card, danger, input } from "@/lib/ui";

type Profile = { nameAr: string | null; nameEn: string | null };
type MyReview = {
  id: string;
  rating: number;
  contentAr: string | null;
  branch: { id: string; nameAr: string };
  history: Array<{ id: string; oldRating: number; oldContentAr: string | null; changedAt: string }>;
};
type Complaint = { id: string; titleAr: string; status: string; resolution: string | null };
type Claim = { id: string; type: string; status: string; adminNotes: string | null };

const complaintLabel: Record<string, string> = { open: "مفتوحة", investigating: "قيد التحقيق", resolved: "اتحلت", closed: "مقفولة" };
const claimLabel: Record<string, string> = { pending: "قيد المراجعة", approved: "مقبول", rejected: "مرفوض" };

export default function ActivityPage() {
  const profile = useLoad<Profile>("/users/profile");
  const reviews = useLoad<MyReview[]>("/me/reviews");
  const complaints = useLoad<Complaint[]>("/complaints/mine");
  const claims = useLoad<Claim[]>("/claims/mine");
  const profileAction = useAction(profile.reload);
  const reviewAction = useAction(reviews.reload);

  if (profile.error) return <p className="text-destructive">{profile.error}</p>;
  if (!profile.data) return <p className="text-muted">جاري التحميل...</p>;

  return (
    <div className="max-w-2xl space-y-8">
      <form
        className={card}
        onSubmit={(e) => {
          e.preventDefault();
          void profileAction.run("PATCH", "/users/profile", Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <h2 className="font-bold">بياناتي</h2>
        <input name="nameAr" required minLength={2} defaultValue={profile.data.nameAr ?? ""} placeholder="الاسم بالعربي" className={input} />
        <input name="nameEn" required minLength={2} defaultValue={profile.data.nameEn ?? ""} placeholder="Name in English" dir="ltr" className={input} />
        <button className={btn}>حفظ</button>
        {profileAction.message && <p role="status" className="text-sm">{profileAction.message}</p>}
      </form>

      <section>
        <h2 className="mb-3 text-xl font-bold">تقييماتي</h2>
        {reviewAction.message && <p role="status" className="mb-2 text-sm">{reviewAction.message}</p>}
        {reviews.data?.length === 0 && <p className="text-muted">لسه ما كتبتش تقييمات.</p>}
        <div className="space-y-2">
          {reviews.data?.map((r) => (
            <form
              key={r.id}
              className={card}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void reviewAction.run("PATCH", `/reviews/${r.id}`, { rating: Number(f.get("rating")), contentAr: String(f.get("content")) });
              }}
            >
              <Link href={`/branches/${r.branch.id}`} className="font-medium text-primary">{r.branch.nameAr}</Link>
              <select name="rating" defaultValue={String(r.rating)} className={input}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} نجوم</option>)}
              </select>
              <textarea name="content" maxLength={5000} defaultValue={r.contentAr ?? ""} className={input} />
              {r.history.length > 0 && (
                <details className="text-xs text-muted">
                  <summary className="cursor-pointer">تاريخ التعديلات ({r.history.length})</summary>
                  <ul className="mt-2 space-y-1">
                    {r.history.map((h) => (
                      <li key={h.id}>{new Date(h.changedAt).toLocaleDateString("ar-EG")}: كان {h.oldRating}/5 {h.oldContentAr}</li>
                    ))}
                  </ul>
                </details>
              )}
              <div className="flex gap-2">
                <button className={btn}>حفظ التعديل</button>
                <button type="button" className={danger} onClick={() => { if (confirm("تحذف التقييم ده؟")) void reviewAction.run("DELETE", `/reviews/${r.id}`); }}>حذف</button>
              </div>
            </form>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">شكاويا</h2>
        {complaints.data?.length === 0 && <p className="text-muted">مفيش شكاوى.</p>}
        <div className="space-y-2">
          {complaints.data?.map((c) => (
            <div key={c.id} className={card}>
              <p>{c.titleAr} · {complaintLabel[c.status] ?? c.status}</p>
              {c.resolution && <p className="text-sm text-muted">{c.resolution}</p>}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">طلبات إثبات الملكية</h2>
        {claims.data?.length === 0 && <p className="text-muted">مفيش طلبات.</p>}
        <div className="space-y-2">
          {claims.data?.map((c) => (
            <div key={c.id} className={card}>
              <p>{c.type} · {claimLabel[c.status] ?? c.status}</p>
              {c.adminNotes && <p className="text-sm text-muted">{c.adminNotes}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
