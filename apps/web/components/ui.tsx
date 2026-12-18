import Link from "next/link";
import {
  BadgeCheck,
  Car,
  Clock,
  Coffee,
  HeartPulse,
  MapPin,
  Navigation,
  Pill,
  ShieldAlert,
  ShieldQuestion,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Utensils,
  Wrench,
} from "lucide-react";
import type { Branch } from "@/lib/api";
import { formatDistance, getOpenStatus } from "@/lib/hours";
import { verificationLabel } from "@/lib/ui";
import { cn } from "@/lib/utils";

const tones: Record<string, { icon: typeof Star; className: string }> = {
  verified: { icon: BadgeCheck, className: "bg-verified/10 text-verified ring-1 ring-verified/25" },
  under_review: { icon: Clock, className: "bg-accent/12 text-accent ring-1 ring-accent/25" },
  expired: { icon: Clock, className: "bg-accent/12 text-accent ring-1 ring-accent/25" },
  suspended: { icon: ShieldAlert, className: "bg-destructive/10 text-destructive ring-1 ring-destructive/20" },
  revoked: { icon: ShieldAlert, className: "bg-destructive/10 text-destructive ring-1 ring-destructive/20" },
  pending: { icon: ShieldQuestion, className: "bg-surface text-muted ring-1 ring-border" },
};

export function VerificationBadge({ status }: { status: string }) {
  const { icon: Icon, className } = tones[status] ?? tones.pending;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {verificationLabel[status] ?? status}
    </span>
  );
}

export function OpenStatusBadge({
  openingHours,
  isOpenNow,
  showDetail = false,
}: {
  openingHours?: string | null;
  isOpenNow?: boolean | null;
  showDetail?: boolean;
}) {
  const status = getOpenStatus(openingHours, isOpenNow);
  if (status.isOpen === null) return null;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        status.isOpen
          ? "bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300"
          : "bg-rose-500/10 text-rose-700 ring-1 ring-rose-500/20 dark:text-rose-300",
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", status.isOpen ? "bg-emerald-500" : "bg-rose-500")}
        aria-hidden
      />
      {status.label}
      {showDetail && status.detail && <span className="font-normal opacity-80">· {status.detail}</span>}
    </span>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={`${value.toFixed(1)} من 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cn("h-4 w-4", n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-border")} />
      ))}
    </span>
  );
}

export function RatingBadge({ rating, count }: { rating?: number | null; count?: number }) {
  if (!rating || !count) {
    return <span className="text-xs text-muted">بدون تقييمات بعد</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-bold">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
      <span>{rating.toFixed(1)}</span>
      <span className="font-normal text-muted">({count})</span>
    </span>
  );
}

export function CategoryIcon({ slug, className }: { slug?: string | null; className?: string }) {
  const s = (slug ?? "").toLowerCase();
  const cls = cn("h-5 w-5", className);
  if (/grill|restaurant|food|burger|pizza|bakery|sweet/.test(s)) return <Utensils className={cls} aria-hidden />;
  if (/coffee|cafe|tea|juice/.test(s)) return <Coffee className={cls} aria-hidden />;
  if (/pharm|med/.test(s)) return <Pill className={cls} aria-hidden />;
  if (/clinic|health|hospital|dent|lab/.test(s)) return <HeartPulse className={cls} aria-hidden />;
  if (/car|auto|tire|wash/.test(s)) return <Car className={cls} aria-hidden />;
  if (/repair|maint|tech|elec|plumb/.test(s)) return <Wrench className={cls} aria-hidden />;
  if (/salon|beauty|barber|spa/.test(s)) return <Sparkles className={cls} aria-hidden />;
  if (/shop|store|cloth|market|super/.test(s)) return <ShoppingBag className={cls} aria-hidden />;
  return <Store className={cls} aria-hidden />;
}

export function EmptyState({ icon: Icon, title, hint }: { icon: typeof Star; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <Icon className="h-10 w-10 text-muted" aria-hidden />
      <p className="font-semibold">{title}</p>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">{message}</p>;
}

export function Skeletons({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="جاري التحميل">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-border/50" />
      ))}
    </div>
  );
}

export function BranchCard({ branch, distanceKm }: { branch: Branch; distanceKm?: number | null }) {
  const cover = branch.branchMedia?.find((m) => m.type === "cover")?.url ?? branch.branchMedia?.[0]?.url;
  const category = branch.business?.category;
  const distText = formatDistance(distanceKm ?? branch.distanceKm);
  const locationParts = [branch.area?.nameAr, branch.city?.nameAr].filter(Boolean).join("، ");
  const score = branch.verificationScore !== null && branch.verificationScore !== undefined ? Number(branch.verificationScore) : null;

  return (
    <Link
      href={`/branches/${branch.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
    >
      {cover ? (
        <div className="relative h-36 w-full overflow-hidden bg-surface">
          <img src={cover} alt={branch.nameAr} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <OpenStatusBadge openingHours={branch.openingHours} isOpenNow={branch.isOpenNow} />
            <VerificationBadge status={branch.verificationStatus} />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-surface/70 px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
            <CategoryIcon slug={category?.slug} className="h-4 w-4 text-accent" />
            {category?.nameAr ?? "نشاط تجاري"}
          </span>
          <div className="flex items-center gap-1.5">
            <OpenStatusBadge openingHours={branch.openingHours} isOpenNow={branch.isOpenNow} />
            <VerificationBadge status={branch.verificationStatus} />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-1.5">
          {cover && category && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
              <CategoryIcon slug={category.slug} className="h-3.5 w-3.5 text-accent" />
              {category.nameAr}
            </span>
          )}
          <h3 className="line-clamp-1 text-base font-extrabold group-hover:text-primary">{branch.nameAr}</h3>
          <p className="line-clamp-1 flex items-center gap-1.5 text-xs text-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" aria-hidden />
            <span>{locationParts ? `${locationParts} — ${branch.address}` : branch.address}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
          <RatingBadge rating={branch.averageRating} count={branch.reviewsCount} />
          <div className="flex items-center gap-2">
            {score !== null && branch.verificationStatus === "verified" && (
              <span className="rounded-lg bg-verified/10 px-2 py-0.5 text-xs font-bold text-verified">
                فحص {Math.round(score)}%
              </span>
            )}
            {distText && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-surface px-2 py-0.5 text-xs font-bold text-primary">
                <Navigation className="h-3 w-3 text-accent" aria-hidden />
                {distText}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
