"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { api, errorText, ApiError, tokenStore } from "@/lib/api";
import { btn, input } from "@/lib/ui";
import { ErrorBox } from "@/components/ui";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setError(null);
    try {
      const tokens =
        mode === "signin"
          ? await api.signin(email, password)
          : await api.signup({ email, password, nameAr: String(form.get("nameAr")), nameEn: String(form.get("nameEn")) });
      tokenStore.set(tokens);
      router.push("/profile");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? "الإيميل أو كلمة السر غلط" : errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-8 shadow-sm">
      <div className="text-center">
        <span className="inline-flex rounded-2xl bg-primary p-3 text-primary-foreground"><ShieldCheck className="h-8 w-8" aria-hidden /></span>
        <h1 className="mt-4 text-2xl font-extrabold">{mode === "signin" ? "أهلاً بيك تاني" : "اعمل حسابك"}</h1>
      </div>
      <div className="my-6 grid grid-cols-2 gap-1 rounded-xl bg-background p-1 text-sm font-semibold">
        {([["signin", "دخول"], ["signup", "حساب جديد"]] as const).map(([key, label]) => (
          <button key={key} type="button" onClick={() => setMode(key)} className={cn("rounded-lg py-2 transition", mode === key ? "bg-primary text-primary-foreground" : "text-muted")}>{label}</button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        {mode === "signup" && (
          <>
            <input name="nameAr" required minLength={2} placeholder="الاسم بالعربي" className={input} />
            <input name="nameEn" required minLength={2} placeholder="Name in English" dir="ltr" className={input} />
          </>
        )}
        <input name="email" type="email" required placeholder="البريد الإلكتروني" dir="ltr" className={input} />
        <input name="password" type="password" required minLength={mode === "signup" ? 8 : 1} placeholder="كلمة المرور" dir="ltr" className={input} />
        {error && <ErrorBox message={error} />}
        <button disabled={busy} className={btn + " w-full"}>{busy ? "لحظة..." : mode === "signin" ? "دخول" : "إنشاء الحساب"}</button>
      </form>
    </div>
  );
}
