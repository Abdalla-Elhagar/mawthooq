"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  ClipboardCheck,
  Clock,
  MapPin,
  MessageSquareText,
  Navigation,
  Search,
  Sparkles,
  Star,
  UserCheck,
} from "lucide-react";
import { api, get, type Branch, type Category } from "@/lib/api";
import { BranchCard, CategoryIcon } from "@/components/ui";
import { btn, btnSoft } from "@/lib/ui";

const steps = [
  { icon: ClipboardCheck, title: "فحص ميداني", text: "مفتش يزور الفرع ويقيّمه على معايير محددة بأوزان." },
  { icon: UserCheck, title: "مراجعة بشرية", text: "مراجع يقرأ التقرير والأدلة، وأي معيار حرج يفشل يمنع الاعتماد." },
  { icon: BadgeCheck, title: "اعتماد لكل فرع", text: "الاعتماد للفرع نفسه، وما بينتقلش لباقي فروع العلامة." },
  { icon: MessageSquareText, title: "رأي الناس منفصل", text: "تقييمات الجمهور تظهر جنب نتيجة الفحص ومن غير ما تتخلط بيها." },
];

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Branch[] | null>(null);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => setCategories([]));
    get<Branch[]>("/branches?sort=inspection_score&limit=6")
      .then(setFeatured)
      .catch(() => setFeatured([]));
  }, []);

  const topCategories = categories.filter((c) => !c.parentId).slice(0, 8);
  const shownCategories = topCategories.length > 0 ? topCategories : categories.slice(0, 8);

  return (
    <div className="space-y-16">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-14 text-center sm:px-10 sm:py-20">
        <div
          className="pointer-events-none absolute inset-0 opacity-60 bg-[radial-gradient(#1e3a5f14_1px,transparent_1px)] [background-size:20px_20px]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-bold text-primary">
            <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden />
            بداية من بسيون، الغربية · توثيق ميداني مستقل
          </div>

          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            اعرف المكان <span className="text-primary">قبل ما تروحله</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            اكتشف المطاعم، الصيدليات، والخدمات الموثّقة بنتيجة فحص ميداني حقيقية، وحالة الفتح الآن، وتقييمات الناس اللي جربت.
          </p>

          <form
            action="/search"
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-border bg-background p-2 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2 px-2.5">
              <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
              <input
                type="search"
                name="q"
                maxLength={100}
                placeholder="ابحث باسم النشاط، الفئة، أو المنطقة..."
                aria-label="بحث"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none sm:text-base"
              />
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/search?sort=distance"
                className={btnSoft + " flex-1 sm:flex-initial"}
                title="ابحث عن أقرب الأنشطة لموقعك الحالي"
              >
                <Navigation className="h-4 w-4 text-accent" aria-hidden />
                الأقرب لي
              </Link>
              <button className={btn + " flex-1 sm:flex-initial"}>بحث</button>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/search?verificationStatus=verified"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold transition hover:border-primary/50 hover:text-primary"
            >
              <BadgeCheck className="h-3.5 w-3.5 text-verified" aria-hidden />
              موثّق فقط
            </Link>
            <Link
              href="/search?openNow=true"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold transition hover:border-primary/50 hover:text-primary"
            >
              <Clock className="h-3.5 w-3.5 text-verified" aria-hidden />
              مفتوح الآن
            </Link>
            <Link
              href="/search?sort=community_rating"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold transition hover:border-primary/50 hover:text-primary"
            >
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
              الأعلى تقييماً
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      {shownCategories.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold">فئات مميزة</h2>
              <p className="mt-1 text-sm text-muted">تصفح الأنشطة والخدمات حسب التخصص</p>
            </div>
            <Link href="/search" className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
              كل الفئات
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {shownCategories.map((c) => (
              <Link
                key={c.id}
                href={`/search?categoryId=${c.id}`}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <CategoryIcon slug={c.slug} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold group-hover:text-primary">{c.nameAr}</p>
                  <p className="truncate text-xs text-muted">{c.nameEn}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Branches */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold">
              <Sparkles className="h-6 w-6 text-accent" aria-hidden />
              أنشطة مميزة
            </h2>
            <p className="mt-1 text-sm text-muted">أماكن وفروع حاصلة على أعلى درجات الفحص والتقييم</p>
          </div>
          <Link href="/search?sort=inspection_score" className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
            عرض المزيد
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        {featured === null ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl bg-border/50" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((b) => (
              <BranchCard key={b.id} branch={b} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center text-sm text-muted">
            لسه مفيش أنشطة مميزة معروضة حالياً. <Link href="/explore" className="font-semibold text-primary hover:underline">استكشف الأنشطة</Link>
          </div>
        )}
      </section>

      {/* How Verification Works */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-extrabold">التوثيق بيشتغل إزاي</h2>
          <p className="mt-1 text-sm text-muted">عملية شفافة بتفصل بين الفحص الرسمي وآراء الجمهور</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ icon: Icon, title, text }, idx) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex rounded-xl bg-surface p-3 text-primary">
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <span className="text-xs font-extrabold text-accent">0{idx + 1}</span>
              </div>
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Business CTA */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-primary/15 bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold">عندك نشاط تجاري أو خدمة؟</h2>
          <p className="text-sm opacity-85">سجّل نشاطك مجاناً واطلب زيارة فحص ميداني عشان عملاءك يلاقوك بثقة.</p>
        </div>
        <Link
          href="/submit"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-card px-5 py-2.5 text-sm font-bold text-primary transition hover:opacity-95"
        >
          أضف نشاطك الآن
        </Link>
      </section>
    </div>
  );
}
