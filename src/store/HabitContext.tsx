import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AppState as NativeAppState,
  useColorScheme,
  View,
} from 'react-native';
import {
  Colors,
  darkColors,
  lightColors,
} from '@/theme/theme';
import { buildSleepWidgetProps } from '@/widgets/sleepWidgetData';
import { canUseHomeWidgets } from '@/widgets/widgetSupport';
import { toKey, todayKey } from './date';
import { createSeedState } from './seed';
import { getCount } from './selectors';
import { clampSleepHours, normalizeSleepLogs } from './sleep';
import {
  createSleepTrackerState,
  handleSleepActiveCheck,
  handleSleepAppActive,
  handleSleepBackground,
  normalizeBedtime,
  normalizeSleepTracker,
  type SleepTrackingUpdate,
} from './sleepTracking';
import type {
  AppState,
  Completions,
  Habit,
  NewHabitInput,
  Settings,
  SleepLogs,
  SleepTrackerState,
} from './types';

const STORAGE_KEY = '@ritual/state/v1';

export type HabitUpdate = Partial<
  Pick<
    Habit,
    | 'name'
    | 'note'
    | 'icon'
    | 'color'
    | 'customColor'
    | 'imageUri'
    | 'type'
    | 'target'
    | 'step'
    | 'unit'
    | 'days'
  >
>;

interface HabitContextValue {
  habits: Habit[];
  completions: Completions;
  /** Local date keys on which the app was opened. */
  visits: string[];
  sleepLogs: SleepLogs;
  settings: Settings;
  sleepTracker: SleepTrackerState;
  colors: Colors;
  isDark: boolean;
  addHabit: (input: NewHabitInput) => string;
  updateHabit: (id: string, patch: HabitUpdate) => void;
  deleteHabit: (id: string) => void;
  setArchived: (id: string, archived: boolean) => void;
  toggleHabit: (id: string, dateKey: string) => void;
  quickLogHabit: (id: string, dateKey: string) => void;
  setCount: (id: string, dateKey: string, count: number) => void;
  adjustCount: (id: string, dateKey: string, delta: number) => void;
  /** Quit («злая») habit: confirm a slip on `dateKey` (defaults to today). */
  resetQuitHabit: (id: string, dateKey?: string) => void;
  setSleep: (dateKey: string, hours: number | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  completeOnboarding: (payload: {
    avatar: string | null;
    bedtime: string;
  }) => void;
  clearProgress: () => void;
  clearSleep: () => void;
  clearAllHabits: () => void;
}

const HabitContext = createContext<HabitContextValue | null>(null);

function isPlausibleState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppState>;
  return (
    Array.isArray(candidate.habits) &&
    Boolean(candidate.completions) &&
    typeof candidate.completions === 'object' &&
    Boolean(candidate.settings) &&
    typeof candidate.settings === 'object'
  );
}

function normalizeVisits(raw: unknown, today: string): string[] {
  const keys = Array.isArray(raw)
    ? raw.filter(
        (key): key is string =>
          typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key),
      )
    : [];
  const unique = new Set(keys);
  unique.add(today);
  return [...unique].sort();
}

function normalizeState(raw: AppState): AppState {
  const seed = createSeedState();
  const today = todayKey();
  const rawSettings = raw.settings as Partial<Settings>;
  // Users upgrading from a build without onboarding already use the app, so
  // they skip the welcome flow; fresh installs start with onboardingDone: false.
  const onboardingDone =
    typeof rawSettings.onboardingDone === 'boolean'
      ? rawSettings.onboardingDone
      : true;
  const theme =
    rawSettings.theme === 'light' ||
    rawSettings.theme === 'dark' ||
    rawSettings.theme === 'system'
      ? rawSettings.theme
      : seed.settings.theme;
  return {
    version: 4,
    habits: raw.habits,
    completions: raw.completions,
    sleepLogs:
      raw.sleepLogs && typeof raw.sleepLogs === 'object'
        ? normalizeSleepLogs(raw.sleepLogs)
        : {},
    settings: {
      theme,
      haptics:
        typeof rawSettings.haptics === 'boolean'
          ? rawSettings.haptics
          : seed.settings.haptics,
      onboardingDone,
      avatar:
        typeof rawSettings.avatar === 'string' ? rawSettings.avatar : null,
      bedtime: normalizeBedtime(rawSettings.bedtime),
    },
    visits: normalizeVisits(raw.visits, today),
    sleepTracker: normalizeSleepTracker(
      (raw as Partial<AppState>).sleepTracker,
    ),
  };
}

