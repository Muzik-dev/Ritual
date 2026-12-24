export const WEEKDAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const WEEKDAY_LONG = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];

export const MONTHS_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export const MONTHS_NOM = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

export const MONTHS_SHORT = [
  'Янв',
  'Фев',
  'Мар',
  'Апр',
  'Май',
  'Июн',
  'Июл',
  'Авг',
  'Сен',
  'Окт',
  'Ноя',
  'Дек',
];

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAYS = [0, 1, 2, 3, 4];
export const WEEKEND = [5, 6];

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function toKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
}

/** Parses YYYY-MM-DD as a local date at noon (safe around DST changes). */
export function fromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0);
}

export function todayKey(): string {
  return toKey(new Date());
}

export function addDays(date: Date, amount: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + amount,
    12,
    0,
    0,
    0,
  );
}

export function addDaysKey(key: string, amount: number): string {
  return toKey(addDays(fromKey(key), amount));
}

/** Monday-first weekday index: 0 = Monday … 6 = Sunday. */
export function getDayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function getDayIndexFromKey(key: string): number {
  return getDayIndex(fromKey(key));
}

/** Returns the Monday of the week containing `date`. */
export function startOfWeek(date: Date): Date {
  return addDays(date, -getDayIndex(date));
}

export function weekKeys(anchorKey: string): string[] {
  const monday = startOfWeek(fromKey(anchorKey));
  return Array.from({ length: 7 }, (_, index) =>
    toKey(addDays(monday, index)),
  );
}

export function diffInDays(aKey: string, bKey: string): number {
  return Math.round(
    (fromKey(aKey).getTime() - fromKey(bKey).getTime()) / 86400000,
  );
}

export function isSameDay(a: Date, b: Date): boolean {
  return toKey(a) === toKey(b);
}

export function formatDateShort(key: string): string {
  const date = fromKey(key);
  return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]}`;
}

export function formatDateWithYear(key: string): string {
  const date = fromKey(key);
  return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatMonthYear(key: string): string {
  const date = fromKey(key);
  return `${MONTHS_GEN[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDayTitle(
  key: string,
  today: string = todayKey(),
): string {
  const diff = diffInDays(key, today);
  if (diff === 0) return 'Сегодня';
  if (diff === -1) return 'Вчера';
  if (diff === 1) return 'Завтра';
  if (diff > 1 && diff < 7) {
    return `${WEEKDAY_LONG[getDayIndexFromKey(key)]}, ${formatDateShort(key)}`;
  }
  const date = fromKey(key);
  const sameYear = date.getFullYear() === fromKey(today).getFullYear();
  return sameYear
    ? formatDateShort(key)
    : formatDateWithYear(key);
}

export function formatWeekTitle(
  weekStartKey: string,
  today: string = todayKey(),
): string {
  const currentStart = toKey(startOfWeek(fromKey(today)));
  const weeks = Math.round(diffInDays(weekStartKey, currentStart) / 7);
  if (weeks === 0) return 'Эта неделя';
  if (weeks === -1) return 'Прошлая неделя';
  if (weeks === 1) return 'Следующая неделя';
  return formatWeekRange(weekStartKey, today);
}

export function formatWeekRange(
  weekStartKey: string,
  today: string = todayKey(),
): string {
  const start = fromKey(weekStartKey);
  const end = addDays(start, 6);
  const currentYear = fromKey(today).getFullYear();
  const sameMonth = start.getMonth() === end.getMonth();
  const sameYear = start.getFullYear() === end.getFullYear();

  let range: string;
  if (sameMonth) {
    range = `${start.getDate()}–${end.getDate()} ${
      MONTHS_GEN[end.getMonth()]
    }`;
  } else {
    range = `${start.getDate()} ${MONTHS_GEN[start.getMonth()]} – ${end.getDate()} ${
      MONTHS_GEN[end.getMonth()]
    }`;
  }

  if (!sameYear) {
    return `${start.getDate()} ${MONTHS_GEN[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${
      MONTHS_GEN[end.getMonth()]
    } ${end.getFullYear()}`;
  }
  if (end.getFullYear() !== currentYear) {
    return `${range} ${end.getFullYear()}`;
  }
  return range;
}

export function pluralRu(
  n: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(n);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

export function daysWord(n: number): string {
  return pluralRu(n, 'день', 'дня', 'дней');
}

export function habitsWord(n: number): string {
  return pluralRu(n, 'привычка', 'привычки', 'привычек');
}

export function stepsWord(n: number): string {
  return pluralRu(n, 'шаг', 'шага', 'шагов');
}

export function formatNumber(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function scheduleLabel(days: number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Каждый день';
  if (sorted.length === 5 && sorted.every((d) => d <= 4)) return 'По будням';
  if (sorted.length === 2 && sorted[0] === 5 && sorted[1] === 6) {
    return 'По выходным';
  }
  if (sorted.length === 0) return 'Без расписания';
  return sorted.map((d) => WEEKDAY_SHORT[d]).join(', ');
}

export function isSameDays(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => x - y);
  const sortedB = [...b].sort((x, y) => x - y);
  return sortedA.every((value, index) => value === sortedB[index]);
}
