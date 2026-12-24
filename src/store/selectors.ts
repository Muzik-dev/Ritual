import type { Completions, Habit } from './types';
import {
  addDaysKey,
  getDayIndexFromKey,
  todayKey,
} from './date';

/**
 * A regular habit streak survives up to two missed scheduled days in a row.
 * On the third miss in a row the streak breaks.
 */
export const STREAK_GRACE_DAYS = 2;

/** Whether a habit is scheduled on a date and already existed on that date. */
export function isActiveOn(habit: Habit, dateKey: string): boolean {
  if (habit.createdAt > dateKey) return false;
  if (habit.archivedAt && habit.archivedAt <= dateKey) return false;
  return habit.days.includes(getDayIndexFromKey(dateKey));
}

export function getCount(
  completions: Completions,
  habitId: string,
  dateKey: string,
): number {
  return completions[habitId]?.[dateKey] ?? 0;
}

export function isQuitHabit(habit: Habit): boolean {
  return habit.type === 'quit';
}

/** Quit habit: true when the user confirmed a slip («Ну всё») on that date. */
export function isResetOn(habit: Habit, dateKey: string): boolean {
  return (
    habit.type === 'quit' && (habit.resetDates?.includes(dateKey) ?? false)
  );
}

/**
 * Whether a habit is fulfilled on a date.
 * Quit («злая») habits are automatic: every scheduled day is held unless the
 * user explicitly pressed «Ну всё» on it.
 */
export function isDoneOn(
  habit: Habit,
  completions: Completions,
  dateKey: string,
): boolean {
  if (habit.type === 'quit') {
    return dateKey <= todayKey() && !isResetOn(habit, dateKey);
  }
  return getCount(completions, habit.id, dateKey) >= habit.target;
}

/** Count-based check for regular habits; pass `dateKey` for quit habits. */
export function isDone(habit: Habit, count: number, dateKey?: string): boolean {
  if (habit.type === 'quit') {
    return dateKey ? !isResetOn(habit, dateKey) : true;
  }
  return count >= habit.target;
}

export function progressFor(habit: Habit, count: number): number {
  if (habit.target <= 0) return 0;
  return Math.max(0, Math.min(1, count / habit.target));
}

export function activeHabits(habits: Habit[]): Habit[] {
  return habits.filter((habit) => !habit.archivedAt);
}

export function archivedHabits(habits: Habit[]): Habit[] {
  return habits.filter((habit) => Boolean(habit.archivedAt));
}

/** Active & scheduled habits for a specific date, in their display order. */
export function scheduledHabitsFor(
  habits: Habit[],
  dateKey: string,
): Habit[] {
  return habits.filter((habit) => isActiveOn(habit, dateKey));
}

export interface DayStats {
  dateKey: string;
  total: number;
  completed: number;
  fraction: number;
  allDone: boolean;
}

export function dayStats(
  habits: Habit[],
  completions: Completions,
  dateKey: string,
): DayStats {
  const scheduled = scheduledHabitsFor(habits, dateKey);
  let completed = 0;
  for (const habit of scheduled) {
    if (isDoneOn(habit, completions, dateKey)) {
      completed += 1;
    }
  }
  const total = scheduled.length;
  return {
    dateKey,
    total,
    completed,
    fraction: total > 0 ? completed / total : 0,
    allDone: total > 0 && completed === total,
  };
}

/** Current streak for a quit habit: held scheduled days since the latest reset. */
function quitStreak(habit: Habit, today: string): number {
  let cursor = today;
  let streak = 0;
  let guard = 0;
  while (cursor >= habit.createdAt && guard < 5000) {
    if (isActiveOn(habit, cursor)) {
      if (isResetOn(habit, cursor)) break;
      streak += 1;
    }
    cursor = addDaysKey(cursor, -1);
    guard += 1;
  }
  return streak;
}

/**
 * Current streak.
 * - Regular habits: scheduled completed days, with up to two missed scheduled
 *   days in a row allowed; today still open is not counted as a miss yet.
 * - Quit habits: automatic held days since the last confirmed reset (a reset
 *   breaks the streak immediately). If the last reset was today the streak is 0.
 */
export function habitStreak(
  habit: Habit,
  completions: Completions,
  today: string = todayKey(),
): number {
  if (habit.type === 'quit') {
    return quitStreak(habit, today);
  }

  let cursor = today;
  // Today is still open: a pending habit does not use up the grace budget yet.
  if (isActiveOn(habit, today) && !isDoneOn(habit, completions, today)) {
    cursor = addDaysKey(today, -1);
  }

  let streak = 0;
  let missed = 0;
  let guard = 0;
  while (cursor >= habit.createdAt && guard < 5000) {
    if (isActiveOn(habit, cursor)) {
      if (isDoneOn(habit, completions, cursor)) {
        streak += 1;
        missed = 0;
      } else {
        missed += 1;
        // The run breaks here: newer done days still count as the fresh
        // streak, older history no longer extends it.
        if (missed > STREAK_GRACE_DAYS) return streak;
      }
    }
    cursor = addDaysKey(cursor, -1);
    guard += 1;
  }
  return streak;
}

