"use client";

import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { TOAST_EVENT, type ToastDetail } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Item = ToastDetail & { id: number };

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    let next = 1;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const onToast = (e: Event) => {
      const item = { ...(e as CustomEvent<ToastDetail>).detail, id: next++ };
      setItems((list) => [...list.slice(-3), item]);
      const timer = setTimeout(() => {
        timers.delete(timer);
        setItems((list) => list.filter((x) => x.id !== item.id));
      }, 4000);
      timers.add(timer);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2">
      {items.map((t) => (
        <div key={t.id} className={cn("flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lg", t.kind === "success" ? "bg-emerald-700" : "bg-red-700")}>
          {t.kind === "success" ? <CircleCheck className="h-5 w-5 shrink-0" aria-hidden /> : <CircleAlert className="h-5 w-5 shrink-0" aria-hidden />}
          {t.text}
        </div>
      ))}
    </div>
  );
}
