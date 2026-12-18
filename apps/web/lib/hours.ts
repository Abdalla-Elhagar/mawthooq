const DAYS_AR: Array<[RegExp, number]> = [
  [/الأحد|الاحد|sun/i, 0],
  [/الإثنين|الاثنين|mon/i, 1],
  [/الثلاثاء|tue/i, 2],
  [/الأربعاء|الاربعاء|wed/i, 3],
  [/الخميس|thu/i, 4],
  [/الجمعة|fri/i, 5],
  [/السبت|sat/i, 6],
];

export type OpenStatus = {
  isOpen: boolean | null;
  label: string;
  detail?: string;
};

function getCairoNow(date = new Date()): { day: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Sat";
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "12") % 24;
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: dayMap[weekday] ?? 0, minutes: hour * 60 + minute };
  } catch {
    return { day: date.getDay(), minutes: date.getHours() * 60 + date.getMinutes() };
  }
}

function parseTimeToken(raw: string): number | null {
  const s = raw.trim();
  if (/منتصف الليل|midnight/i.test(s)) return 24 * 60;
  if (/ظهرًا|ظهراً|ظهرا|noon/i.test(s) && !/\d/.test(s)) return 12 * 60;

  const m = s.match(
    /(\d{1,2})(?::(\d{2}))?\s*(ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm|منتصف الليل)?/i,
  );
  if (!m) return null;

  let h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  const period = (m[3] ?? "").toLowerCase();

  if (h > 24 || min > 59) return null;

  if (/منتصف الليل/.test(period) && h === 12) return 24 * 60;
  if (/ص|صباح|am/.test(period)) {
    if (h === 12) h = 0;
  } else if (/م|مساء|ع|عصر|pm/.test(period)) {
    if (h < 12) h += 12;
  }
  return h * 60 + min;
}

function formatMinutesAr(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const suffix = h24 < 12 ? "ص" : "م";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function matchesDay(segment: string, day: number): boolean {
  if (/يوميًا|يومياً|يوميا|daily|كل يوم/i.test(segment)) return true;

  const found: Array<{ idx: number; day: number }> = [];
  for (const [re, d] of DAYS_AR) {
    const match = segment.match(re);
    if (match && match.index !== undefined) {
      found.push({ idx: match.index, day: d });
    }
  }
  if (found.length === 0) return true;
  found.sort((a, b) => a.idx - b.idx);

  if (found.length >= 2 && /إلى|الى|حتى|-|to/i.test(segment)) {
    const start = found[0].day;
    const end = found[1].day;
    if (start <= end) return day >= start && day <= end;
    return day >= start || day <= end;
  }
  return found.some((f) => f.day === day);
}

export function getOpenStatus(openingHours?: string | null, apiHint?: boolean | null): OpenStatus {
  if (!openingHours || !openingHours.trim()) {
    if (apiHint === true) return { isOpen: true, label: "مفتوح الآن" };
    if (apiHint === false) return { isOpen: false, label: "مغلق الآن" };
    return { isOpen: null, label: "مواعيد غير محددة" };
  }

  const text = openingHours.trim();
  if (/24\s*ساعة|24\/7|طوال اليوم|always open/i.test(text)) {
    return { isOpen: true, label: "مفتوح 24 ساعة" };
  }
  if (/^مغلق$|^closed$/i.test(text)) {
    return { isOpen: false, label: "مغلق الآن" };
  }

  const { day, minutes } = getCairoNow();
  const segments = text
    .split(/[،,\n;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let fallbackClose: number | null = null;

  for (const seg of segments) {
    const rangeMatch = seg.match(
      /(?:من\s+)?(\d{1,2}(?::\d{2})?(?:\s*(?:ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm))?)\s*(?:إلى|الى|حتى|-|–|to)\s*(\d{1,2}(?::\d{2})?(?:\s*(?:ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm|منتصف الليل))?|منتصف الليل)/i,
    );
    if (rangeMatch) {
      const openMin = parseTimeToken(rangeMatch[1]);
      const closeMin = parseTimeToken(rangeMatch[2]);
      if (openMin !== null && closeMin !== null) {
        fallbackClose ??= closeMin;
        if (matchesDay(seg, day)) {
          const isOpen = closeMin > openMin ? minutes >= openMin && minutes < closeMin : minutes >= openMin || minutes < closeMin;
          return isOpen
            ? { isOpen: true, label: "مفتوح الآن", detail: `يغلق ${formatMinutesAr(closeMin)}` }
            : { isOpen: false, label: "مغلق الآن", detail: `يفتح ${formatMinutesAr(openMin)}` };
        }
      }
    } else if (matchesDay(seg, day)) {
      const singleMatch = seg.match(
        /من\s+(\d{1,2}(?::\d{2})?\s*(?:ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm)?)/i,
      );
      if (singleMatch) {
        const openMin = parseTimeToken(singleMatch[1]);
        const closeMin = fallbackClose ?? 22 * 60;
        if (openMin !== null) {
          const isOpen = closeMin > openMin ? minutes >= openMin && minutes < closeMin : minutes >= openMin || minutes < closeMin;
          return isOpen
            ? { isOpen: true, label: "مفتوح الآن", detail: `يغلق ${formatMinutesAr(closeMin)}` }
            : { isOpen: false, label: "مغلق الآن", detail: `يفتح ${formatMinutesAr(openMin)}` };
        }
      }
    }
  }

  if (apiHint === true) return { isOpen: true, label: "مفتوح الآن" };
  if (apiHint === false) return { isOpen: false, label: "مغلق الآن" };
  return { isOpen: null, label: "مواعيد غير محددة" };
}

export function formatDistance(km?: number | null): string | null {
  if (km === undefined || km === null || Number.isNaN(km)) return null;
  if (km < 1) return `${Math.max(50, Math.round(km * 1000))} م`;
  return `${km.toFixed(1)} كم`;
}

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(bLat - aLat) / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return 12_742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