export function habitBestStreak(
  habit: Habit,
  completions: Completions,
  today: string = todayKey(),
): number {
  const lastDay =
    habit.archivedAt && habit.archivedAt <= today ? habit.archivedAt : today;
  let cursor = habit.createdAt;
  let current = 0;
  let missed = 0;
  let best = 0;
  let guard = 0;

  while (cursor <= lastDay && guard < 5000) {
    if (isActiveOn(habit, cursor)) {
      if (isDoneOn(habit, completions, cursor)) {
        current += 1;
        missed = 0;
        if (current > best) best = current;
      } else if (habit.type === 'quit') {
        // A confirmed reset starts a new streak from zero on the next day.
        current = 0;
        missed = 0;
      } else {
        missed += 1;
        if (missed > STREAK_GRACE_DAYS) {
          current = 0;
          missed = 0;
        }
      }
    }
    cursor = addDaysKey(cursor, 1);
    guard += 1;
  }
  return best;
}

export interface HabitRangeStats {
  scheduled: number;
  done: number;
  rate: number;
}

/** Completion stats for a habit over scheduled days in [startKey, endKey]. */
export function habitRangeStats(
  habit: Habit,
  completions: Completions,
  startKey: string,
  endKey: string,
): HabitRangeStats {
  let cursor = startKey < habit.createdAt ? habit.createdAt : startKey;
  let scheduled = 0;
  let done = 0;
  let guard = 0;

  while (cursor <= endKey && guard < 5000) {
    if (isActiveOn(habit, cursor)) {
      scheduled += 1;
      if (isDoneOn(habit, completions, cursor)) {
        done += 1;
      }
    }
    cursor = addDaysKey(cursor, 1);
    guard += 1;
  }
  return { scheduled, done, rate: scheduled > 0 ? done / scheduled : 0 };
}

export function habitTotalDone(
  habit: Habit,
  completions: Completions,
  today: string = todayKey(),
): number {
  if (habit.type === 'quit') {
    const lastDay =
      habit.archivedAt && habit.archivedAt <= today ? habit.archivedAt : today;
    let cursor = habit.createdAt;
    let total = 0;
    let guard = 0;
    while (cursor <= lastDay && guard < 5000) {
      if (isActiveOn(habit, cursor) && !isResetOn(habit, cursor)) total += 1;
      cursor = addDaysKey(cursor, 1);
      guard += 1;
    }
    return total;
  }
  const byDate = completions[habit.id];
  if (!byDate) return 0;
  let total = 0;
  for (const [dateKey, count] of Object.entries(byDate)) {
    if (dateKey <= today && count >= habit.target) total += 1;
  }
  return total;
}

export type HabitStripState = 'done' | 'missed' | 'rest' | 'off';

export interface HabitStripDay {
  dateKey: string;
  state: HabitStripState;
  isToday: boolean;
  /**
   * Off-schedule days only: true when the chain link between the nearest
   * scheduled days is unbroken (left scheduled day done, right one done or
   * still ahead), so the white chain stays bright; a missed day dims it.
   */
  linked?: boolean;
}

/** Outcome of the closest scheduled day in one direction, or null if none. */
function scheduledOutcomeNear(
  habit: Habit,
  completions: Completions,
  fromKey: string,
  step: 1 | -1,
  limitKey: string,
): 'done' | 'missed' | null {
  let cursor = fromKey;
  let guard = 0;
  while (step < 0 ? cursor >= limitKey : cursor <= limitKey) {
    if (isActiveOn(habit, cursor)) {
      return isDoneOn(habit, completions, cursor) ? 'done' : 'missed';
    }
    cursor = addDaysKey(cursor, step);
    guard += 1;
    if (guard >= 4000) break;
  }
  return null;
}

/**
 * Last `days` calendar days ending today for the month strip under a habit
 * card:
 * - done: scheduled day fulfilled (green)
 * - missed: scheduled day skipped (red)
 * - rest: off-schedule day of an existing habit (black square with the chain)
 * - off: before the habit existed or after it was archived (neutral)
 * Only scheduled days can be red; off-schedule days never count as misses.
 */
