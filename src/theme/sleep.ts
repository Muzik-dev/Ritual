export interface SleepTone {
  /** Main swatch color used for map cells and quality pills. */
  main: string;
  /** Tinted background for panels and soft surfaces. */
  soft: string;
  /** Text color with readable contrast on top of `main`. */
  on: string;
}

/**
 * Sleep heat scale: under 6 hours is red, 6–9 hours runs from deep green to
 * light green, and 9+ hours is amber.
 */
const lightTones: Record<number, SleepTone> = {
  1: { main: '#E5484D', soft: '#FBE5E5', on: '#FFFFFF' },
  2: { main: '#1E6B45', soft: '#DCEBE2', on: '#FFFFFF' },
  3: { main: '#3BA56A', soft: '#E0F1E7', on: '#06210F' },
  4: { main: '#8BDBAA', soft: '#E6F5EC', on: '#0E2C1A' },
  5: { main: '#F0B43C', soft: '#F9EFD2', on: '#2B2110' },
};

const darkTones: Record<number, SleepTone> = {
  1: { main: '#FF6369', soft: '#3E1E20', on: '#1B0708' },
  2: { main: '#1F8756', soft: '#103322', on: '#F2FAF5' },
  3: { main: '#2FA865', soft: '#123C28', on: '#F2FAF5' },
  4: { main: '#7CDB9F', soft: '#1B3A2B', on: '#06210F' },
  5: { main: '#F2C052', soft: '#392F18', on: '#2B2110' },
};

export function sleepTone(level: number, isDark: boolean): SleepTone | null {
  if (level <= 0) return null;
  const tones = isDark ? darkTones : lightTones;
  return tones[Math.min(5, Math.round(level))] ?? null;
}

/**
 * Fixed dark palette for the yearly sleep card: it stays dark in both themes,
 * so its heat colors always use the dark scale.
 */
export const sleepYearCardPalette = {
  background: '#1A1A1D',
  metric: '#242428',
  border: 'rgba(255, 255, 255, 0.07)',
  ink: '#F6F5F2',
  inkSecondary: '#B4B3B8',
  inkMuted: '#7D7C82',
  track: '#2C2C31',
  future: '#212125',
  todayRing: '#F6F5F2',
  iconPurple: '#B18CFF',
  iconBlue: '#62A8FF',
  iconAmber: '#F2C052',
  iconOrange: '#FF9147',
} as const;
