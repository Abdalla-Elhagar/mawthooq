"use client";

import Link from "next/link";
import { useAction, useLoad } from "@/lib/hooks";
import { btn, card, danger, input } from "@/lib/ui";

type Row = { id: string; score: string | null; updatedAt: string };
type Appeal = { id: string; titleAr: string; groundsAr: string | null };
type Report = { id: string; reason: string; review: { id: string; titleAr: string; contentAr: string | null; status: string } };

export default function ReviewerPage() {
  const queue = useLoad<Row[]>("/inspections/queue");
  const appeals = useLoad<Appeal[]>("/verification/appeals");
  const reports = useLoad<Report[]>("/moderation/reports");
  const appealAction = useAction(appeals.reload);
  const reportAction = useAction(reports.reload);

  if (queue.error) return <p className="text-destructive">{queue.error}</p>;
  if (!queue.data) return <p className="text-muted">جاري التحميل...</p>;

  function decideAppeal(id: string, status: "approved" | "rejected") {
    const adminDecision = prompt("سبب القرار:")?.trim();
    if (adminDecision) void appealAction.run("PATCH", `/verification/appeals/${id}`, { status, adminDecision });
  }

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-2xl font-bold">لوحة المراجعة</h1>
      <section>
        <h2 className="mb-3 text-xl font-bold">تقارير تفتيش مستنية قرار</h2>
        {queue.data.length === 0 && <p className="text-muted">مفيش تقارير.</p>}
        <div className="space-y-2">
          {queue.data.map((i) => (
            <Link key={i.id} href={`/reviewer/${i.id}`} className="flex justify-between rounded-xl bg-card p-4">
              <span>{new Date(i.updatedAt).toLocaleDateString("ar-EG")}</span>
              <span className="text-primary">الدرجة: {i.score ?? "—"}</span>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold">الاعتراضات</h2>
        {appealAction.message && <p role="status" className="mb-2 text-sm">{appealAction.message}</p>}
        {appeals.data?.length === 0 && <p className="text-muted">مفيش اعتراضات.</p>}
        <div className="space-y-2">
          {appeals.data?.map((a) => (
            <div key={a.id} className={card}>
              <p className="font-medium">{a.titleAr}</p>
              <p className="text-sm">{a.groundsAr}</p>
              <div className="flex gap-2">
                <button className={btn} onClick={() => decideAppeal(a.id, "approved")}>قبول</button>
                <button className={danger} onClick={() => decideAppeal(a.id, "rejected")}>رفض</button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold">بلاغات التقييمات</h2>
        {reportAction.message && <p role="status" className="mb-2 text-sm">{reportAction.message}</p>}
        {reports.data?.length === 0 && <p className="text-muted">مفيش بلاغات.</p>}
        <div className="space-y-2">
          {reports.data?.map((r) => (
            <div key={r.id} className={card}>
              <p className="font-medium">{r.review.titleAr} · {r.reason} · {r.review.status}</p>
              {r.review.contentAr && <p className="text-sm">{r.review.contentAr}</p>}
              <div className="flex flex-wrap gap-2">
                <button className={danger} onClick={() => reportAction.run("PATCH", `/moderation/reviews/${r.review.id}`, { status: "hidden" })}>إخفاء التقييم</button>
                <button className={btn} onClick={() => reportAction.run("PATCH", `/moderation/reviews/${r.review.id}`, { status: "published" })}>إظهار التقييم</button>
                <button className={btn} onClick={() => reportAction.run("PATCH", `/moderation/reports/${r.id}`, { status: "resolved" })}>إغلاق البلاغ</button>
                <button className={btn} onClick={() => reportAction.run("PATCH", `/moderation/reports/${r.id}`, { status: "dismissed" })}>تجاهل</button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <p className={input + " text-sm text-muted"}>حذف التقييمات نهائياً للأدمن فقط.</p>
    </div>
  );
}