function applySleepUpdate(
  state: AppState,
  update: SleepTrackingUpdate,
): AppState {
  if (update.tracker === state.sleepTracker && !update.log) return state;
  return {
    ...state,
    sleepTracker: update.tracker,
    sleepLogs: update.log
      ? { ...state.sleepLogs, [update.log.dateKey]: update.log.hours }
      : state.sleepLogs,
  };
}

/**
 * Reconciles the persisted tracker when the app starts: an in-progress
 * session resumes with a fresh screen-on stretch, and a long background gap
 * since the last run can confirm a night of sleep.
 */
function resumeSleepOnLaunch(state: AppState, now: number): AppState {
  return applySleepUpdate(
    state,
    handleSleepAppActive(state.sleepTracker, now, state.settings.bedtime, true),
  );
}

function withCount(
  state: AppState,
  habitId: string,
  dateKey: string,
  nextCount: number,
): AppState {
  const nextForHabit = { ...(state.completions[habitId] ?? {}) };
  if (nextCount <= 0) {
    delete nextForHabit[dateKey];
  } else {
    nextForHabit[dateKey] = nextCount;
  }
  return {
    ...state,
    completions: {
      ...state.completions,
      [habitId]: nextForHabit,
    },
  };
}

export function HabitProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (cancelled) return;
        const now = Date.now();
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (isPlausibleState(parsed)) {
            setState(resumeSleepOnLaunch(normalizeState(parsed), now));
            return;
          }
        }
        setState(resumeSleepOnLaunch(createSeedState(), now));
      } catch {
        if (!cancelled) {
          setState(resumeSleepOnLaunch(createSeedState(), Date.now()));
        }
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
      // Persistence is best-effort; the in-memory state still works.
    });
  }, [state]);

  const sleepLogs = state?.sleepLogs;

  // Keep the home screen sleep widget in sync with the latest nights.
  useEffect(() => {
    if (!sleepLogs || !canUseHomeWidgets()) return;
    const props = buildSleepWidgetProps(sleepLogs, todayKey());
    let cancelled = false;
    // Defer the import so a synchronous module-evaluation failure is caught
    // as a rejected promise instead of escaping into the passive effect.
    void Promise.resolve()
      .then(() => import('@/widgets/syncSleepWidget'))
      .then(({ syncSleepWidget }) => {
        if (!cancelled) syncSleepWidget(props);
      })
      .catch(() => {
        // Widgets only work in development / release builds, never in Expo Go.
      });
    return () => {
      cancelled = true;
    };
  }, [sleepLogs]);

  const mutate = useCallback(
    (updater: (previous: AppState) => AppState) => {
      setState((previous) => (previous ? updater(previous) : previous));
    },
    [],
  );

  // App-open streak: remember every local day the app was visited. Lives
  // separately from habit completions so the top-right streak counts visits.
  const recordVisit = useCallback(
    (dateKey: string = todayKey()) => {
      mutate((previous) =>
        previous.visits.includes(dateKey)
          ? previous
          : {
              ...previous,
              visits: [...previous.visits, dateKey].sort(),
            },
      );
    },
    [mutate],
  );

  const resumeSleepActive = useCallback(
    (now: number) => {
      mutate((previous) =>
        applySleepUpdate(
          previous,
          handleSleepAppActive(
            previous.sleepTracker,
            now,
            previous.settings.bedtime,
          ),
        ),
      );
    },
    [mutate],
  );

  const pauseSleepActive = useCallback(
    (now: number) => {
      mutate((previous) => {
        const tracker = handleSleepBackground(previous.sleepTracker, now);
        return tracker === previous.sleepTracker
          ? previous
          : { ...previous, sleepTracker: tracker };
      });
    },
    [mutate],
  );

  const checkSleepActive = useCallback(
    (now: number) => {
      mutate((previous) =>
        applySleepUpdate(
          previous,
          handleSleepActiveCheck(previous.sleepTracker, now),
        ),
      );
    },
    [mutate],
  );

  const hydrated = state !== null;
  useEffect(() => {
    if (!hydrated) return;
    const subscription = NativeAppState.addEventListener('change', (status) => {
      if (status === 'active') {
        recordVisit();
        resumeSleepActive(Date.now());
      } else if (status === 'background') {
        pauseSleepActive(Date.now());
      }
    });
    return () => subscription.remove();
  }, [hydrated, recordVisit, resumeSleepActive, pauseSleepActive]);

  // While a confirmed night session is running and the app is on screen,
  // watch the 10-minute active-use buffer. The timer itself is timestamp-based,
  // so it keeps counting even if the app is suspended.
  const trackerSessionStart = state?.sleepTracker.sessionStart ?? null;
  const trackerActiveSince = state?.sleepTracker.activeSince ?? null;
  useEffect(() => {
    if (trackerSessionStart == null || trackerActiveSince == null) return;
    const interval = setInterval(() => checkSleepActive(Date.now()), 15_000);
    return () => clearInterval(interval);
  }, [trackerSessionStart, trackerActiveSince, checkSleepActive]);

  const addHabit = useCallback(
    (input: NewHabitInput): string => {
      const id = `habit-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      const isQuit = input.type === 'quit';
      const habit: Habit = {
        ...input,
        id,
        target: isQuit ? 1 : input.target,
        step: isQuit ? 1 : input.step,
        unit: isQuit ? '' : input.unit,
        resetDates: isQuit ? (input.resetDates ?? []) : undefined,
        days: [...new Set(input.days)].sort((a, b) => a - b),
        createdAt: todayKey(),
        archivedAt: null,
      };
      mutate((previous) => ({
        ...previous,
        habits: [...previous.habits, habit],
      }));
      return id;
    },
    [mutate],
  );

  const updateHabit = useCallback(
    (id: string, patch: HabitUpdate) => {
      mutate((previous) => {
        const existing = previous.habits.find((habit) => habit.id === id);
        if (!existing) return previous;
        const merged: Habit = {
          ...existing,
          ...patch,
          days: patch.days
            ? [...new Set(patch.days)].sort((a, b) => a - b)
            : existing.days,
        };
        const updated: Habit =
          merged.type === 'quit'
            ? {
                ...merged,
                target: 1,
                step: 1,
                unit: '',
                resetDates:
                  existing.type === 'quit' ? (existing.resetDates ?? []) : [],
              }
            : { ...merged, resetDates: undefined };
        let completions = previous.completions;
        const existingByDate = previous.completions[id];
        if (existingByDate) {
          const clamped: Record<string, number> = {};
          for (const [dateKey, count] of Object.entries(existingByDate)) {
            const value = Math.min(count, updated.target);
            if (value > 0) clamped[dateKey] = value;
          }
          completions = { ...previous.completions, [id]: clamped };
        }
        return {
          ...previous,
          habits: previous.habits.map((habit) =>
            habit.id === id ? updated : habit,
          ),
          completions,
        };
      });
    },
    [mutate],
  );

  const deleteHabit = useCallback(
    (id: string) => {
      mutate((previous) => {
        const completions = { ...previous.completions };
        delete completions[id];
        return {
          ...previous,
          habits: previous.habits.filter((habit) => habit.id !== id),
          completions,
        };
      });
    },
    [mutate],
  );

  const setArchived = useCallback(
    (id: string, archived: boolean) => {
      mutate((previous) => ({
        ...previous,
        habits: previous.habits.map((habit) =>
          habit.id === id
            ? { ...habit, archivedAt: archived ? todayKey() : null }
            : habit,
        ),
      }));
    },
    [mutate],
  );

  const toggleHabit = useCallback(
    (id: string, dateKey: string) => {
      mutate((previous) => {
        const habit = previous.habits.find((item) => item.id === id);
        if (!habit || habit.type === 'quit') return previous;
        const current = getCount(previous.completions, id, dateKey);
        const nextCount = current >= habit.target ? 0 : habit.target;
        return withCount(previous, id, dateKey, nextCount);
      });
    },
    [mutate],
  );

  const quickLogHabit = useCallback(
    (id: string, dateKey: string) => {
      mutate((previous) => {
        const habit = previous.habits.find((item) => item.id === id);
        if (!habit || habit.type === 'quit') return previous;
        const current = getCount(previous.completions, id, dateKey);
        let nextCount: number;
        if (current >= habit.target) {
          nextCount = 0;
        } else if (habit.type === 'counter') {
          nextCount = Math.min(habit.target, current + habit.step);
        } else {
          nextCount = habit.target;
        }
        return withCount(previous, id, dateKey, nextCount);
      });
    },
    [mutate],
  );

  const setCount = useCallback(
    (id: string, dateKey: string, count: number) => {
      mutate((previous) => {
        const habit = previous.habits.find((item) => item.id === id);
        if (!habit || habit.type === 'quit') return previous;
        const nextCount = Math.max(
          0,
          Math.min(habit.target, Math.round(count)),
        );
        return withCount(previous, id, dateKey, nextCount);
      });
    },
    [mutate],
  );

  const adjustCount = useCallback(
    (id: string, dateKey: string, delta: number) => {
      mutate((previous) => {
        const habit = previous.habits.find((item) => item.id === id);
        if (!habit || habit.type === 'quit') return previous;
        const current = getCount(previous.completions, id, dateKey);
        const nextCount = Math.max(
          0,
          Math.min(habit.target, current + delta),
        );
        return withCount(previous, id, dateKey, nextCount);
      });
    },
    [mutate],
  );

  const resetQuitHabit = useCallback(
    (id: string, dateKey: string = todayKey()) => {
      const today = todayKey();
      const safeDate = dateKey > today ? today : dateKey;
      mutate((previous) => {
        const habit = previous.habits.find((item) => item.id === id);
        if (!habit || habit.type !== 'quit') return previous;
        const existing = habit.resetDates ?? [];
        if (existing.includes(safeDate)) return previous;
        return {
          ...previous,
          habits: previous.habits.map((item) =>
            item.id === id
              ? { ...item, resetDates: [...existing, safeDate].sort() }
              : item,
          ),
        };
      });
    },
    [mutate],
  );

  const setSleep = useCallback(
    (dateKey: string, hours: number | null) => {
      if (dateKey > todayKey()) return;
      mutate((previous) => {
        const nextLogs = { ...previous.sleepLogs };
        if (hours == null || !Number.isFinite(hours) || hours <= 0) {
          delete nextLogs[dateKey];
        } else {
          nextLogs[dateKey] = clampSleepHours(hours);
        }
        // A manual entry for the wake date wins over an in-progress automatic
        // session, so the auto log cannot overwrite it a few minutes later.
        const activeSince = previous.sleepTracker.activeSince;
        const manualOverride =
          previous.sleepTracker.sessionStart != null &&
          activeSince != null &&
          dateKey === toKey(new Date(activeSince));
        return {
          ...previous,
          sleepLogs: nextLogs,
          sleepTracker: manualOverride
            ? createSleepTrackerState()
            : previous.sleepTracker,
        };
      });
    },
    [mutate],
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      mutate((previous) => ({
        ...previous,
        settings: { ...previous.settings, ...patch },
      }));
    },
    [mutate],
  );

  const completeOnboarding = useCallback(
    (payload: { avatar: string | null; bedtime: string }) => {
      mutate((previous) => ({
        ...previous,
        settings: {
          ...previous.settings,
          onboardingDone: true,
          avatar: payload.avatar,
          bedtime: normalizeBedtime(payload.bedtime),
        },
      }));
    },
    [mutate],
  );

  const clearProgress = useCallback(() => {
    mutate((previous) => ({
      ...previous,
      completions: {},
      habits: previous.habits.map((habit) =>
        habit.resetDates?.length ? { ...habit, resetDates: [] } : habit,
      ),
    }));
  }, [mutate]);

  const clearSleep = useCallback(() => {
    mutate((previous) => ({
      ...previous,
      sleepLogs: {},
      sleepTracker: createSleepTrackerState(),
    }));
  }, [mutate]);

  const clearAllHabits = useCallback(() => {
    mutate((previous) => ({
      ...previous,
      habits: [],
      completions: {},
    }));
  }, [mutate]);

  const isDark = state
    ? state.settings.theme === 'dark' ||
      (state.settings.theme === 'system' && systemScheme === 'dark')
    : systemScheme === 'dark';
  const colors = isDark ? darkColors : lightColors;

  const value = useMemo<HabitContextValue | null>(() => {
    if (!state) return null;
    return {
      habits: state.habits,
      completions: state.completions,
      visits: state.visits,
      sleepLogs: state.sleepLogs,
      settings: state.settings,
      sleepTracker: state.sleepTracker,
      colors,
      isDark,
      addHabit,
      updateHabit,
      deleteHabit,
      setArchived,
      toggleHabit,
      quickLogHabit,
      setCount,
      adjustCount,
      resetQuitHabit,
      setSleep,
      updateSettings,
      completeOnboarding,
      clearProgress,
      clearSleep,
      clearAllHabits,
    };
  }, [
    state,
    colors,
    isDark,
    addHabit,
    updateHabit,
    deleteHabit,
    setArchived,
    toggleHabit,
    quickLogHabit,
    setCount,
    adjustCount,
    resetQuitHabit,
    setSleep,
    updateSettings,
    completeOnboarding,
    clearProgress,
    clearSleep,
    clearAllHabits,
  ]);

  if (!value) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <HabitContext.Provider value={value}>{children}</HabitContext.Provider>
  );
}

export function useHabits(): HabitContextValue {
  const context = useContext(HabitContext);
  if (!context) {
    throw new Error('useHabits must be used inside HabitProvider');
  }
  return context;
}
