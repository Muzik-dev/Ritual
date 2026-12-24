export type ThemePreference = 'system' | 'light' | 'dark';

export type HabitIconName =
  | 'droplets'
  | 'heart'
  | 'brain'
  | 'pill'
  | 'stethoscope'
  | 'thermometer'
  | 'bandage'
  | 'syringe'
  | 'toothbrush'
  | 'hand'
  | 'showerHead'
  | 'bath'
  | 'sparkles'
  | 'scale'
  | 'eye'
  | 'glasses'
  | 'snowflake'
  | 'sun'
  | 'footprints'
  | 'dumbbell'
  | 'bike'
  | 'activity'
  | 'personStanding'
  | 'bicepsFlexed'
  | 'flame'
  | 'waves'
  | 'volleyball'
  | 'timer'
  | 'medal'
  | 'trophy'
  | 'apple'
  | 'salad'
  | 'utensils'
  | 'cookingPot'
  | 'chefHat'
  | 'glassWater'
  | 'cupSoda'
  | 'carrot'
  | 'fish'
  | 'beef'
  | 'egg'
  | 'sandwich'
  | 'milk'
  | 'wheat'
  | 'moon'
  | 'moonStar'
  | 'bed'
  | 'alarmClock'
  | 'sunrise'
  | 'armchair'
  | 'sunset'
  | 'headphones'
  | 'house'
  | 'brushCleaning'
  | 'washingMachine'
  | 'shirt'
  | 'trash2'
  | 'lamp'
  | 'refrigerator'
  | 'flower2'
  | 'paintRoller'
  | 'book'
  | 'graduationCap'
  | 'languages'
  | 'library'
  | 'notebookPen'
  | 'calculator'
  | 'code'
  | 'laptop'
  | 'keyboard'
  | 'briefcase'
  | 'mic'
  | 'lightbulb'
  | 'microscope'
  | 'clipboardCheck'
  | 'listChecks'
  | 'calendarCheck'
  | 'blocks'
  | 'wallet'
  | 'piggyBank'
  | 'coins'
  | 'banknote'
  | 'creditCard'
  | 'receipt'
  | 'trendingUp'
  | 'handCoins'
  | 'pencil'
  | 'music'
  | 'palette'
  | 'penTool'
  | 'camera'
  | 'guitar'
  | 'piano'
  | 'film'
  | 'gamepad2'
  | 'dice5'
  | 'origami'
  | 'puzzle'
  | 'smile'
  | 'love'
  | 'heartHandshake'
  | 'users'
  | 'messageCircle'
  | 'phoneCall'
  | 'mail'
  | 'gift'
  | 'handshake'
  | 'baby'
  | 'partyPopper'
  | 'handHeart'
  | 'laugh'
  | 'cigaretteOff'
  | 'wineOff'
  | 'candyOff'
  | 'pizza'
  | 'tv'
  | 'smartphone'
  | 'wifiOff'
  | 'pawPrint'
  | 'dog'
  | 'cat'
  | 'bird'
  | 'leaf'
  | 'trees'
  | 'sprout'
  | 'mountain'
  | 'tent'
  | 'map'
  | 'backpack'
  | 'compass'
  | 'cloudSun'
  | 'wind'
  | 'shovel'
  | 'recycle'
  | 'coffee'
  | 'star'
  | 'flag'
  | 'target'
  | 'zap'
  | 'clock'
  | 'award'
  | 'circleCheck'
  | 'checkCheck';

export type HabitColorName =
  | 'green'
  | 'orange'
  | 'purple'
  | 'blue'
  | 'pink'
  | 'yellow'
  | 'teal'
  | 'red';

export type HabitType = 'binary' | 'counter' | 'quit';

export interface Habit {
  id: string;
  name: string;
  note: string;
  icon: HabitIconName;
  color: HabitColorName;
  /** Optional custom hex accent ("#RRGGBB") picked on the hue slider. Overrides `color`. */
  customColor?: string | null;
  /** Optional user-picked image ("file://…" on native, data URI on web). Overrides `icon`. */
  imageUri?: string | null;
  type: HabitType;
  /** How many steps make the habit complete. 1 for binary habits. */
  target: number;
  /** How much one tap adds for counter habits. 1 for binary habits. */
  step: number;
  /** Short unit shown after the numbers, e.g. "стаканов". */
  unit: string;
  /** Monday-first weekday indexes: 0 = Monday … 6 = Sunday. */
  days: number[];
  /** Local date key YYYY-MM-DD. */
  createdAt: string;
  archivedAt?: string | null;
  /**
   * Quit («злая») habits only: local date keys on which the user confirmed
   * a slip with «Ну всё». Those days count as missed and break the streak;
   * every other scheduled day is held automatically.
   */
  resetDates?: string[];
}

/** habitId -> dateKey (YYYY-MM-DD) -> accumulated count. */
export type Completions = Record<string, Record<string, number>>;

/** dateKey (night ending on this day, YYYY-MM-DD) -> hours of sleep */
export type SleepLogs = Record<string, number>;

export interface Settings {
  theme: ThemePreference;
  haptics: boolean;
  /** True once the welcome onboarding has been finished. */
  onboardingDone: boolean;
  /**
   * Avatar shown in the profile and on the «Для тебя» card:
   * `"preset:1"`…`"preset:6"`, a custom file URI / data URI, or null.
   */
  avatar: string | null;
  /** Usual bedtime "HH:MM" (24h) — anchor for automatic sleep tracking. */
  bedtime: string;
}

/**
 * Background sleep tracker persisted between app launches. Times are epoch ms.
 * While away the app is in background (`awaySince`); a confirmed night session
 * counts from `sessionStart`, and `activeSince` marks the current screen-on
 * stretch during that session.
 */
export interface SleepTrackerState {
  awaySince: number | null;
  sessionStart: number | null;
  activeSince: number | null;
}

export interface AppState {
  version: number;
  habits: Habit[];
  completions: Completions;
  sleepLogs: SleepLogs;
  settings: Settings;
  /** Local date keys (YYYY-MM-DD) on which the app was opened. */
  visits: string[];
  sleepTracker: SleepTrackerState;
}

export type NewHabitInput = Omit<Habit, 'id' | 'createdAt' | 'archivedAt'>;
