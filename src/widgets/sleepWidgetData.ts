import { addDaysKey } from '@/store/date';
import { sleepLevelMeta, sleepStats } from '@/store/sleep';
import type { SleepLogs } from '@/store/types';
import type { SleepWidgetProps } from './types';

/** Snapshot of the sleep data that a home screen widget needs. */
export function buildSleepWidgetProps(
  logs: SleepLogs,
  today: string,
): SleepWidgetProps {
  const stats = sleepStats(logs, today);
  const weekHours: (number | null)[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const value = logs[addDaysKey(today, -offset)];
    weekHours.push(typeof value === 'number' && value > 0 ? value : null);
  }
  return {
    hours: stats.todayHours,
    quality: sleepLevelMeta(stats.todayHours)?.label ?? 'Нет отметки',
    avg7: stats.avg7,
    nights7: stats.nights7,
    streak: stats.streak,
    weekHours,
  };
}
