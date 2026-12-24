import {
  HStack,
  RoundedRectangle,
  Spacer,
  Text,
  VStack,
} from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { SLEEP_WIDGET_DEFAULT_PROPS, type SleepWidgetProps } from './types';

/**
 * iOS home screen widget (small + medium): last night's sleep, 7-day average,
 * streak and a tiny week strip. Everything the runtime needs lives inside the
 * `'widget'` function body — only props and `environment` come from outside.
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
    return Math.round(6 + ((clamped - 3) / 8) * 22);
  };

  const week =
    props.weekHours && props.weekHours.length === 7
      ? props.weekHours
      : [null, null, null, null, null, null, null];
  const level = levelOf(props.hours);
  const pillColor = level > 0 ? levelColors[level - 1] : pillBg;
  const pillInk = level > 0 ? levelInk[level - 1] : muted;
  const isSmall = environment.widgetFamily === 'systemSmall';

  const rootModifiers = [
    containerBackground(bg, 'widget'),
    widgetURL('ritual://sleep'),
    frame({
      maxWidth: Infinity,
      maxHeight: Infinity,
      alignment: 'topLeading' as const,
    }),
  ];

  if (isSmall) {
    return (
      <VStack alignment="leading" spacing={0} modifiers={rootModifiers}>
        <Text
          modifiers={[
            font({ size: 10, weight: 'semibold', design: 'rounded' }),
            foregroundStyle(muted),
          ]}
        >
          ПРОШЛАЯ НОЧЬ
        </Text>
        <HStack
          alignment="firstTextBaseline"
          spacing={3}
          modifiers={[padding({ top: 3 })]}
        >
          <Text
            modifiers={[
              font({ size: 34, weight: 'heavy', design: 'rounded' }),
              foregroundStyle(ink),
              lineLimit(1),
              minimumScaleFactor(0.7),
            ]}
          >
            {valueText(props.hours)}
          </Text>
          {props.hours != null ? (
            <Text
              modifiers={[
                font({ size: 15, weight: 'semibold', design: 'rounded' }),
                foregroundStyle(muted),
              ]}
            >
              ч
            </Text>
          ) : null}
        </HStack>
        <Text
          modifiers={[
            font({ size: 10, weight: 'semibold', design: 'rounded' }),
            foregroundStyle(pillInk),
            padding({ horizontal: 7, vertical: 3 }),
            background(pillColor, shapes.capsule()),
            padding({ top: 2 }),
          ]}
        >
          {props.quality}
        </Text>
        <Spacer minLength={4} />
        <HStack spacing={4}>
          {week.map((hours, index) => (
            <RoundedRectangle
              key={`day-${index}`}
              cornerRadius={2.5}
              modifiers={[
                frame({ width: 8, height: 8 }),
                foregroundStyle(colorFor(hours)),
              ]}
            />
          ))}
        </HStack>
        <Text
          modifiers={[
            font({ size: 9.5, weight: 'medium', design: 'rounded' }),
            foregroundStyle(muted),
            padding({ top: 6 }),
            lineLimit(1),
            minimumScaleFactor(0.8),
          ]}
        >
          {props.streak > 0
            ? `Серия ${props.streak} ${nightsWord(props.streak)}`
            : `Среднее ${durationText(props.avg7)}`}
        </Text>
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={0} modifiers={rootModifiers}>
      <HStack
        alignment="top"
        spacing={10}
        modifiers={[frame({ maxWidth: Infinity })]}
      >
        <VStack alignment="leading" spacing={0}>
          <Text
            modifiers={[
              font({ size: 10, weight: 'semibold', design: 'rounded' }),
              foregroundStyle(muted),
            ]}
          >
            ПРОШЛАЯ НОЧЬ
          </Text>
          <HStack
            alignment="firstTextBaseline"
            spacing={3}
            modifiers={[padding({ top: 2 })]}
          >
            <Text
              modifiers={[
                font({ size: 32, weight: 'heavy', design: 'rounded' }),
                foregroundStyle(ink),
                lineLimit(1),
                minimumScaleFactor(0.7),
              ]}
            >
              {valueText(props.hours)}
            </Text>
            {props.hours != null ? (
              <Text
                modifiers={[
                  font({ size: 14, weight: 'semibold', design: 'rounded' }),
                  foregroundStyle(muted),
                ]}
              >
                ч
              </Text>
            ) : null}
          </HStack>
          <Text
            modifiers={[
              font({ size: 10, weight: 'semibold', design: 'rounded' }),
              foregroundStyle(pillInk),
              padding({ horizontal: 7, vertical: 3 }),
              background(pillColor, shapes.capsule()),
              padding({ top: 2 }),
            ]}
          >
            {props.quality}
          </Text>
        </VStack>

        <Spacer />

        <VStack alignment="leading" spacing={1}>
          <Text
            modifiers={[
              font({ size: 9.5, weight: 'semibold', design: 'rounded' }),
              foregroundStyle(muted),
            ]}
          >
            СРЕДНЕЕ 7 ДНЕЙ
          </Text>
          <Text
            modifiers={[
              font({ size: 20, weight: 'bold', design: 'rounded' }),
              foregroundStyle(ink),
              lineLimit(1),
            ]}
          >
            {durationText(props.avg7)}
          </Text>
          <Text
            modifiers={[
              font({ size: 9.5, weight: 'medium', design: 'rounded' }),
              foregroundStyle(muted),
              lineLimit(1),
            ]}
          >
            {props.nights7 > 0
              ? `${props.nights7} ${nightsWord(props.nights7)}`
              : 'нет записей'}
          </Text>
        </VStack>
      </HStack>

      <Spacer minLength={6} />

      <HStack
        alignment="bottom"
        spacing={5}
        modifiers={[frame({ maxWidth: Infinity })]}
      >
        {week.map((hours, index) => (
          <VStack key={`bar-${index}`} alignment="center" spacing={4}>
            <RoundedRectangle
              cornerRadius={3}
              modifiers={[
                frame({ width: 10, height: barHeight(hours) }),
                foregroundStyle(colorFor(hours)),
              ]}
            />
            <RoundedRectangle
              cornerRadius={2}
              modifiers={[
                frame({ width: 4, height: 4 }),
                foregroundStyle(index === 6 ? ink : muted),
              ]}
            />
          </VStack>
        ))}
        <Spacer />
        <VStack alignment="trailing" spacing={0}>
          <Text
            modifiers={[
              font({ size: 9.5, weight: 'semibold', design: 'rounded' }),
              foregroundStyle(muted),
            ]}
          >
            СЕРИЯ
          </Text>
          <HStack alignment="firstTextBaseline" spacing={3}>
            <Text
              modifiers={[
                font({ size: 18, weight: 'bold', design: 'rounded' }),
                foregroundStyle(ink),
              ]}
            >
              {String(props.streak)}
            </Text>
            <Text
              modifiers={[
                font({ size: 9.5, weight: 'medium', design: 'rounded' }),
                foregroundStyle(muted),
              ]}
            >
              {nightsWord(props.streak)}
            </Text>
          </HStack>
        </VStack>
      </HStack>
    </VStack>
  );
};

const SleepWidget = createWidget<SleepWidgetProps>(
  'SleepWidget',
  SleepWidgetLayout,
  SLEEP_WIDGET_DEFAULT_PROPS,
);

export default SleepWidget;
