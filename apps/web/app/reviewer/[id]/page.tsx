"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAction, useLoad } from "@/lib/hooks";
import { btn, card, danger, input } from "@/lib/ui";

type Inspection = {
  id: string;
  status: string;
  score: string | null;
  notesAr: string | null;
  answers: Array<{ id: string; criterionAr: string | null; response: string }>;
  evidence: Array<{ id: string; url: string }>;
  templateVersion: { criteria: Array<{ textAr: string; critical?: boolean }> };
};

const label: Record<string, string> = { pass: "مطابق", fail: "غير مطابق", na: "لا ينطبق" };

export default function ReviewInspectionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error } = useLoad<Inspection>(`/inspections/${id}`);
  const action = useAction();
  const [reason, setReason] = useState("");

  if (error) return <p className="text-destructive">{error}</p>;
  if (!data) return <p className="text-muted">جاري التحميل...</p>;

  const critical = new Set(data.templateVersion.criteria.filter((c) => c.critical).map((c) => c.textAr));
  const blocked = data.answers.some((a) => a.response === "fail" && critical.has(a.criterionAr ?? ""));

  async function decide(outcome: string) {
    if (!reason.trim()) return alert("اكتب سبب القرار الأول");
    if (await action.run("POST", `/inspections/${id}/decision`, { outcome, reasonAr: reason })) router.push("/reviewer");
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">تقرير تفتيش · الدرجة {data.score ?? "—"}</h1>
      {blocked && <p className="text-destructive">فيه معيار حرج فشل، التقرير ده مينفعش يتوافق عليه.</p>}
      {data.answers.map((a) => (
        <div key={a.id} className="flex justify-between rounded-xl bg-card p-3 text-sm">
          <span>{a.criterionAr}{critical.has(a.criterionAr ?? "") ? " (حرج)" : ""}</span>
          <span>{label[a.response] ?? a.response}</span>
        </div>
      ))}
      {data.notesAr && <p className={card}>{data.notesAr}</p>}
      {data.evidence.map((e) =>
        e.url.startsWith("https://") ? (
          <a key={e.id} href={e.url} target="_blank" rel="noreferrer" className="block text-sm text-primary" dir="ltr">{e.url}</a>
        ) : null,
      )}
      {(data.status === "submitted" || data.status === "reviewing") && (
        <div className={card}>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="سبب القرار" className={input} />
          <div className="flex flex-wrap gap-2">
            <button className={btn} disabled={blocked} onClick={() => void decide("approve")}>اعتماد</button>
            <button className={btn} onClick={() => void decide("request_changes")}>إرجاع للمفتش</button>
            <button className={danger} onClick={() => void decide("suspend")}>إيقاف</button>
            <button className={danger} onClick={() => void decide("revoke")}>سحب</button>
          </div>
        </div>
      )}
      {action.message && <p role="status" className="text-sm">{action.message}</p>}
    </div>
  );
}
