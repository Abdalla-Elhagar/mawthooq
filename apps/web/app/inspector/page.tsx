"use client";

import Link from "next/link";
import { useLoad } from "@/lib/hooks";
import { inspectionLabel } from "@/lib/ui";

type Row = { id: string; status: string; createdAt: string };

export default function InspectorPage() {
  const { data, error } = useLoad<Row[]>("/inspections/mine");
  if (error) return <p className="text-destructive">{error}</p>;
  if (!data) return <p className="text-muted">جاري التحميل...</p>;
  return (
    <div className="max-w-2xl space-y-3">
      <h1 className="text-2xl font-bold">مهام التفتيش</h1>
      {data.length === 0 && <p className="text-muted">مفيش مهام متعينة ليك.</p>}
      {data.map((i) => (
        <Link key={i.id} href={`/inspector/${i.id}`} className="flex justify-between rounded-xl bg-card p-4">
          <span>{new Date(i.createdAt).toLocaleDateString("ar-EG")}</span>
          <span className="text-primary">{inspectionLabel[i.status] ?? i.status}</span>
        </Link>
      ))}
    </div>
  );
}
