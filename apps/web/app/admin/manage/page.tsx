"use client";

import { LocationPicker } from "@/components/LocationPicker";

import { useEffect, useState } from "react";
import { errorText, get, type Branch, type Place } from "@/lib/api";
import { useAction, useLoad } from "@/lib/hooks";
import { btn, card, danger, input, verificationLabel } from "@/lib/ui";

type User = { id: string; email: string; nameAr: string | null; role: { code: string } | null };
type Complaint = { id: string; titleAr: string; contentAr: string | null; status: string };
type Template = { id: string; nameAr: string; versions: Array<{ id: string; version: number; isActive: boolean }> };
type BranchRequest = { id: string; reason: string };
type Reinspection = { id: string; nameAr: string; reinspectionReason: string | null };
type AuditRow = { id: string; entityType: string; action: string; change: unknown; createdAt: string; actor: { email: string } | null };

function Audit() {
  const { data, error } = useLoad<AuditRow[]>("/admin/audit-logs?limit=100");
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">سجل التدقيق</h2>
      {error && <p className="text-destructive">{error}</p>}
      {data?.length === 0 && <p className="text-muted">مفيش عمليات مسجلة.</p>}
      <div className="space-y-2">
        {data?.map((a) => (
          <div key={a.id} className={card}>
            <p className="text-sm">{new Date(a.createdAt).toLocaleString("ar-EG")} · {a.entityType} · {a.action} · <span dir="ltr">{a.actor?.email ?? "—"}</span></p>
            <pre dir="ltr" className="overflow-x-auto text-xs text-muted">{JSON.stringify(a.change)}</pre>
          </div>
        ))}
      </div>
    </section>
  );
}

function Users() {
  const { data, error, reload } = useLoad<User[]>("/admin/users?limit=100");
  const action = useAction(reload);
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">المستخدمين والأدوار</h2>
      {(error ?? action.message) && <p role="status" className="mb-2 text-sm">{error ?? action.message}</p>}
      <div className="space-y-2">
        {data?.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card p-3">
            <span>{u.nameAr} <span className="text-sm text-muted" dir="ltr">{u.email}</span></span>
            <select
              className="rounded-lg border border-border bg-background px-2 py-1 text-sm"
              value={u.role?.code ?? ""}
              onChange={(e) => {
                if (confirm(`تغير دور ${u.email}؟`)) void action.run("PATCH", `/admin/users/${u.id}/role`, { role: e.target.value || null });
              }}
            >
              <option value="">مستخدم</option>
              <option value="inspector">مفتش</option>
              <option value="reviewer">مراجع</option>
              <option value="admin">أدمن</option>
            </select>
          </div>
        ))}
      </div>
    </section>
  );
}

