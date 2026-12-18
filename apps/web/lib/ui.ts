export const input =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";
export const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:border-primary/50 hover:bg-surface hover:text-primary";
export const btnSoft =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/10";
export const danger =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50";
export const card = "space-y-3 rounded-2xl border border-border bg-card p-5";

export const verificationLabel: Record<string, string> = {
  pending: "غير موثّق بعد",
  verified: "موثّق",
  suspended: "التوثيق موقوف",
  revoked: "التوثيق مسحوب",
  expired: "التوثيق منتهي",
  under_review: "قيد المراجعة",
};

export const inspectionLabel: Record<string, string> = {
  draft: "مسودة",
  submitted: "اتسلم",
  reviewing: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  request_changes: "مطلوب تعديل",
};
