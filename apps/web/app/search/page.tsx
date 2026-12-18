'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import {
  BadgeCheck,
  Clock,
  List,
  Map as MapIcon,
  Navigation,
  RotateCcw,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { errorText, get, type Branch, type Place } from '@/lib/api';
import { haversineKm } from '@/lib/hours';
import { btn, btnGhost, btnSoft, input, verificationLabel } from '@/lib/ui';
import { BranchCard, EmptyState, ErrorBox, Skeletons } from '@/components/ui';
import { cn } from '@/lib/utils';

const BranchMap = dynamic(() => import('@/components/BranchMap'), {
  ssr: false,
  loading: () => <Skeletons count={3} />,
});

const sorts = [
  ['relevance', 'الأنسب'],
  ['distance', 'الأقرب لي'],
  ['community_rating', 'تقييم الجمهور'],
  ['inspection_score', 'درجة التفتيش'],
  ['newest', 'الأحدث'],
  ['most_reviewed', 'الأكثر تقييماً'],
] as const;

type SortKey = (typeof sorts)[number][0];

function SearchView() {
  const params = useSearchParams();
  const [categories, setCategories] = useState<Place[]>([]);
  const [governorates, setGovernorates] = useState<Place[]>([]);
  const [cities, setCities] = useState<Place[]>([]);
  const [areas, setAreas] = useState<Place[]>([]);

  const [q, setQ] = useState(params.get('q') ?? '');
  const [categoryId, setCategoryId] = useState(params.get('categoryId') ?? '');
  const [governorateId, setGovernorateId] = useState(params.get('governorateId') ?? '');
  const [cityId, setCityId] = useState(params.get('cityId') ?? '');
  const [areaId, setAreaId] = useState(params.get('areaId') ?? '');
  const [verificationStatus, setVerificationStatus] = useState(
    params.get('verificationStatus') ?? ''
  );
  const [openNow, setOpenNow] = useState(params.get('openNow') === 'true');
  const [sort, setSort] = useState<SortKey>((params.get('sort') as SortKey) || 'relevance');

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [results, setResults] = useState<Branch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([get<Place[]>('/categories'), get<Place[]>('/geography/governorates')])
      .then(([c, g]) => {
        setCategories(c);
        setGovernorates(g);
      })
      .catch((e) => setError(errorText(e)));
  }, []);

  const requestLocation = useCallback((switchSort = true) => {
    if (!navigator.geolocation) {
      setError('المتصفح مش بيدعم تحديد الموقع الجغرافي.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        if (switchSort) setSort('distance');
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError('لازم تسمح بتحديد موقعك عشان نرتبلك الأماكن الأقرب ليك.');
        setSort((prev) => (prev === 'distance' ? 'relevance' : prev));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  // لو المستخدم جاي بـ ?sort=distance نطلب موقعه تلقائياً
  useEffect(() => {
    if (params.get('sort') === 'distance' && !userLocation) {
      const timer = setTimeout(() => requestLocation(true), 0);
      return () => clearTimeout(timer);
    }
  }, [params, userLocation, requestLocation]);

  const queryString = useMemo(() => {
    const p = new URLSearchParams({ limit: '100' });
    if (q.trim()) p.set('q', q.trim());
    if (categoryId) p.set('categoryId', categoryId);
    if (governorateId) p.set('governorateId', governorateId);
    if (cityId) p.set('cityId', cityId);
    if (areaId) p.set('areaId', areaId);
    if (verificationStatus) p.set('verificationStatus', verificationStatus);
    if (openNow) p.set('openNow', 'true');

    const effectiveSort = sort === 'distance' && !userLocation ? 'relevance' : sort;
    p.set('sort', effectiveSort);
    if (userLocation) {
      p.set('lat', String(userLocation.lat));
      p.set('lng', String(userLocation.lng));
    }
    return p.toString();
  }, [
    q,
    categoryId,
    governorateId,
    cityId,
    areaId,
    verificationStatus,
    openNow,
    sort,
    userLocation,
  ]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      get<Branch[]>(`/branches?${queryString}`)
        .then((r) => {
          if (cancelled) return;
          setResults(r);
          setError(null);
        })
        .catch((e) => {
          if (!cancelled) setError(errorText(e));
        });
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [queryString]);

  function onGovernorate(id: string) {
    setGovernorateId(id);
    setCities([]);
    setAreas([]);
    setCityId('');
    setAreaId('');
    if (id)
      get<Place[]>(`/geography/governorates/${id}/cities`)
        .then(setCities)
        .catch((e) => setError(errorText(e)));
  }

  function onCity(id: string) {
    setCityId(id);
    setAreas([]);
    setAreaId('');
    if (id)
      get<Place[]>(`/geography/cities/${id}/areas`)
        .then(setAreas)
        .catch((e) => setError(errorText(e)));
  }

  function clearFilters() {
    setQ('');
    setCategoryId('');
    setGovernorateId('');
    setCityId('');
    setAreaId('');
    setCities([]);
    setAreas([]);
    setVerificationStatus('');
    setOpenNow(false);
    setSort('relevance');
    setUserLocation(null);
  }

  const hasFilters = Boolean(
    q ||
    categoryId ||
    governorateId ||
    cityId ||
    areaId ||
    verificationStatus ||
    openNow ||
    userLocation
  );

  return (
    <div className="space-y-6">
      {/* Top Smart Search Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="search"
              maxLength={100}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث باسم المطعم، الصيدلية، النشاط أو العنوان..."
              className={input + ' ps-10'}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                userLocation && sort === 'distance' ? setSort('relevance') : requestLocation(true)
              }
              disabled={locating}
              className={cn(sort === 'distance' && userLocation ? btn : btnSoft)}
            >
              <Navigation className={cn('h-4 w-4', locating && 'animate-spin')} aria-hidden />
              {locating ? 'جاري تحديد موقعك...' : 'الأقرب لي'}
            </button>

            <button
              type="button"
              onClick={() => setOpenNow((v) => !v)}
              className={cn(openNow ? btn : btnGhost)}
            >
              <Clock className="h-4 w-4" aria-hidden />
              مفتوح الآن
            </button>

            <button
              type="button"
              onClick={() => setVerificationStatus((v) => (v === 'verified' ? '' : 'verified'))}
              className={cn(verificationStatus === 'verified' ? btn : btnGhost)}
            >
              <BadgeCheck className="h-4 w-4" aria-hidden />
              موثّق فقط
            </button>
          </div>
        </div>

        {userLocation && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-primary/8 px-3 py-2 text-xs font-semibold text-primary">
            <span className="flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5" aria-hidden />
              مفعل حالياً: عرض المسافة والترتيب حسب موقعك الحالي
            </span>
            <button
              type="button"
              onClick={() => {
                setUserLocation(null);
                if (sort === 'distance') setSort('relevance');
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 hover:bg-primary/15"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              إلغاء الموقع
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* Sidebar Filters */}
        <aside className="h-fit space-y-3 rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-20">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">فلاتر البحث</h2>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" aria-hidden />
                إعادة ضبط
              </button>
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-muted">الفئة</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={input}
            >
              <option value="">كل الفئات</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-muted">المحافظة</label>
            <select
              value={governorateId}
              onChange={(e) => onGovernorate(e.target.value)}
              className={input}
            >
              <option value="">كل المحافظات</option>
              {governorates.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-muted">المدينة</label>
            <select
              value={cityId}
              onChange={(e) => onCity(e.target.value)}
              disabled={!governorateId}
              className={input}
            >
              <option value="">كل المدن</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-muted">المنطقة</label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              disabled={!cityId}
              className={input}
            >
              <option value="">كل المناطق</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-muted">حالة الاعتماد</label>
            <select
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
              className={input}
            >
              <option value="">كل حالات الاعتماد</option>
              {Object.entries(verificationLabel).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-muted">الترتيب</label>
            <select
              value={sort}
              onChange={(e) => {
                const nextSort = e.target.value as SortKey;
                if (nextSort === 'distance' && !userLocation) {
                  requestLocation(true);
                } else {
                  setSort(nextSort);
                }
              }}
              className={input}
              aria-label="الترتيب"
            >
              {sorts.map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* Results */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-extrabold">
              {results ? `${results.length} نتيجة` : 'البحث'}
            </h1>
            <div className="flex gap-2">
              <button
                type="button"
                className={view === 'list' ? btn : btnGhost}
                onClick={() => setView('list')}
              >
                <List className="h-4 w-4" aria-hidden /> قائمة
              </button>
              <button
                type="button"
                className={view === 'map' ? btn : btnGhost}
                onClick={() => setView('map')}
              >
                <MapIcon className="h-4 w-4" aria-hidden /> خريطة
              </button>
            </div>
          </div>

          {error && <ErrorBox message={error} />}
          {!results && !error && <Skeletons count={4} />}
          {results?.length === 0 && (
            <EmptyState
              icon={SearchX}
              title="مفيش نتائج مطابقة"
              hint="جرب تغيّر كلمة البحث أو تشيل فلتر مفتوح الآن أو الفلاتر التانية."
            />
          )}
          {results &&
            results.length > 0 &&
            (view === 'map' ? (
              <BranchMap branches={results} userLocation={userLocation} />
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {results.map((b) => {
                  const computedDist =
                    b.distanceKm ??
                    (userLocation
                      ? haversineKm(
                          userLocation.lat,
                          userLocation.lng,
                          Number(b.latitude),
                          Number(b.longitude)
                        )
                      : null);
                  return <BranchCard key={b.id} branch={b} distanceKm={computedDist} />;
                })}
              </div>
            ))}
        </section>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<Skeletons count={4} />}>
      <SearchView />
    </Suspense>
  );
}
