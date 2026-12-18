"use client";

import Link from "next/link";
import type { Branch } from "@/lib/api";
import { useAction, useLoad } from "@/lib/hooks";
import { danger } from "@/lib/ui";

export default function FavoritesPage() {
  const { data, error, reload } = useLoad<Branch[]>("/me/favorites");
  const action = useAction(reload);
  if (error) return <p className="text-destructive">{error}</p>;
  if (!data) return <p className="text-muted">جاري التحميل...</p>;
  return (
    <div className="max-w-2xl space-y-3">
      <h1 className="text-2xl font-bold">المفضلة</h1>
      {data.length === 0 && <p className="text-muted">مفيش أماكن في المفضلة لسه.</p>}
      {data.map((b) => (
        <div key={b.id} className="flex items-center justify-between rounded-xl bg-card p-4">
          <Link href={`/branches/${b.id}`}>
            <span className="font-medium">{b.nameAr}</span>
            <span className="block text-sm text-muted">{b.address}</span>
          </Link>
          <button className={danger} onClick={() => action.run("DELETE", `/me/favorites/${b.id}`)}>إزالة</button>
        </div>
      ))}
    </div>
  );
}
