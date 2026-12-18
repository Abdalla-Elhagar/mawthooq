"use client";

import { useCallback, useEffect, useState } from "react";
import { authed, errorText } from "@/lib/api";
import { toast } from "@/lib/toast";

/** تحميل endpoint محمي مع reload. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    authed<T>(`/api/v1${path}`)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(errorText(e));
      });
    return () => {
      cancelled = true;
    };
  }, [path, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { data, error, reload };
}

/** تنفيذ عملية (POST/PATCH/...) والنتيجة بتظهر toast. message باقية null للتوافق مع الصفحات. */
export function useAction(after?: () => void) {
  const message: string | null = null;
  const run = useCallback(
    async (method: string, path: string, body?: unknown) => {
      try {
        await authed(`/api/v1${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        toast("success", "تم بنجاح");
        after?.();
        return true;
      } catch (e) {
        toast("error", errorText(e));
        return false;
      }
    },
    [after],
  );
  return { message, run };
}
