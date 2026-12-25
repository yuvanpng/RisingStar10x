import type { YogaLogItem } from '../types';

export interface YogaWeekSummary {
  weekStartIso: string; // Monday YYYY-MM-DD
  weekEndIso: string;   // Sunday YYYY-MM-DD
  weekLabel: string;    // e.g. "3rd Week of Dec 2026"
  dateRangeLabel: string; // e.g. "Dec 14 – Dec 20, 2026"
  fullWeekDisplay: string; // e.g. "3rd Week of Dec 2026 (Dec 14 – Dec 20, 2026)"
  completedDays: number;
  eligible: boolean; // >= 6 days (1 miss allowed in Mon-Sun week)
  latestCompletedAt: string;
}

export const YOGA_WEEK_REQUIRED_DAYS = 6; // Monday-Sunday (7 days), 1 day miss allowed

function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function ordinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

export function getMondayOfWeek(isoDate: string): Date {
  const date = parseLocalDate(isoDate);
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diffToMonday);
  return date;
}

export interface WeekDayEntry {
  sessionDate: string;
  weekdayName: string;
  weekdayNumber: number; // 1 = Mon .. 7 = Sun
}

/** Returns each day in the current week from Monday up to todayIso (newest first). */
export function getCurrentWeekDaysUpToDate(todayIso?: string): WeekDayEntry[] {
  const referenceIso = todayIso || toIsoDate(new Date());
  const end = parseLocalDate(referenceIso);
  const cursor = getMondayOfWeek(referenceIso);
  const days: WeekDayEntry[] = [];

  while (cursor <= end) {
    const jsDay = cursor.getDay();
    days.push({
      sessionDate: toIsoDate(cursor),
      weekdayName: cursor.toLocaleDateString('en-US', { weekday: 'long' }),
      weekdayNumber: jsDay === 0 ? 7 : jsDay
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return days.reverse();
}

export function buildWeekMetadata(weekStart: Date): {
  weekStartIso: string;
  weekEndIso: string;
  weekLabel: string;
  dateRangeLabel: string;
  fullWeekDisplay: string;
} {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  // Use Thursday of the week for month/year ownership
  const thursday = new Date(weekStart);
  thursday.setDate(weekStart.getDate() + 3);
  const weekOfMonth = Math.ceil(thursday.getDate() / 7);
  const monthShort = thursday.toLocaleDateString('en-US', { month: 'short' });
  const year = thursday.getFullYear();
  const weekLabel = `${ordinal(weekOfMonth)} Week of ${monthShort} ${year}`;

  const startStr = weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endStr =
    weekStart.getFullYear() === weekEnd.getFullYear()
      ? weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const startWithYear =
    weekStart.getFullYear() === weekEnd.getFullYear()
      ? startStr
      : weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const dateRangeLabel = `${startWithYear} – ${endStr}`;
  return {
    weekStartIso: toIsoDate(weekStart),
    weekEndIso: toIsoDate(weekEnd),
    weekLabel,
    dateRangeLabel,
    fullWeekDisplay: `${weekLabel} (${dateRangeLabel})`
  };
}

export function summarizeYogaWeeks(logs: YogaLogItem[], todayIso?: string): {
  currentWeek: YogaWeekSummary;
  earnedWeeks: YogaWeekSummary[];
} {
  const grouped = new Map<string, { weekStart: Date; dates: Set<string>; latestCompletedAt: string }>();

  for (const log of logs) {
    if (log.status !== 'COMPLETED') continue;
    const monday = getMondayOfWeek(log.sessionDate);
    const key = toIsoDate(monday);
    let entry = grouped.get(key);
    if (!entry) {
      entry = {
        weekStart: monday,
        dates: new Set<string>(),
        latestCompletedAt: log.completedAt || log.sessionDate
      };
      grouped.set(key, entry);
    }
    entry.dates.add(log.sessionDate);
    const candidateTime = log.completedAt || log.sessionDate;
    if (candidateTime > entry.latestCompletedAt) {
      entry.latestCompletedAt = candidateTime;
    }
  }

  const allWeeks: YogaWeekSummary[] = Array.from(grouped.values())
    .map((entry) => {
      const meta = buildWeekMetadata(entry.weekStart);
      const completedDays = entry.dates.size;
      return {
        ...meta,
        completedDays,
        eligible: completedDays >= YOGA_WEEK_REQUIRED_DAYS,
        latestCompletedAt: entry.latestCompletedAt
      };
    })
    .sort((a, b) => b.weekStartIso.localeCompare(a.weekStartIso));

  const earnedWeeks = allWeeks.filter((w) => w.eligible);

  const referenceIso = todayIso || toIsoDate(new Date());
  const currentMonday = getMondayOfWeek(referenceIso);
  const currentMondayIso = toIsoDate(currentMonday);
  const existingCurrent = allWeeks.find((w) => w.weekStartIso === currentMondayIso);

  const currentWeek: YogaWeekSummary = existingCurrent || {
    ...buildWeekMetadata(currentMonday),
    completedDays: 0,
    eligible: false,
    latestCompletedAt: referenceIso
  };

  return { currentWeek, earnedWeeks };
}
