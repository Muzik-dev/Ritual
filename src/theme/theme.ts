import { HabitColorName } from '@/store/types';

export const lightColors = {
  canvas: '#E7E5DF',
  bg: '#F7F6F2',
  bgDeco: '#EFEEEA',
  surface: '#EEEDE9',
  surfaceElevated: '#FBFAF7',
  surfaceStrong: '#E4E2DC',
  ink: '#18181A',
  inkSecondary: '#6C6B68',
  inkMuted: '#9B9994',
  inkFaint: '#C5C3BD',
  border: '#E2E0DA',
  borderStrong: '#D0CEC8',
  dashed: '#BFBDB7',
  inverse: '#171718',
  inverseText: '#FAFAF8',
  inverseMuted: '#A9A9AD',
  green: '#1EA45F',
  greenSoft: '#DFF1E6',
  greenText: '#17814A',
  orange: '#F47C20',
  orangeSoft: '#FBEBDD',
  purple: '#A66BEA',
  purpleSoft: '#EEE5FB',
  danger: '#DE474C',
  dangerSoft: '#FBE5E5',
  overlay: 'rgba(17, 17, 18, 0.42)',
  track: '#E4E2DC',
  white: '#FFFFFF',
  shadow: '#1B1A17',
  tabBar: '#F7F6F2',
};

export type Colors = typeof lightColors;

export const darkColors: Colors = {
  canvas: '#070709',
  bg: '#111112',
  bgDeco: '#171719',
  surface: '#1D1D1F',
  surfaceElevated: '#262629',
  surfaceStrong: '#2B2B2F',
  ink: '#F6F5F2',
  inkSecondary: '#A7A6AA',
  inkMuted: '#7C7B81',
  inkFaint: '#505055',
  border: '#252529',
  borderStrong: '#3C3C42',
  dashed: '#5A5A60',
  inverse: '#F4F3EF',
  inverseText: '#151516',
  inverseMuted: '#636367',
  green: '#31C275',
  greenSoft: '#173A2A',
  greenText: '#5FDB98',
  orange: '#FF8A3D',
  orangeSoft: '#3C2819',
  purple: '#BC8BF7',
  purpleSoft: '#2E2341',
  danger: '#FF6369',
  dangerSoft: '#3E1E20',
  overlay: 'rgba(0, 0, 0, 0.64)',
  track: '#2B2B2F',
  white: '#FFFFFF',
  shadow: '#000000',
  tabBar: '#111112',
};

export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

interface HabitColorSet {
  main: string;
  soft: string;
}

export const habitPalette: Record<
  HabitColorName,
  { light: HabitColorSet; dark: HabitColorSet }
> = {
  green: {
    light: { main: '#1E9E5A', soft: '#DEF1E5' },
    dark: { main: '#3AC97D', soft: '#173A2A' },
  },
  orange: {
    light: { main: '#EF7A22', soft: '#FBEADB' },
    dark: { main: '#FF9147', soft: '#3C2819' },
  },
  purple: {
    light: { main: '#8757E8', soft: '#ECE4FC' },
    dark: { main: '#B18CFF', soft: '#2D2345' },
  },
  blue: {
    light: { main: '#2E7DE8', soft: '#E1ECFC' },
    dark: { main: '#62A8FF', soft: '#182B46' },
  },
  pink: {
    light: { main: '#DB5489', soft: '#FAE3EC' },
    dark: { main: '#FF84B2', soft: '#3D1F2D' },
  },
  yellow: {
    light: { main: '#C99314', soft: '#F8EED2' },
    dark: { main: '#F2C052', soft: '#392F18' },
  },
  teal: {
    light: { main: '#0F9B96', soft: '#DAF2F0' },
    dark: { main: '#41D4CD', soft: '#143534' },
  },
  red: {
    light: { main: '#DF4B50', soft: '#FAE2E3' },
    dark: { main: '#FF6E73', soft: '#3C1C1E' },
  },
};

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHex(value?: string | null): Rgb | null {
  if (!value) return null;
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const numeric = Number.parseInt(match[1], 16);
  return {
    r: (numeric >> 16) & 255,
    g: (numeric >> 8) & 255,
    b: numeric & 255,
  };
}

function toHexChannel(value: number): string {
  return Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, '0');
}

/** Blends `a` toward `b`; `amount` is the weight of `b` (0…1). */
export function mixHex(a: string, b: string, amount: number): string {
  const first = parseHex(a) ?? { r: 128, g: 128, b: 128 };
  const second = parseHex(b) ?? { r: 128, g: 128, b: 128 };
  const weight = Math.min(1, Math.max(0, amount));
  return `#${toHexChannel(first.r * (1 - weight) + second.r * weight)}${toHexChannel(
    first.g * (1 - weight) + second.g * weight,
  )}${toHexChannel(first.b * (1 - weight) + second.b * weight)}`.toUpperCase();
}

export function hslToHex(
  hue: number,
  saturation: number,
  lightness: number,
): string {
  const h = ((hue % 360) + 360) % 360;
  const s = Math.min(100, Math.max(0, saturation)) / 100;
  const l = Math.min(100, Math.max(0, lightness)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return `#${toHexChannel((r + m) * 255)}${toHexChannel(
    (g + m) * 255,
  )}${toHexChannel((b + m) * 255)}`.toUpperCase();
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const rgb = parseHex(hex) ?? { r: 128, g: 128, b: 128 };
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === r) h = (g - b) / delta + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hexToHue(hex: string): number {
  return Math.round(hexToHsl(hex).h) % 360;
}

export function habitColor(
  name: HabitColorName,
  isDark: boolean,
  customColor?: string | null,
): HabitColorSet {
  if (parseHex(customColor)) {
    const hsl = hexToHsl(customColor as string);
    // Keep custom accents readable on both themes while preserving hue and
    // allowing deep, dark shades as well as bright ones.
    const mainLightness = isDark
      ? Math.min(82, Math.max(24, hsl.l))
      : Math.min(66, Math.max(18, hsl.l));
    const main = hslToHex(hsl.h, hsl.s, mainLightness);
    const soft = mixHex(
      main,
      isDark ? darkColors.surface : '#FFFFFF',
      isDark ? 0.78 : 0.86,
    );
    return { main, soft };
  }
  return habitPalette[name][isDark ? 'dark' : 'light'];
}

export const HABIT_COLOR_NAMES: HabitColorName[] = [
  'green',
  'orange',
  'purple',
  'blue',
  'pink',
  'yellow',
  'teal',
  'red',
];

export const layout = {
  gutter: 20,
  maxWidth: 520,
  radius: 24,
} as const;
