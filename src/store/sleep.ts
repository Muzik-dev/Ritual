import {
  WEEKDAY_SHORT,
  addDaysKey,
  formatDateShort,
  fromKey,
  pluralRu,
  startOfWeek,
  toKey,
  todayKey,
} from './date';
import type { SleepLogs } from './types';

export const SLEEP_STEP = 0.5;
export const SLEEP_MIN_HOURS = 3;
export const SLEEP_MAX_HOURS = 14;
export const SLEEP_PRESETS = [5, 6, 7, 8, 9, 10] as const;
export const HEALTHY_SLEEP_HOURS = 7;

export interface SleepLevelMeta {
  level: number;
  /** Exclusive upper bound; `Infinity` for the last level. */
  maxHours: number;
  label: string;
  /** Compact range for legends, e.g. "6–7". */
  short: string;
  /** Human range for captions, e.g. "6–7 ч". */
  range: string;
}

/**
 * Heat scale thresholds:
 * below 6 h is red, 6–9 h moves from deep green to light green,
 * and 9+ hours is amber (plenty of sleep).
 */
export const SLEEP_LEVELS: SleepLevelMeta[] = [
  { level: 1, maxHours: 6, label: 'Мало', short: '<6', range: 'до 6 ч' },
  { level: 2, maxHours: 7, label: 'Маловато', short: '6–7', range: '6–7 ч' },
  { level: 3, maxHours: 8, label: 'Норма', short: '7–8', range: '7–8 ч' },
  { level: 4, maxHours: 9, label: 'Хорошо', short: '8–9', range: '8–9 ч' },
  {
    level: 5,
    maxHours: Infinity,
    label: 'Много сна',
    short: '9+',
    range: '9+ ч',
  },
];

export type SleepLevel = 0 | 1 | 2 | 3 | 4 | 5;

export function sleepLevel(hours: number | null | undefined): SleepLevel {
  if (hours == null || !Number.isFinite(hours) || hours <= 0) return 0;
  if (hours < 6) return 1;
  if (hours < 7) return 2;
  if (hours < 8) return 3;
  if (hours < 9) return 4;
  return 5;
}

export function sleepLevelMeta(
  hours: number | null | undefined,
): SleepLevelMeta | null {
  const level = sleepLevel(hours);
  return level === 0 ? null : SLEEP_LEVELS[level - 1];
}

export function sleepQuality(hours: number | null | undefined): string {
  return sleepLevelMeta(hours)?.label ?? 'Нет отметки';
}

/** 7+ hours counts as a healthy night. */
export function isHealthySleep(hours: number | null | undefined): boolean {
  return sleepLevel(hours) >= 3;
}

export function clampSleepHours(hours: number): number {
  const snapped = Math.round(hours / SLEEP_STEP) * SLEEP_STEP;
  return Math.min(SLEEP_MAX_HOURS, Math.max(SLEEP_MIN_HOURS, snapped));
}

/** 7 → «7», 7.5 → «7,5» (hours without unit). */
export function formatSleepValue(hours: number): string {
  const rounded = Math.round(hours * 2) / 2;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1).replace('.', ',');
}

/** 7.25 → «7,3», 8 → «8»: averages keep one decimal only when needed. */
export function formatSleepAverage(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1).replace('.', ',');
}

