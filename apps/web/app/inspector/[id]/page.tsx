"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useAction, useLoad } from "@/lib/hooks";
import { btn, card, input, inspectionLabel } from "@/lib/ui";

type Criterion = { id: string; textAr: string; weight: number; critical?: boolean };
type Response = "pass" | "fail" | "na";
type Inspection = {
  id: string;
  status: string;
  notesAr: string | null;
  templateVersion: { criteria: Criterion[] };
  answers: Array<{ criterionAr: string | null; response: Response }>;
  evidence: Array<{ id: string; url: string; type: string }>;
};

const options: Array<[Response, string]> = [["pass", "مطابق"], ["fail", "غير مطابق"], ["na", "لا ينطبق"]];

function Form({ inspection, reload }: { inspection: Inspection; reload: () => void }) {
  const criteria = inspection.templateVersion.criteria;
  const [answers, setAnswers] = useState<Record<string, Response>>(() => {
    const initial: Record<string, Response> = {};
    for (const c of criteria) {
      const saved = inspection.answers.find((a) => a.criterionAr === c.textAr);
      if (saved) initial[c.id] = saved.response;
    }
    return initial;
  });
  const [notes, setNotes] = useState(inspection.notesAr ?? "");
  const action = useAction(reload);
  const editable = inspection.status === "draft" || inspection.status === "request_changes";

  const save = () =>
    action.run("PATCH", `/inspections/${inspection.id}`, {
      notesAr: notes,
      answers: Object.entries(answers).map(([criterionId, response]) => ({ criterionId, response })),
    });

  async function submit() {
    if (!confirm("بعد التسليم مش هتقدر تعدل. تكمل؟")) return;
    if (await save()) await action.run("POST", `/inspections/${inspection.id}/submit`);
  }

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">نموذج التفتيش · {inspectionLabel[inspection.status] ?? inspection.status}</h1>
      {criteria.map((c) => (
        <fieldset key={c.id} disabled={!editable} className={card}>
          <legend className="font-medium">
            {c.textAr} <span className="text-xs text-muted">(الوزن {c.weight}{c.critical ? " · حرج" : ""})</span>
          </legend>
          <div className="flex gap-4 text-sm">
            {options.map(([value, label]) => (
              <label key={value} className="flex items-center gap-1">
                <input type="radio" name={c.id} checked={answers[c.id] === value} onChange={() => setAnswers({ ...answers, [c.id]: value })} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!editable} placeholder="ملاحظات" className={input} />
      <div className={card}>
        <h2 className="font-medium">الأدلة ({inspection.evidence.length})</h2>
        {inspection.evidence.map((e) =>
          e.url.startsWith("https://") ? (
            <a key={e.id} href={e.url} target="_blank" rel="noreferrer" className="block text-sm text-primary" dir="ltr">{e.url}</a>
          ) : null,
        )}
        {editable && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const url = String(new FormData(e.currentTarget).get("url"));
              const form = e.currentTarget;
              void save()
                .then((ok) => ok && action.run("POST", `/inspections/${inspection.id}/evidence`, { url, key: url.slice(-255), type: "photo" }))
                .then((ok) => ok && form.reset());
            }}
          >
            <input name="url" type="url" required placeholder="رابط صورة الدليل (https://)" dir="ltr" className={input} />
            <button className={btn}>إضافة</button>
          </form>
        )}
      </div>
      {editable && (
        <div className="flex gap-2">
          <button className={btn} onClick={() => void save()}>حفظ مسودة</button>
          <button className={btn} onClick={() => void submit()} disabled={Object.keys(answers).length !== criteria.length}>تسليم للمراجعة</button>
        </div>
      )}
      {action.message && <p role="status" className="text-sm">{action.message}</p>}
    </div>
  );
}

export default function InspectionPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useLoad<Inspection>(`/inspections/${id}`);
  if (error) return <p className="text-destructive">{error}</p>;
  if (!data) return <p className="text-muted">جاري التحميل...</p>;
  return <Form key={data.id} inspection={data} reload={reload} />;
}
