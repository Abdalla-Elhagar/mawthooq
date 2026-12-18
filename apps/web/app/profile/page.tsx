"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, UserRound } from "lucide-react";
import { fetchMe, signout, type Me } from "@/lib/api";
import { btn, danger } from "@/lib/ui";
import { ErrorBox, Skeletons } from "@/components/ui";

const roleLabel: Record<string, string> = { admin: "أدمن", reviewer: "مراجع", inspector: "مفتش" };

export default function ProfilePage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<"loading" | "anonymous" | "ready" | "error">("loading");

  useEffect(() => {
    fetchMe()
      .then((m) => {
        setMe(m);
        setState("ready");
      })
      .catch((e: { status?: number }) => setState(e.status === 401 ? "anonymous" : "error"));
  }, []);

  if (state === "loading") return <Skeletons count={2} />;
  if (state === "error") return <ErrorBox message="تعذّر تحميل الملف الشخصي. تأكد إن الـ API شغّال." />;
  if (state === "anonymous" || !me) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <p className="mb-4 font-semibold">لازم تسجّل دخول عشان تشوف حسابك.</p>
        <Link href="/login" className={btn}>تسجيل الدخول</Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-6">
      <div className="flex flex-col items-center rounded-3xl border border-border bg-gradient-to-b from-primary/10 to-card p-8 text-center">
        <span className="rounded-full bg-primary p-5 text-primary-foreground"><UserRound className="h-12 w-12" aria-hidden /></span>
        <h1 className="mt-4 text-2xl font-extrabold">{me.nameAr ?? me.nameEn ?? me.email}</h1>
        <p className="text-muted" dir="ltr">{me.email}</p>
        <span className="mt-3 rounded-full bg-primary/10 px-4 py-1 text-xs font-semibold text-primary">{me.role ? (roleLabel[me.role] ?? me.role) : "مستخدم"}</span>
      </div>
      <button
        onClick={async () => {
          await signout().catch(() => undefined);
          router.push("/login");
        }}
        className={danger}
      >
        <LogOut className="h-4 w-4" aria-hidden /> تسجيل الخروج
      </button>
    </div>
  );
}