export function habitRecentDays(
  habit: Habit,
  completions: Completions,
  today: string = todayKey(),
  days: number = 30,
): HabitStripDay[] {
  const archived = habit.archivedAt;
  const strip: HabitStripDay[] = Array.from({ length: days }, (_, index) => {
    const dateKey = addDaysKey(today, index - (days - 1));
    const exists =
      dateKey >= habit.createdAt && (!archived || dateKey < archived);
    let state: HabitStripState;
    if (isActiveOn(habit, dateKey)) {
      state = isDoneOn(habit, completions, dateKey) ? 'done' : 'missed';
    } else {
      state = exists ? 'rest' : 'off';
    }
    return {
      dateKey,
      state,
      isToday: dateKey === today,
    };
  });

  return strip.map((day) => {
    if (day.state !== 'rest') return day;
    const left = scheduledOutcomeNear(
      habit,
      completions,
      addDaysKey(day.dateKey, -1),
      -1,
      habit.createdAt,
    );
    const right = scheduledOutcomeNear(
      habit,
      completions,
      addDaysKey(day.dateKey, 1),
      1,
      archived && archived <= today ? archived : today,
    );
    return {
      ...day,
      linked: left === 'done' && (right === null || right === 'done'),
    };
  });
}

export function anyCompletionOn(
  completions: Completions,
  dateKey: string,
): boolean {
  return Object.values(completions).some(
    (byDate) => (byDate[dateKey] ?? 0) > 0,
  );
}

/** Consecutive calendar days with at least one logged habit, ending today or yesterday. */
export function overallStreak(
  completions: Completions,
  today: string = todayKey(),
): number {
  let cursor = anyCompletionOn(completions, today)
    ? today
    : addDaysKey(today, -1);
  let streak = 0;
  let guard = 0;
  while (anyCompletionOn(completions, cursor) && guard < 5000) {
    streak += 1;
    cursor = addDaysKey(cursor, -1);
    guard += 1;
  }
  return streak;
}

export function overallBestStreak(
  completions: Completions,
  today: string = todayKey(),
): number {
  const keys = new Set<string>();
  for (const byDate of Object.values(completions)) {
    for (const [dateKey, count] of Object.entries(byDate)) {
      if (count > 0 && dateKey <= today) keys.add(dateKey);
    }
  }
  if (keys.size === 0) return 0;
  const sorted = [...keys].sort();
  let cursor = sorted[0];
  let current = 0;
  let best = 0;
  let guard = 0;
  while (cursor <= today && guard < 5000) {
    if (keys.has(cursor)) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 0;
    }
    cursor = addDaysKey(cursor, 1);
    guard += 1;
  }
  return best;
}

// --- App visits streak --------------------------------------------------------

/** Consecutive calendar days the app was opened, ending today (or yesterday). */
export function visitStreak(
  visits: string[],
  today: string = todayKey(),
): number {
  const set = new Set(visits);
  let cursor = set.has(today) ? today : addDaysKey(today, -1);
  let streak = 0;
  let guard = 0;
  while (set.has(cursor) && guard < 5000) {
    streak += 1;
    cursor = addDaysKey(cursor, -1);
    guard += 1;
  }
  return streak;
}

export function visitBestStreak(
  visits: string[],
  today: string = todayKey(),
): number {
  const keys = [...new Set(visits)].filter((key) => key <= today).sort();
  let best = 0;
  let current = 0;
  for (let index = 0; index < keys.length; index += 1) {
    const previous = keys[index - 1];
    current =
      index > 0 && addDaysKey(previous, 1) === keys[index] ? current + 1 : 1;
    if (current > best) best = current;
  }
  return best;
}

export interface RangeTotals {
  scheduled: number;
  completed: number;
  rate: number;
}

/** Aggregated completion across all scheduled habits for N days ending at endKey. */
export function rangeTotals(
  habits: Habit[],
  completions: Completions,
  endKey: string,
  days: number,
): RangeTotals {
  let scheduled = 0;
  let completed = 0;
  for (let offset = 0; offset < days; offset += 1) {
    const stats = dayStats(habits, completions, addDaysKey(endKey, -offset));
    scheduled += stats.total;
    completed += stats.completed;
  }
  return {
    scheduled,
    completed,
    rate: scheduled > 0 ? completed / scheduled : 0,
  };
}

export function totalDoneAcrossHabits(
  habits: Habit[],
  completions: Completions,
  today: string = todayKey(),
): number {
  return habits.reduce(
    (sum, habit) => sum + habitTotalDone(habit, completions, today),
    0,
  );
}

export interface DailyPoint {
  dateKey: string;
  total: number;
  completed: number;
  fraction: number;
  allDone: boolean;
}

export function recentDayStats(
  habits: Habit[],
  completions: Completions,
  endKey: string,
  days: number,
): DailyPoint[] {
  return Array.from({ length: days }, (_, index) => {
    const dateKey = addDaysKey(endKey, index - (days - 1));
    return dayStats(habits, completions, dateKey);
  });
}