function Complaints() {
  const { data, error, reload } = useLoad<Complaint[]>("/complaints?limit=100");
  const action = useAction(reload);
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">الشكاوى</h2>
      {(error ?? action.message) && <p role="status" className="mb-2 text-sm">{error ?? action.message}</p>}
      {data?.length === 0 && <p className="text-muted">مفيش شكاوى.</p>}
      <div className="space-y-2">
        {data?.map((c) => (
          <div key={c.id} className={card}>
            <p className="font-medium">{c.titleAr} · {c.status}</p>
            {c.contentAr && <p className="text-sm">{c.contentAr}</p>}
            <div className="flex flex-wrap gap-2">
              <button className={btn} onClick={() => action.run("PATCH", `/complaints/${c.id}`, { status: "investigating" })}>بدء التحقيق</button>
              <button className={btn} onClick={() => { const resolution = prompt("اتحلت إزاي؟")?.trim(); if (resolution) void action.run("PATCH", `/complaints/${c.id}`, { status: "resolved", resolution }); }}>اتحلت</button>
              <button className={danger} onClick={() => action.run("PATCH", `/complaints/${c.id}`, { status: "closed" })}>إغلاق</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Inspections() {
  const templates = useLoad<Template[]>("/inspections/templates");
  const users = useLoad<User[]>("/admin/users?limit=100");
  const requested = useLoad<Reinspection[]>("/admin/inspection-requests");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const action = useAction(templates.reload);
  const [criteria, setCriteria] = useState([{ textAr: "", weight: 10, critical: false }]);

  useEffect(() => {
    get<Branch[]>("/branches?limit=100").then(setBranches).catch((e) => setLoadError(errorText(e)));
  }, []);

  const update = (i: number, patch: Partial<(typeof criteria)[number]>) =>
    setCriteria(criteria.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">التفتيش</h2>
      {(loadError ?? action.message) && <p role="status" className="text-sm">{loadError ?? action.message}</p>}
      {requested.data && requested.data.length > 0 && (
        <div className={card}>
          <h3 className="font-medium">طلبات إعادة فحص</h3>
          {requested.data.map((r) => <p key={r.id} className="text-sm">{r.nameAr}: {r.reinspectionReason}</p>)}
        </div>
      )}
      <form
        className={card}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void action.run("POST", "/inspections/templates", {
            nameAr: f.get("nameAr"),
            nameEn: f.get("nameEn"),
            criteria: criteria.map((c, i) => ({ ...c, id: `c${i + 1}` })),
          });
        }}
      >
        <h3 className="font-medium">نموذج تفتيش جديد</h3>
        <input name="nameAr" required minLength={2} placeholder="اسم النموذج بالعربي" className={input} />
        <input name="nameEn" required minLength={2} placeholder="Template name" dir="ltr" className={input} />
        {criteria.map((c, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <input value={c.textAr} onChange={(e) => update(i, { textAr: e.target.value })} required placeholder={`المعيار ${i + 1}`} className={input} />
            <label className="flex items-center gap-2 text-sm">الوزن
              <input type="number" min={1} max={100} value={c.weight} onChange={(e) => update(i, { weight: Number(e.target.value) })} className="w-20 rounded-lg border border-border bg-background px-2 py-1" />
            </label>
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={c.critical} onChange={(e) => update(i, { critical: e.target.checked })} /> حرج
            </label>
            {criteria.length > 1 && <button type="button" className={danger} onClick={() => setCriteria(criteria.filter((_, j) => j !== i))}>حذف</button>}
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className={btn} onClick={() => setCriteria([...criteria, { textAr: "", weight: 10, critical: false }])}>+ معيار</button>
          <button className={btn}>حفظ النموذج</button>
        </div>
      </form>
      <form
        className={card}
        onSubmit={(e) => {
          e.preventDefault();
          void action.run("POST", "/inspections", Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <h3 className="font-medium">تعيين مهمة تفتيش</h3>
        <select name="branchId" required className={input}>
          <option value="">الفرع</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr} ({verificationLabel[b.verificationStatus]})</option>)}
        </select>
        <select name="templateVersionId" required className={input}>
          <option value="">النموذج</option>
          {templates.data?.flatMap((t) => t.versions.filter((v) => v.isActive).map((v) => (
            <option key={v.id} value={v.id}>{t.nameAr} (إصدار {v.version})</option>
          )))}
        </select>
        <select name="inspectorId" required className={input}>
          <option value="">المفتش</option>
          {users.data?.filter((u) => u.role?.code === "inspector").map((u) => <option key={u.id} value={u.id}>{u.nameAr ?? u.email}</option>)}
        </select>
        <button className={btn}>تعيين</button>
      </form>
    </section>
  );
}

function BranchAdmin() {
  const requests = useLoad<BranchRequest[]>("/branches/requests");
  const action = useAction(requests.reload);
  const [governorates, setGovernorates] = useState<Place[]>([]);
  const [cities, setCities] = useState<Place[]>([]);
  const [businesses, setBusinesses] = useState<Place[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([get<Place[]>("/geography/governorates"), get<Place[]>("/businesses?limit=100")])
      .then(([g, b]) => {
        setGovernorates(g);
        setBusinesses(b);
      })
      .catch((e) => setLoadError(errorText(e)));
  }, []);

  function loadCities(id: string) {
    setCities([]);
    if (id) get<Place[]>(`/geography/governorates/${id}/cities`).then(setCities).catch((e) => setLoadError(errorText(e)));
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">الأنشطة والفروع</h2>
      {(loadError ?? requests.error ?? action.message) && <p role="status" className="text-sm">{loadError ?? requests.error ?? action.message}</p>}
      {requests.data?.map((r) => (
        <div key={r.id} className={card}>
          <p>طلب فرع: {r.reason}</p>
          <div className="flex gap-2">
            <button className={btn} onClick={() => action.run("PATCH", `/branches/requests/${r.id}`, { status: "approved" })}>موافقة</button>
            <button className={danger} onClick={() => action.run("PATCH", `/branches/requests/${r.id}`, { status: "rejected" })}>رفض</button>
          </div>
        </div>
      ))}
      <form
        className={card}
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          void action.run("POST", "/branches", { ...f, latitude: Number(f.latitude), longitude: Number(f.longitude) });
        }}
      >
        <h3 className="font-medium">فرع جديد</h3>
        <select name="businessId" required className={input}>
          <option value="">النشاط</option>
          {businesses.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
        </select>
        <input name="nameAr" required minLength={2} placeholder="اسم الفرع بالعربي" className={input} />
        <input name="nameEn" required minLength={2} placeholder="Branch name" dir="ltr" className={input} />
        <input name="address" required minLength={3} placeholder="العنوان" className={input} />
        <select name="governorateId" required onChange={(e) => loadCities(e.target.value)} className={input}>
          <option value="">المحافظة</option>
          {governorates.map((g) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
        </select>
        <select name="cityId" required className={input}>
          <option value="">المدينة</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
        </select>
        <LocationPicker />
        <button className={btn}>إضافة الفرع</button>
      </form>
      <form
        className={card}
        onSubmit={(e) => {
          e.preventDefault();
          void action.run("POST", "/admin/areas", Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <h3 className="font-medium">منطقة جديدة</h3>
        <select required onChange={(e) => loadCities(e.target.value)} className={input}>
          <option value="">المحافظة</option>
          {governorates.map((g) => <option key={g.id} value={g.id}>{g.nameAr}</option>)}
        </select>
        <select name="cityId" required className={input}>
          <option value="">المدينة</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
        </select>
        <input name="nameAr" required minLength={2} placeholder="بالعربي" className={input} />
        <input name="nameEn" required minLength={2} placeholder="English" dir="ltr" className={input} />
        <input name="code" required maxLength={20} placeholder="code" dir="ltr" className={input} />
        <button className={btn}>إضافة المنطقة</button>
      </form>
    </section>
  );
}

const tabs = [
  ["users", "المستخدمين", Users],
  ["inspections", "التفتيش", Inspections],
  ["branches", "الأنشطة والفروع", BranchAdmin],
  ["complaints", "الشكاوى", Complaints],
  ["audit", "سجل التدقيق", Audit],
] as const;

export default function ManagePage() {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("users");
  const Active = tabs.find(([key]) => key === tab)![2];
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={key === tab ? btn : "rounded-lg bg-card px-4 py-1.5 text-sm"}>{label}</button>
        ))}
      </div>
      <Active />
    </div>
  );
}
