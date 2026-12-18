const DAYS_AR: Array<[RegExp, number]> = [
  [/الأحد|الاحد|sun/i, 0],
  [/الإثنين|الاثنين|mon/i, 1],
  [/الثلاثاء|tue/i, 2],
  [/الأربعاء|الاربعاء|wed/i, 3],
  [/الخميس|thu/i, 4],
  [/الجمعة|fri/i, 5],
  [/السبت|sat/i, 6],
];

function getCairoNow(date = new Date()): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Sat';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { day: dayMap[weekday] ?? 0, minutes: hour * 60 + minute };
}

function parseTimeToken(raw: string): number | null {
  const s = raw.trim();
  if (/منتصف الليل|midnight/i.test(s)) return 24 * 60;
  if (/ظهرًا|ظهراً|ظهرا|noon/i.test(s) && !/\d/.test(s)) return 12 * 60;

  const m = s.match(/(\d{1,2})(?::(\d{2}))?\s*(ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm|منتصف الليل)?/i);
  if (!m) return null;

  let h = Number(m[1]);
  const min = Number(m[2] ?? '0');
  const period = (m[3] ?? '').toLowerCase();

  if (h > 24 || min > 59) return null;

  if (/منتصف الليل/.test(period) && h === 12) return 24 * 60;
  if (/ص|صباح|am/.test(period)) {
    if (h === 12) h = 0;
  } else if (/م|مساء|ع|عصر|pm/.test(period)) {
    if (h < 12) h += 12;
  } else if (/ظ|ظهر/.test(period)) {
    if (h < 12 && h !== 12) h += 0; // 12 ظهرًا = 12
  }
  return h * 60 + min;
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

export function isBranchOpenNow(openingHours: string | null | undefined, now = new Date()): boolean | null {
  if (!openingHours || !openingHours.trim()) return null;
  const text = openingHours.trim();
  if (/24\s*ساعة|24\/7|طوال اليوم|always open/i.test(text)) return true;
  if (/^مغلق$|^closed$/i.test(text)) return false;

  const { day, minutes } = getCairoNow(now);
  const segments = text.split(/[،,\n;|]+/).map((s) => s.trim()).filter(Boolean);

  let fallbackClose: number | null = null;

  for (const seg of segments) {
    const rangeMatch = seg.match(/(?:من\s+)?(\d{1,2}(?::\d{2})?(?:\s*(?:ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm))?)\s*(?:إلى|الى|حتى|-|–|to)\s*(\d{1,2}(?::\d{2})?(?:\s*(?:ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm|منتصف الليل))?|منتصف الليل)/i);
    if (rangeMatch) {
      const openMin = parseTimeToken(rangeMatch[1]);
      const closeMin = parseTimeToken(rangeMatch[2]);
      if (openMin !== null && closeMin !== null) {
        fallbackClose ??= closeMin;
        if (matchesDay(seg, day)) {
          if (closeMin > openMin) {
            return minutes >= openMin && minutes < closeMin;
          }
          // يمتد لبعد منتصف الليل (مثلاً 12 ظهرًا حتى 2 صباحًا)
          return minutes >= openMin || minutes < closeMin;
        }
      }
    } else if (matchesDay(seg, day)) {
      const singleMatch = seg.match(/من\s+(\d{1,2}(?::\d{2})?\s*(?:ص|صباحًا|صباحاً|صباحا|am|ظ|ظهرًا|ظهراً|ظهرا|ع|عصرًا|عصراً|عصرا|م|مساءً|مساءا|مساء|pm)?)/i);
      if (singleMatch) {
        const openMin = parseTimeToken(singleMatch[1]);
        const closeMin = fallbackClose ?? 22 * 60;
        if (openMin !== null) {
          return closeMin > openMin ? minutes >= openMin && minutes < closeMin : minutes >= openMin || minutes < closeMin;
        }
      }
    }
  }

  return null;
}
