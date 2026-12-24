import { Box, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import {
  SLEEP_WIDGET_DEFAULT_PROPS,
  toAndroidWidgetProps,
  type SleepWidgetProps,
} from './types';

/**
 * Android home screen widget (4×2 cells): last night's sleep, 7-day average,
 * streak and a compact week bar chart. Everything the runtime needs lives
 * inside the `'widget'` function body — only props and `environment` come
 * from outside.
 */
const SleepWidgetLayout = (
  props: SleepWidgetProps,
  environment: WidgetEnvironment,
) => {
  'widget';

  const dark = environment.colorScheme !== 'light';
  const bg = dark ? '#17171A' : '#F6F4EF';
  const ink = dark ? '#F6F5F2' : '#17171A';
  const muted = dark ? '#9A999F' : '#6C6B68';
  const track = dark ? '#2B2B30' : '#DCD8D0';
  const pillBg = dark ? '#242428' : '#E7E3DB';

  const levelColors = dark
    ? ['#FF6369', '#1F8756', '#2FA865', '#7CDB9F', '#F2C052']
    : ['#E5484D', '#1E6B45', '#3BA56A', '#8BDBAA', '#F0B43C'];
  const levelInk = dark
    ? ['#1B0708', '#F2FAF5', '#F2FAF5', '#06210F', '#2B2110']
    : ['#FFFFFF', '#FFFFFF', '#06210F', '#0E2C1A', '#2B2110'];

  const levelOf = (hours: number | null): number => {
    if (hours == null || !(hours > 0)) return 0;
    if (hours < 6) return 1;
    if (hours < 7) return 2;
    if (hours < 8) return 3;
    if (hours < 9) return 4;
    return 5;
  };
  const colorFor = (hours: number | null): string => {
    const level = levelOf(hours);
    return level > 0 ? levelColors[level - 1] : track;
  };
  const valueText = (hours: number | null): string => {
    if (hours == null) return '—';
    const rounded = Math.round(hours * 2) / 2;
    return Number.isInteger(rounded)
      ? String(rounded)
      : rounded.toFixed(1).replace('.', ',');
  };
  const durationText = (hours: number | null): string => {
    if (hours == null) return '—';
    const total = Math.max(0, Math.round(hours * 60));
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h === 0) return `${m}м`;
    if (m === 0) return `${h}ч`;
    return `${h}ч${m < 10 ? '0' : ''}${m}м`;
  };
  const nightsWord = (n: number): string => {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'ночь';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
      return 'ночи';
    }
    return 'ночей';
  };
  const barHeight = (hours: number | null): number => {
    if (hours == null) return 6;
    const clamped = Math.min(11, Math.max(3, hours));
    return Math.round(6 + ((clamped - 3) / 8) * 18);
  };

  const toHours = (value: number | null | undefined): number | null =>
    typeof value === 'number' && value > 0 ? value : null;
  const hours = toHours(props.hours);
  const avg7 = toHours(props.avg7);
  const week =
    props.weekHours && props.weekHours.length === 7
      ? props.weekHours.map(toHours)
      : [null, null, null, null, null, null, null];
  const level = levelOf(hours);
  const pillColor = level > 0 ? levelColors[level - 1] : pillBg;
  const pillInk = level > 0 ? levelInk[level - 1] : muted;

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        cornerRadius(24),
        background(bg),
        paddingAll(12),
        openURL('ritual://sleep'),
      ]}
    >
      <Row
        modifiers={[fillMaxWidth()]}
        horizontalArrangement="spaceBetween"
        verticalAlignment="top"
      >
        <Column verticalArrangement={{ spacedBy: 2 }}>
          <Text
            color={muted}
            style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.6 }}
          >
            ПРОШЛАЯ НОЧЬ
          </Text>
          <Row verticalAlignment="bottom">
            <Text
              color={ink}
              style={{ fontSize: 28, fontWeight: '800', lineHeight: 32 }}
            >
              {valueText(hours)}
            </Text>
            {hours != null ? (
              <Text
                color={muted}
                modifiers={[padding(3, 0, 0, 4)]}
                style={{ fontSize: 13, fontWeight: '700' }}
              >
                ч
              </Text>
            ) : null}
          </Row>
          <Text
            color={pillInk}
            modifiers={[
              cornerRadius(10),
              background(pillColor),
              padding(7, 2, 7, 2),
            ]}
            style={{ fontSize: 10, fontWeight: '700' }}
          >
            {props.quality}
          </Text>
        </Column>

        <Column
          horizontalAlignment="end"
          verticalArrangement={{ spacedBy: 1 }}
        >
          <Text
            color={muted}
            style={{ fontSize: 9, fontWeight: '700', letterSpacing: 0.4 }}
          >
            СРЕДНЕЕ 7 ДНЕЙ
          </Text>
          <Text color={ink} style={{ fontSize: 16, fontWeight: '800' }}>
            {durationText(avg7)}
          </Text>
          <Text color={muted} style={{ fontSize: 10, fontWeight: '500' }}>
            {props.streak > 0
              ? `серия ${props.streak} ${nightsWord(props.streak)}`
              : props.nights7 > 0
                ? `${props.nights7} ${nightsWord(props.nights7)}`
                : 'нет записей'}
          </Text>
        </Column>
      </Row>

      <Spacer modifiers={[height(8)]} />

      <Row
        modifiers={[fillMaxWidth()]}
        horizontalArrangement="spaceBetween"
        verticalAlignment="bottom"
      >
        {week.map((hours, index) => (
          <Box
            key={`bar-${index}`}
            modifiers={[
              width(26),
              height(barHeight(hours)),
              cornerRadius(4),
              background(colorFor(hours)),
            ]}
          />
        ))}
      </Row>
    </Column>
  );
};

const SleepWidget = createWidget<SleepWidgetProps>(
  'SleepWidget',
  SleepWidgetLayout,
  toAndroidWidgetProps(SLEEP_WIDGET_DEFAULT_PROPS),
);

export default SleepWidget;
