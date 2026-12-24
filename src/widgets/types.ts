export interface SleepWidgetProps {
  /** Hours slept last night (today's entry in sleepLogs), or null. */
  hours: number | null;
  /** Quality label for the pill: «Норма», «Мало», … */
  quality: string;
  /** Average sleep over the last 7 days, or null. */
  avg7: number | null;
  nights7: number;
  /** Consecutive 7+ hour nights ending today (or yesterday). */
  streak: number;
  /** Seven nights ending today, oldest → today. */
  weekHours: (number | null)[];
}

export const SLEEP_WIDGET_DEFAULT_PROPS: SleepWidgetProps = {
  hours: null,
  quality: 'Нет отметки',
  avg7: null,
  nights7: 0,
  streak: 0,
  weekHours: [null, null, null, null, null, null, null],
};

/**
 * Android's expo-modules bridge rejects `null` values inside a
 * `Map<String, Any?>`, so nullable sleep values are sent as `0` and converted
 * back to "no entry" inside the widget layout.
 */
export function toAndroidWidgetProps(
  props: SleepWidgetProps,
): SleepWidgetProps {
  return {
    hours: props.hours ?? 0,
    quality: props.quality ?? 'Нет отметки',
    avg7: props.avg7 ?? 0,
    nights7: props.nights7,
    streak: props.streak,
    weekHours:
      props.weekHours && props.weekHours.length === 7
        ? props.weekHours.map((value) => value ?? 0)
        : [0, 0, 0, 0, 0, 0, 0],
  };
}