/** Compact duration: 7.5 → «7ч30м», 8 → «8ч», 0.5 → «30м». */
export function formatSleepDuration(hours: number): string {
  const totalMinutes = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}м`;
  if (m === 0) return `${h}ч`;
  return `${h}ч${String(m).padStart(2, '0')}м`;
}

export function sleepWord(n: number): string {
  return pluralRu(n, 'ночь', 'ночи', 'ночей');
}

export function normalizeSleepLogs(raw: unknown): SleepLogs {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const logs: SleepLogs = {};
  for (const [dateKey, value] of Object.entries(
    raw as Record<string, unknown>,
  )) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      continue;
    }
    logs[dateKey] = clampSleepHours(value);
  }
  return logs;
}

export interface SleepStats {
  todayHours: number | null;
  avg7: number | null;
  avg30: number | null;
  /** Logged nights within the last 7 / 30 days. */
  nights7: number;
  nights30: number;
  /** Nights with 7+ hours within the last 7 days. */
  healthy7: number;
  /** Consecutive healthy nights ending today (or yesterday if today is open). */
  streak: number;
  loggedTotal: number;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function loggedOn(logs: SleepLogs, dateKey: string): number | null {
  const value = logs[dateKey];
  return typeof value === 'number' && value > 0 ? value : null;
}

export function sleepStats(
  logs: SleepLogs,
  today: string = todayKey(),
): SleepStats {
  const last7: number[] = [];
  const last30: number[] = [];

  for (let offset = 0; offset < 30; offset += 1) {
    const value = loggedOn(logs, addDaysKey(today, -offset));
    if (value == null) continue;
    last30.push(value);
    if (offset < 7) last7.push(value);
  }

  let streak = 0;
  let cursor =
    loggedOn(logs, today) == null ? addDaysKey(today, -1) : today;
  let guard = 0;
  while (guard < 3650) {
    const value = loggedOn(logs, cursor);
    if (value == null || !isHealthySleep(value)) break;
    streak += 1;
    cursor = addDaysKey(cursor, -1);
    guard += 1;
  }

  return {
    todayHours: loggedOn(logs, today),
    avg7: average(last7),
    avg30: average(last30),
    nights7: last7.length,
    nights30: last30.length,
    healthy7: last7.filter(isHealthySleep).length,
    streak,
    loggedTotal: Object.values(logs).filter((value) => value > 0).length,
  };
}

// --- Yearly sleep map ---------------------------------------------------------

export interface SleepMapCell {
  dateKey: string;
  /** 0 = Monday … 6 = Sunday. */
  dayIndex: number;
  hours: number | null;
  level: SleepLevel;
  future: boolean;
  isToday: boolean;
  /** False for the padding days of the first / last week of the year. */
  inYear: boolean;
}

/** Calendar years that have at least one sleep entry, oldest first. */
export function sleepLogYears(logs: SleepLogs): number[] {
  const years = new Set<number>();
  for (const dateKey of Object.keys(logs)) {
    const year = Number(dateKey.slice(0, 4));
    if (Number.isInteger(year) && year > 2000) years.add(year);
  }
  return [...years].sort((a, b) => a - b);
}

/**
 * Columns of weeks (Monday → Sunday) covering the whole calendar year.
 * Columns are ordered oldest → newest, just like a GitHub heatmap.
 */
export function sleepYearWeeks(
  year: number,
  logs: SleepLogs,
  today: string = todayKey(),
): SleepMapCell[][] {
  const firstKey = `${year}-01-01`;
  const lastKey = `${year}-12-31`;
  const gridStart = toKey(startOfWeek(fromKey(firstKey)));
  const gridEnd = addDaysKey(toKey(startOfWeek(fromKey(lastKey))), 6);

  const weeks: SleepMapCell[][] = [];
  let cursor = gridStart;
  let guard = 0;
  while (cursor <= gridEnd && guard < 60) {
    const week: SleepMapCell[] = [];
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      const dateKey = addDaysKey(cursor, dayIndex);
      const inYear = dateKey >= firstKey && dateKey <= lastKey;
      const future = dateKey > today;
      const hours = inYear && !future ? loggedOn(logs, dateKey) : null;
      week.push({
        dateKey,
        dayIndex,
        hours,
        level: sleepLevel(hours),
        future,
        isToday: dateKey === today,
        inYear,
      });
    }
    weeks.push(week);
    cursor = addDaysKey(cursor, 7);
    guard += 1;
  }
  return weeks;
}

export interface SleepYearStats {
  year: number;
  nights: number;
  avgHours: number | null;
  totalHours: number;
  /** Estimated share of sleepers this year's average ranks above (1–99). */
  topPercent: number | null;
}

/**
 * Heuristic percentile across sleepers: an average around 7 h sits in the
 * middle, 8 h lands near the top 17%, and under 5 h closes the list.
 */
export function sleepTopPercent(avgHours: number | null): number | null {
  if (avgHours == null || !Number.isFinite(avgHours) || avgHours <= 0) {
    return null;
  }
  const z = (avgHours - 7) / 1.05;
  const cdf = 1 / (1 + Math.exp(-1.702 * z));
  return Math.min(99, Math.max(1, Math.round((1 - cdf) * 100)));
}

export function sleepYearStats(
  logs: SleepLogs,
  year: number,
  today: string = todayKey(),
): SleepYearStats {
  const prefix = `${year}-`;
  let nights = 0;
  let totalHours = 0;
  for (const [dateKey, hours] of Object.entries(logs)) {
    if (!dateKey.startsWith(prefix) || dateKey > today) continue;
    if (typeof hours !== 'number' || !Number.isFinite(hours) || hours <= 0) {
      continue;
    }
    nights += 1;
    totalHours += hours;
  }
  const avgHours = nights > 0 ? totalHours / nights : null;
  return {
    year,
    nights,
    avgHours,
    totalHours,
    topPercent: sleepTopPercent(avgHours),
  };
}

export function sleepCellLabel(cell: SleepMapCell): string {
  const date = `${WEEKDAY_SHORT[cell.dayIndex]}, ${formatDateShort(
    cell.dateKey,
  )}`;
  if (cell.future) return `${date}: будущий день`;
  if (cell.hours == null) return `${date}: нет отметки сна`;
  return `${date}: ${formatSleepValue(cell.hours)} ч, ${sleepQuality(
    cell.hours,
  )}`;
}
