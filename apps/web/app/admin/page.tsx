"use client";

import { input, btn } from "@/lib/ui";

import { useCallback, useEffect, useState } from "react";
import { authed, authedSend, errorText, get, type Place } from "@/lib/api";

type Stats = Record<string, number>;
type Submission = { id: string; managerName: string; managerPhone: string; business: { nameAr: string } | null };
type Claim = { id: string; type: string; proofUrls: string[] };

const labels: Record<string, string> = {
  users: "المستخدمين", businesses: "الأنشطة", branches: "الفروع", pendingSubmissions: "طلبات إضافة",
  pendingClaims: "طلبات ملكية", openComplaints: "شكاوى مفتوحة", openReports: "بلاغات مفتوحة",
};

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [governorates, setGovernorates] = useState<Place[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(
    () =>
      Promise.all([
        authed<Stats>("/api/v1/admin/stats"),
        authed<Submission[]>("/api/v1/submissions"),
        authed<Claim[]>("/api/v1/claims"),
        get<Place[]>("/geography/governorates"),
      ])
        .then(([s, sub, c, g]) => {
          setStats(s);
          setSubmissions(sub);
          setClaims(c);
          setGovernorates(g);
        })
        .catch((e) => setMessage(errorText(e))),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function run(method: "POST" | "PATCH", path: string, body: unknown) {
    setMessage(null);
    try {
      await authedSend(method, path, body);
      setMessage("تم");
      await load();
    } catch (e) {
      setMessage(errorText(e));
    }
  }

  function create(e: React.FormEvent<HTMLFormElement>, path: string) {
    e.preventDefault();
    void run("POST", path, Object.fromEntries(new FormData(e.currentTarget)));
  }

  if (!stats) return <p className="text-muted">{message ?? "جاري التحميل..."}</p>;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">لوحة التحكم</h1>
      {message && <p role="status" className="rounded-lg bg-primary/10 p-3 text-sm">{message}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.entries(stats).map(([k, v]) => (
          <div key={k} className="rounded-xl bg-card p-4">
            <p className="text-sm text-muted">{labels[k] ?? k}</p>
            <p className="text-2xl font-bold">{v}</p>
          </div>
        ))}
      </div>
      <section>
        <h2 className="mb-3 text-xl font-bold">طلبات إضافة نشاط</h2>
        {submissions.length === 0 && <p className="text-muted">مفيش طلبات.</p>}
        <div className="space-y-2">
          {submissions.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl bg-card p-4">
              <span>{s.business?.nameAr} · {s.managerName} · <span dir="ltr">{s.managerPhone}</span></span>
              <span className="flex gap-2">
                <button className={btn} onClick={() => run("PATCH", `/submissions/${s.id}`, { status: "approved" })}>موافقة</button>
                <button className={btn} onClick={() => run("PATCH", `/submissions/${s.id}`, { status: "rejected" })}>رفض</button>
              </span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold">طلبات إثبات الملكية</h2>
        {claims.length === 0 && <p className="text-muted">مفيش طلبات.</p>}
        <div className="space-y-2">
          {claims.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl bg-card p-4">
              <span>
                {c.type}{" "}
                {c.proofUrls.filter((u) => u.startsWith("https://")).map((u) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer" className="text-primary">المستند</a>
                ))}
              </span>
              <span className="flex gap-2">
                <button className={btn} onClick={() => run("PATCH", `/claims/${c.id}`, { status: "approved" })}>موافقة</button>
                <button className={btn} onClick={() => run("PATCH", `/claims/${c.id}`, { status: "rejected" })}>رفض</button>
              </span>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-3">
        <form onSubmit={(e) => create(e, "/admin/categories")} className="space-y-2 rounded-xl bg-card p-4">
          <h3 className="font-medium">فئة جديدة</h3>
          <input name="nameAr" required placeholder="بالعربي" className={input} />
          <input name="nameEn" required placeholder="English" dir="ltr" className={input} />
          <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="slug: restaurants" dir="ltr" className={input} />
          <button className={btn}>إضافة</button>
        </form>
        <form onSubmit={(e) => create(e, "/admin/governorates")} className="space-y-2 rounded-xl bg-card p-4">
          <h3 className="font-medium">محافظة جديدة</h3>
          <input name="nameAr" required placeholder="بالعربي" className={input} />
          <input name="nameEn" required placeholder="English" dir="ltr" className={input} />
          <input name="code" required maxLength={10} placeholder="code: GH" dir="ltr" className={input} />
          <button className={btn}>إضافة</button>
        </form>
        <form onSubmit={(e) => create(e, "/admin/cities")} className="space-y-2 rounded-xl bg-card p-4">
          <h3 className="font-medium">مدينة جديدة</h3>
          <select name="governorateId" required className={input}>
            <option value="">المحافظة</option>
            {governorates.map((g) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
          </select>
          <input name="nameAr" required placeholder="بالعربي" className={input} />
          <input name="nameEn" required placeholder="English" dir="ltr" className={input} />
          <input name="code" required maxLength={20} placeholder="code: BASYOUN" dir="ltr" className={input} />
          <button className={btn}>إضافة</button>
        </form>
      </div>
    </div>
  );
}
