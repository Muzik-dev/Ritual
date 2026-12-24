import { toKey } from './date';
import { clampSleepHours } from './sleep';
import type { SleepTrackerState } from './types';

/**
 * Automatic sleep tracking rules:
 * - The bedtime chosen in onboarding is the anchor: only inactivity inside
 *   the night window after it counts as sleep (daytime rest is ignored).
 * - If the phone stays unused for 2 h 30 min after bedtime, the user is
 *   considered asleep; the timer starts retroactively from when the phone was
 *   last put down (or from bedtime, whichever is later).
 * - A short screen-on stretch during the night (up to 10 minutes) does not
 *   reset the timer. Staying active longer than that ends the session and
 *   saves the night to the sleep log.
 *
 * There is no true background execution in plain Expo/Expo Go, so the timer
 * is timestamp-based: AppState transitions and a lightweight active-use check
 * reconcile it whenever the app runs.
 */
export const DEFAULT_BEDTIME = '23:00';
export const DEFAULT_BEDTIME_MINUTES = 23 * 60;
export const BEDTIME_STEP_MINUTES = 15;
export const BEDTIME_PRESETS = [
  '21:00',
  '22:00',
  '23:00',
  '00:00',
  '01:00',
] as const;

export const SLEEP_AWAY_THRESHOLD_MINUTES = 150; // 2 ч 30 мин
export const SLEEP_ACTIVE_BUFFER_MINUTES = 10;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
export const SLEEP_AWAY_THRESHOLD_MS =
  SLEEP_AWAY_THRESHOLD_MINUTES * MINUTE_MS;
export const SLEEP_ACTIVE_BUFFER_MS = SLEEP_ACTIVE_BUFFER_MINUTES * MINUTE_MS;
/** Night window after the bedtime anchor; keeps daytime naps out. */
const SLEEP_WINDOW_MS = 12 * HOUR_MS;
/** Falling asleep later than this after bedtime no longer counts. */
const SLEEP_LATEST_START_MS = 8 * HOUR_MS;

export function parseBedtime(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatBedtime(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function normalizeBedtime(value: unknown): string {
  const parsed = parseBedtime(value);
  return parsed == null ? DEFAULT_BEDTIME : formatBedtime(parsed);
}

export function stepBedtime(minutes: number, delta: number): number {
  return (((minutes + delta) % 1440) + 1440) % 1440;
}

/** Local "HH:MM" clock label for a timestamp. */
export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  return formatBedtime(date.getHours() * 60 + date.getMinutes());
}

/** 150 → «2 ч 30 мин», 120 → «2 ч», 45 → «45 мин». */
export function formatMinutesLabel(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} мин`;
  if (mins === 0) return `${hours} ч`;
  return `${hours} ч ${mins} мин`;
}

/**
 * The most recent local occurrence of the bedtime at or before `timestamp`.
 * Handles bedtimes after midnight (e.g. 01:00) and DST changes.
 */
export function bedtimeAnchor(timestamp: number, bedtimeMinutes: number): number {
  const date = new Date(timestamp);
  const anchor = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    bedtimeMinutes,
    0,
    0,
  );
  if (anchor.getTime() > timestamp) {
    anchor.setDate(anchor.getDate() - 1);
  }
  return anchor.getTime();
}

export interface SleepLogUpdate {
  dateKey: string;
  hours: number;
  auto: true;
}

export interface SleepTrackingUpdate {
  tracker: SleepTrackerState;
  log?: SleepLogUpdate;
}

export function createSleepTrackerState(): SleepTrackerState {
  return { awaySince: null, sessionStart: null, activeSince: null };
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : null;
}

export function normalizeSleepTracker(raw: unknown): SleepTrackerState {
  if (!raw || typeof raw !== 'object') return createSleepTrackerState();
  const data = raw as Partial<SleepTrackerState>;
  const awaySince = finiteOrNull(data.awaySince);
  const sessionStart = finiteOrNull(data.sessionStart);
  const activeSince = finiteOrNull(data.activeSince);
  if (sessionStart == null) {
    return { awaySince, sessionStart: null, activeSince: null };
  }
  return { awaySince, sessionStart, activeSince };
}

/** App went to background / screen turned off. */
export function handleSleepBackground(
  tracker: SleepTrackerState,
  now: number,
): SleepTrackerState {
  if (tracker.sessionStart != null) {
    if (tracker.awaySince != null && tracker.activeSince == null) {
      return tracker;
    }
    return { ...tracker, awaySince: now, activeSince: null };
  }
  if (tracker.awaySince != null) return tracker;
  return { ...tracker, awaySince: now, activeSince: null };
}

/**
 * App came to the foreground (or was just launched with `freshLaunch`).
 * - An existing night session keeps running; screen-on time starts now.
 * - Without a session, a long enough inactivity gap inside the night window
 *   starts one retroactively from when the phone was put down.
 */
export function handleSleepAppActive(
  tracker: SleepTrackerState,
  now: number,
  bedtime: string,
  freshLaunch = false,
): SleepTrackingUpdate {
  const bedtimeMinutes = parseBedtime(bedtime) ?? DEFAULT_BEDTIME_MINUTES;

  if (tracker.sessionStart != null) {
    if (!freshLaunch && tracker.awaySince == null) {
      if (tracker.activeSince != null) return { tracker };
      return { tracker: { ...tracker, activeSince: now } };
    }
    return { tracker: { ...tracker, awaySince: null, activeSince: now } };
  }

  const awaySince = tracker.awaySince;
  if (awaySince == null) return { tracker };

  const anchor = bedtimeAnchor(now, bedtimeMinutes);
  const windowEnd = anchor + SLEEP_WINDOW_MS;
  const quietStart = Math.max(awaySince, anchor);
  const qualifies =
    // A gap longer than the night window means the app simply was not opened
    // for more than a day — that is not evidence of one night of sleep.
    now - awaySince <= SLEEP_WINDOW_MS &&
    now <= windowEnd &&
    quietStart <= anchor + SLEEP_LATEST_START_MS &&
    now - quietStart >= SLEEP_AWAY_THRESHOLD_MS;

  if (qualifies) {
    return {
      tracker: {
        awaySince: null,
        sessionStart: quietStart,
        activeSince: now,
      },
    };
  }

  return {
    tracker: { awaySince: null, sessionStart: null, activeSince: null },
  };
}

/**
 * While a night session runs, checks the current screen-on stretch. Up to
 * 10 minutes of active use is forgiven (checking the time at night). Once the
 * stretch exceeds the buffer, sleep ends at the moment the phone was picked
 * up and the night is logged if it was long enough.
 */
export function handleSleepActiveCheck(
  tracker: SleepTrackerState,
  now: number,
): SleepTrackingUpdate {
  const start = tracker.sessionStart;
  const activeSince = tracker.activeSince;
  if (start == null || activeSince == null) return { tracker };
  if (now - activeSince <= SLEEP_ACTIVE_BUFFER_MS) return { tracker };

  const next = createSleepTrackerState();
  const duration = activeSince - start;
  if (activeSince > start && duration >= SLEEP_AWAY_THRESHOLD_MS) {
    return {
      tracker: next,
      log: {
        dateKey: toKey(new Date(activeSince)),
        hours: clampSleepHours(duration / HOUR_MS),
        auto: true,
      },
    };
  }
  return { tracker: next };
}
