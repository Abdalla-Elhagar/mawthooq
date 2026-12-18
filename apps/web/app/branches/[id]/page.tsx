'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Building2,
  CheckCircle2,
  Clock,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Share2,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { useAction } from '@/lib/hooks';
import { btn, btnGhost, btnSoft, card, danger, input } from '@/lib/ui';
import { errorText, get, type Branch, type Review } from '@/lib/api';
import { toast } from '@/lib/toast';
import {
  CategoryIcon,
  EmptyState,
  ErrorBox,
  OpenStatusBadge,
  Skeletons,
  Stars,
  VerificationBadge,
} from '@/components/ui';
import { cn } from '@/lib/utils';

const BranchMap = dynamic(() => import('@/components/BranchMap'), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-2xl bg-border/50" />,
});

const reasons = [
  ['spam', 'إزعاج'],
  ['fake', 'مزيف'],
  ['inappropriate', 'غير لائق'],
  ['conflict_of_interest', 'تضارب مصالح'],
] as const;

export default function BranchPage() {
  const { id } = useParams<{ id: string }>();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest' | 'lowest'>('newest');

  const load = useCallback(
    () =>
      Promise.all([
        get<Branch>(`/branches/${id}`),
        get<Review[]>(`/reviews/branch/${id}?limit=100`),
      ])
        .then(([b, r]) => {
          setBranch(b);
          setReviews(r);
        })
        .catch((e) => setError(errorText(e))),
    [id]
  );
  const reload = useCallback(() => void load(), [load]);
  const action = useAction(reload);

  useEffect(() => {
    void load();
  }, [load]);

  const sortedReviews = useMemo(() => {
    const list = [...reviews];
    if (reviewSort === 'highest') return list.sort((a, b) => b.rating - a.rating);
    if (reviewSort === 'lowest') return list.sort((a, b) => a.rating - b.rating);
    return list;
  }, [reviews, reviewSort]);

  const ratingBreakdown = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const r of reviews) {
      const idx = Math.min(5, Math.max(1, Math.round(r.rating))) - 1;
      counts[idx] += 1;
    }
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star - 1],
      pct: reviews.length ? Math.round((counts[star - 1] / reviews.length) * 100) : 0,
    }));
  }, [reviews]);

  async function send(e: React.FormEvent<HTMLFormElement>, kind: 'reviews' | 'complaints') {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    const title = String(form.get('title'));
    const ok = await action.run('POST', `/${kind}`, {
      branchId: id,
      titleAr: title,
      titleEn: title,
      contentAr: String(form.get('content') ?? ''),
      ...(kind === 'reviews' ? { rating } : {}),
    });
    if (ok) el.reset();
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('success', 'تم نسخ رابط الفرع');
    } catch {
      toast('error', 'تعذّر نسخ الرابط');
    }
  }

  if (error) return <ErrorBox message={error} />;
  if (!branch) return <Skeletons count={4} />;

  const average = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : (branch.averageRating ?? 0);
  const coords = `${branch.latitude},${branch.longitude}`;
  const whatsapp = branch.whatsapp?.replace(/\D/g, '');
  const cover =
    branch.branchMedia?.find((m) => m.type === 'cover')?.url ?? branch.branchMedia?.[0]?.url;
  const gallery = branch.branchMedia ?? [];
  const category = branch.business?.category;
  const locationLine = [branch.area?.nameAr, branch.city?.nameAr, branch.governorate?.nameAr]
    .filter(Boolean)
    .join('، ');
  const score =
    branch.verificationScore !== null && branch.verificationScore !== undefined
      ? Number(branch.verificationScore)
      : branch.latestInspection?.overallScore !== undefined
        ? Number(branch.latestInspection.overallScore)
        : null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="مسار التنقل"
        className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted"
      >
        <Link href="/" className="hover:text-primary">
          الرئيسية
        </Link>
        <span>/</span>
        <Link href="/search" className="hover:text-primary">
          البحث
        </Link>
        {category && (
          <>
            <span>/</span>
            <Link href={`/search?categoryId=${category.id}`} className="hover:text-primary">
              {category.nameAr}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground">{branch.nameAr}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="space-y-6">
          {/* Hero Header Card */}
          <header className="overflow-hidden rounded-3xl border border-border bg-card shadow-xs">
            {cover && (
              <div className="relative h-56 w-full overflow-hidden bg-surface sm:h-64">
                <img src={cover} alt={branch.nameAr} className="h-full w-full object-cover" />
              </div>
            )}
            <div className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {category && (
                    <Link
                      href={`/search?categoryId=${category.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/10"
                    >
                      <CategoryIcon slug={category.slug} className="h-3.5 w-3.5" />
                      {category.nameAr}
                    </Link>
                  )}
                  <OpenStatusBadge
                    openingHours={branch.openingHours}
                    isOpenNow={branch.isOpenNow}
                    showDetail
                  />
                </div>
                <VerificationBadge status={branch.verificationStatus} />
              </div>

              <div>
                <h1 className="text-2xl font-extrabold sm:text-3xl">{branch.nameAr}</h1>
                {branch.business && (
                  <Link
                    href={`/businesses/${branch.business.id}`}
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    <Building2 className="h-4 w-4" aria-hidden />
                    {branch.business.nameAr}
                  </Link>
                )}
              </div>

              <p className="flex items-start gap-2 text-sm text-muted">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <span>{locationLine ? `${locationLine} — ${branch.address}` : branch.address}</span>
              </p>

              {branch.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed">{branch.description}</p>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  className={btn}
                  onClick={() => void action.run('PUT', `/me/favorites/${id}`)}
                >
                  <Heart className="h-4 w-4" aria-hidden /> حفظ في المفضلة
                </button>
                <a
                  className={btnSoft}
                  target="_blank"
                  rel="noreferrer"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coords)}`}
                >
                  <Navigation className="h-4 w-4" aria-hidden /> الاتجاهات
                </a>
                {branch.phone && (
                  <a className={btnGhost} href={`tel:${branch.phone}`}>
                    <Phone className="h-4 w-4" aria-hidden /> اتصال
                  </a>
                )}
                {whatsapp && (
                  <a
                    className={btnGhost}
                    target="_blank"
                    rel="noreferrer"
                    href={`https://wa.me/${whatsapp}`}
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden /> واتساب
                  </a>
                )}
                <button type="button" onClick={copyShareLink} className={btnGhost}>
                  <Share2 className="h-4 w-4" aria-hidden /> مشاركة
                </button>
              </div>
            </div>
          </header>

          {/* Media Gallery */}
          {gallery.length > 1 && (
            <section className={card}>
              <h2 className="font-bold">صور المكان</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.map((m) => (
                  <a
                    key={m.id}
                    href={m.url}
                    target="_blank"
                    rel="noreferrer"
                    className="overflow-hidden rounded-xl border border-border bg-surface"
                  >
                    <img
                      src={m.url}
                      alt={branch.nameAr}
                      className="h-28 w-full object-cover transition hover:scale-105"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Separate Official Verification & Community Rating */}
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="flex flex-col justify-between rounded-2xl border border-primary/25 bg-primary/5 p-5">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-primary">
                  <ShieldCheck className="h-5 w-5" aria-hidden /> الاعتماد الرسمي
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <VerificationBadge status={branch.verificationStatus} />
                  {score !== null && (
                    <span className="rounded-full bg-card px-2.5 py-1 text-xs font-extrabold text-primary ring-1 ring-primary/20">
                      نتيجة الفحص {Math.round(score)}%
                    </span>
                  )}
                </div>
                {score !== null && (
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-primary/15">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                    />
                  </div>
                )}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                {branch.verificationStatus === 'verified' && branch.verificationExpires
                  ? `ساري حتى ${new Date(branch.verificationExpires).toLocaleDateString('ar-EG')}`
                  : 'الاعتماد بيتحدد بفحص ميداني ومراجعة بشرية فقط.'}
                {branch.latestInspection?.template?.nameAr
                  ? ` · نموذج: ${branch.latestInspection.template.nameAr}`
                  : ''}
              </p>
            </section>

            <section className="flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold">
                  <Users className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden /> تقييم
                  الجمهور
                </h2>
                {reviews.length ? (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl font-extrabold">{average.toFixed(1)}</span>
                      <div>
                        <Stars value={average} />
                        <p className="text-xs text-muted">من {reviews.length} تقييم</p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {ratingBreakdown.map((row) => (
                        <div key={row.star} className="flex items-center gap-2 text-xs">
                          <span className="w-4 font-semibold text-muted">{row.star}★</span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-amber-500/15">
                            <div
                              className="h-full rounded-full bg-amber-400"
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                          <span className="w-7 text-end text-muted">{row.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted">لسه مفيش تقييمات</p>
                )}
              </div>
              <p className="mt-3 text-xs text-muted">رأي المستخدمين، ومالوش تأثير على الاعتماد.</p>
            </section>
          </div>

          {/* Reviews List */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold">آراء الناس ({reviews.length})</h2>
              {reviews.length > 1 && (
                <div className="flex gap-1.5">
                  {(
                    [
                      ['newest', 'الأحدث'],
                      ['highest', 'الأعلى'],
                      ['lowest', 'الأقل'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setReviewSort(k)}
                      className={cn(
                        'rounded-xl px-3 py-1.5 text-xs font-semibold transition',
                        reviewSort === k
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card text-muted ring-1 ring-border hover:text-primary'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {sortedReviews.length === 0 && (
              <EmptyState icon={Star} title="كن أول واحد يقيّم المكان" />
            )}

            {sortedReviews.map((r) => {
              const name = r.customer.nameAr ?? 'مستخدم';
              const initial = name.trim().charAt(0) || 'م';
              return (
                <article key={r.id} className={card}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {initial}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold">{name}</span>
                          {r.isVerified && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary">
                              <CheckCircle2 className="h-3 w-3" aria-hidden /> تجربة موثّقة
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted">
                          {new Date(r.createdAt).toLocaleDateString('ar-EG')}
                        </p>
                      </div>
                    </div>
                    <Stars value={r.rating} />
                  </div>

                  <h3 className="font-bold">{r.titleAr}</h3>
                  {r.contentAr && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                      {r.contentAr}
                    </p>
                  )}

                  {r.replies.map((x) => (
                    <p
                      key={x.id}
                      className="rounded-xl border-s-4 border-primary bg-surface p-3 text-sm"
                    >
                      <b>رد النشاط: </b>
                      {x.contentAr}
                    </p>
                  ))}

                  <details className="text-sm">
                    <summary className="inline-flex cursor-pointer items-center gap-1 text-xs text-muted hover:text-foreground">
                      <Flag className="h-3.5 w-3.5" aria-hidden /> إبلاغ
                    </summary>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {reasons.map(([value, label]) => (
                        <button
                          key={value}
                          className={btnGhost}
                          onClick={() =>
                            void action.run('POST', `/reviews/${r.id}/report`, { reason: value })
                          }
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </details>
                </article>
              );
            })}
          </section>
        </div>

        {/* Rich Sidebar */}
        <aside className="space-y-5">
          {/* Mini Map */}
          <section className={card}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold">
                <MapPin className="h-4 w-4 text-primary" aria-hidden /> الموقع على الخريطة
              </h2>
              <a
                target="_blank"
                rel="noreferrer"
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coords)}`}
                className="text-xs font-semibold text-primary hover:underline"
              >
                فتح الاتجاهات
              </a>
            </div>
            <BranchMap branches={[branch]} heightClass="h-52" zoom={14} />
          </section>

          {/* Opening Hours */}
          <section className={card}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-bold">
                <Clock className="h-4 w-4 text-primary" aria-hidden /> مواعيد العمل
              </h2>
              <OpenStatusBadge openingHours={branch.openingHours} isOpenNow={branch.isOpenNow} />
            </div>
            {branch.openingHours ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
                {branch.openingHours}
              </p>
            ) : (
              <p className="text-sm text-muted">مواعيد العمل غير مسجلة حالياً.</p>
            )}
          </section>

          {/* Write a Review */}
          <form onSubmit={(e) => void send(e, 'reviews')} className={card}>
            <h2 className="font-bold">اكتب تقييمك</h2>
            <div className="flex gap-1" role="radiogroup" aria-label="عدد النجوم">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} نجوم`}
                  onClick={() => setRating(n)}
                  className="rounded-lg p-1"
                >
                  <Star
                    className={cn(
                      'h-7 w-7 transition',
                      n <= rating ? 'fill-amber-400 text-amber-400' : 'text-border'
                    )}
                    aria-hidden
                  />
                </button>
              ))}
            </div>
            <input
              name="title"
              required
              maxLength={200}
              placeholder="عنوان مختصر لتجربتك"
              className={input}
            />
            <textarea
              name="content"
              maxLength={5000}
              rows={4}
              placeholder="احكيلنا تجربتك مع المكان..."
              className={input}
            />
            <button className={btn + ' w-full'}>نشر التقييم</button>
          </form>

          {/* Complaint */}
          <details className={card}>
            <summary className="cursor-pointer font-bold">عندك شكوى؟</summary>
            <form onSubmit={(e) => void send(e, 'complaints')} className="mt-3 space-y-3">
              <input
                name="title"
                required
                maxLength={200}
                placeholder="موضوع الشكوى"
                className={input}
              />
              <textarea
                name="content"
                maxLength={5000}
                rows={4}
                placeholder="التفاصيل"
                className={input}
              />
              <button className={danger + ' w-full'}>إرسال الشكوى</button>
            </form>
          </details>

          {action.message && (
            <p
              role="status"
              className="rounded-xl bg-primary/10 p-3 text-sm font-medium text-primary"
            >
              {action.message}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
