import { todayKey } from './date';
import {
  DEFAULT_BEDTIME,
  createSleepTrackerState,
} from './sleepTracking';
import type { AppState } from './types';

/**
 * Fresh install: no habits and no sleep history — the user starts from a
 * clean slate after onboarding.
 */
export function createSeedState(today: string = todayKey()): AppState {
  return {
    version: 4,
    habits: [],
    completions: {},
    sleepLogs: {},
    settings: {
      theme: 'system',
      haptics: true,
      onboardingDone: false,
      avatar: null,
      bedtime: DEFAULT_BEDTIME,
    },
    visits: [today],
    sleepTracker: createSleepTrackerState(),
  };
}
