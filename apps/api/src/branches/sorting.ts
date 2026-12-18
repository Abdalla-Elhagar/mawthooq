export type Sortable = {
  id: string;
  nameAr: string;
  nameEn: string;
  latitude: number;
  longitude: number;
  ratings: number[];
};

export type MemorySort = 'relevance' | 'community_rating' | 'distance' | 'most_reviewed';

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(bLat - aLat) / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return 12_742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** يرجع الـ ids مرتبة. المدخل جاي بترتيب الأحدث أولاً، وsort في JS مستقر فالتعادل يفضل بالأحدث. */
export function sortIds(
  items: Sortable[],
  sort: MemorySort,
  opts: { q?: string; lat?: number; lng?: number },
): string[] {
  const avg = (r: number[]) => (r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0);
  const q = opts.q?.toLowerCase();
  const rank = (b: Sortable): number => {
    switch (sort) {
      case 'community_rating':
        return -avg(b.ratings);
      case 'most_reviewed':
        return -b.ratings.length;
      case 'distance':
        return distanceKm(opts.lat ?? 0, opts.lng ?? 0, b.latitude, b.longitude);
      case 'relevance': {
        if (!q) return 0;
        const names = [b.nameAr.toLowerCase(), b.nameEn.toLowerCase()];
        if (names.includes(q)) return 0;
        if (names.some((n) => n.startsWith(q))) return 1;
        return names.some((n) => n.includes(q)) ? 2 : 3;
      }
    }
  };
  return items
    .map((b) => ({ id: b.id, key: rank(b) }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.id);
}
