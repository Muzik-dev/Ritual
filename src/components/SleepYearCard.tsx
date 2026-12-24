import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Hourglass,
  LucideIcon,
  MoonStar,
  Trophy,
} from 'lucide-react-native';
import { MONTHS_SHORT, formatNumber } from '@/store/date';
import {
  SLEEP_LEVELS,
  formatSleepDuration,
  sleepCellLabel,
  sleepYearStats,
  sleepYearWeeks,
  sleepWord,
  type SleepMapCell,
} from '@/store/sleep';
import type { SleepLogs } from '@/store/types';
import { sleepTone, sleepYearCardPalette as P } from '@/theme/sleep';
import { fonts } from '@/theme/theme';
import { EASE_OUT_QUAD, useEntrance } from '@/utils/motion';

interface SleepYearCardProps {
  year: number;
  logs: SleepLogs;
  today: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onPressDay: (dateKey: string) => void;
}

interface YearMetric {
  key: string;
  label: string;
  value: string;
  unit: string;
  Icon: LucideIcon;
  tint: string;
}

const WEEKDAY_MARKS: { index: number; label: string }[] = [
  { index: 0, label: 'Пн' },
  { index: 2, label: 'Ср' },
  { index: 4, label: 'Пт' },
  { index: 6, label: 'Вс' },
];

const CELL_GAP = 1.5;
const AXIS_WIDTH = 18;
const MONTH_ROW_HEIGHT = 14;

// Phone layout: larger cells in a horizontal scroller with a fixed weekday axis.
const PHONE_BREAKPOINT = 600;
const PHONE_CELL_SIZE = 14;
const PHONE_CELL_GAP = 2.5;
const PHONE_AXIS_WIDTH = 22;
const PHONE_MONTH_ROW_HEIGHT = 18;

/**
 * Fixed-dark yearly sleep card in the spirit of a contribution heatmap:
 * four year metrics, a 53-week grid with month / weekday axes and a legend.
 * The card stays dark in both themes, so its colors always use the dark scale.
 * On phones the grid becomes a horizontal scroller with bigger cells that
 * opens on the current week.
 */
export function SleepYearCard({
  year,
  logs,
  today,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onPressDay,
}: SleepYearCardProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [cardWidth, setCardWidth] = useState(0);
  const [scrollWidth, setScrollWidth] = useState(0);
  // Use the card's own width so the compact phone layout also kicks in when
  // the app sits in a narrow column on a wide desktop window.
  const isPhone =
    (cardWidth > 0 ? cardWidth : windowWidth) < PHONE_BREAKPOINT;
  const gap = isPhone ? PHONE_CELL_GAP : CELL_GAP;
  const monthRowHeight = isPhone ? PHONE_MONTH_ROW_HEIGHT : MONTH_ROW_HEIGHT;

  const weeks = useMemo(
    () => sleepYearWeeks(year, logs, today),
    [year, logs, today],
  );
  const stats = useMemo(
    () => sleepYearStats(logs, year, today),
    [logs, year, today],
  );
  const reveal = useEntrance(650, EASE_OUT_QUAD);
  const [trackWidth, setTrackWidth] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const columnCount = weeks.length;
  const cellSize = isPhone
    ? PHONE_CELL_SIZE
    : trackWidth > 0
      ? (trackWidth - CELL_GAP * (columnCount - 1)) / columnCount
      : 0;
  const gridHeight = cellSize > 0 ? cellSize * 7 + gap * 6 : 0;
  const gridWidth =
    cellSize > 0 ? cellSize * columnCount + gap * (columnCount - 1) : 0;

  const todayWeekIndex = useMemo(
    () => weeks.findIndex((week) => week.some((cell) => cell.isToday)),
    [weeks],
  );

  useEffect(() => {
    if (!isPhone || todayWeekIndex < 0 || cellSize <= 0) return;
    const timer = setTimeout(() => {
      // Center the current week roughly in the middle of the visible strip.
      const visible = scrollWidth > 0 ? scrollWidth : cardWidth - 40;
      const x = Math.max(
        0,
        todayWeekIndex * (cellSize + gap) - visible / 2 + cellSize * 2,
      );
      scrollRef.current?.scrollTo({ x, animated: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [
    isPhone,
    todayWeekIndex,
    cellSize,
    gap,
    scrollWidth,
    cardWidth,
  ]);

  const monthLabels = useMemo(() => {
    const labels: { weekIndex: number; month: number }[] = [];
    weeks.forEach((week, weekIndex) => {
      for (const cell of week) {
        if (cell.inYear && cell.dateKey.endsWith('-01')) {
          labels.push({
            weekIndex,
            month: Number(cell.dateKey.slice(5, 7)) - 1,
          });
        }
      }
    });
    return labels;
  }, [weeks]);

  const metrics: YearMetric[] = [
    {
      key: 'nights',
      label: 'ночей',
      value: String(stats.nights),
      unit: '',
      Icon: MoonStar,
      tint: P.iconPurple,
    },
    {
      key: 'avg',
      label: 'средний сон',
      value:
        stats.avgHours != null ? formatSleepDuration(stats.avgHours) : '—',
      unit: '',
      Icon: Clock,
      tint: P.iconBlue,
    },
    {
      key: 'top',
      label: 'топ спящих',
      value: stats.topPercent != null ? `${stats.topPercent}%` : '—',
      unit: '',
      Icon: Trophy,
      tint: P.iconAmber,
    },
    {
      key: 'total',
      label: 'всего сна',
      value: formatNumber(stats.totalHours),
      unit: 'ч',
      Icon: Hourglass,
      tint: P.iconOrange,
    },
  ];

  function handleTrackLayout(event: LayoutChangeEvent) {
    const next = Math.round(event.nativeEvent.layout.width * 100) / 100;
    setTrackWidth((previous) =>
      Math.abs(previous - next) > 0.5 ? next : previous,
    );
  }

  function renderCell(cell: SleepMapCell) {
    if (!cell.inYear) {
      return (
        <View key={cell.dateKey} style={{ width: cellSize, height: cellSize }} />
      );
    }
    const tone = sleepTone(cell.level, true);
    const backgroundColor = tone
      ? tone.main
      : cell.future
        ? P.future
        : P.track;
    return (
      <Pressable
        key={cell.dateKey}
        disabled={cell.future}
        onPress={() => onPressDay(cell.dateKey)}
        accessibilityRole="button"
        accessibilityState={{ disabled: cell.future }}
        accessibilityLabel={sleepCellLabel(cell)}
        style={({ pressed }) => [
          styles.cell,
          {
            width: cellSize,
            height: cellSize,
            borderRadius: Math.max(
              1.5,
              Math.min(isPhone ? 4 : 3.5, cellSize * 0.34),
            ),
            backgroundColor,
            opacity: cell.future ? 0.55 : pressed ? 0.6 : 1,
            borderWidth: cell.isToday ? 1 : 0,
            borderColor: P.todayRing,
          },
        ]}
      />
    );
  }

  function renderMonthLabels(phone: boolean) {
    if (cellSize <= 0) return null;
    return monthLabels.map((label) => (
      <Text
        key={`${label.weekIndex}-${label.month}`}
        style={[
          styles.monthLabel,
          phone && styles.monthLabelPhone,
          {
            left: label.weekIndex * (cellSize + gap) - 1,
          },
        ]}
      >
        {MONTHS_SHORT[label.month]}
      </Text>
    ));
  }

  function renderWeekdayAxis(phone: boolean) {
    if (cellSize <= 0) return null;
    return WEEKDAY_MARKS.map((mark) => (
      <Text
        key={mark.label}
        style={[
          styles.axisLabel,
          phone && styles.axisLabelPhone,
          {
            top: mark.index * (cellSize + gap) + cellSize / 2 - (phone ? 6 : 5),
          },
        ]}
      >
        {mark.label}
      </Text>
    ));
  }

  return (
    <View
      style={[styles.card, isPhone && styles.cardPhone]}
      onLayout={(event) => {
        const next = Math.round(event.nativeEvent.layout.width);
        setCardWidth((previous) =>
          Math.abs(previous - next) > 1 ? next : previous,
        );
      }}
    >
      {/* Year metrics */}
      <View style={isPhone ? styles.metricsGridPhone : styles.metricsRow}>
        {metrics.map((metric) => {
          const Icon = metric.Icon;
          const valueStyle = isPhone
            ? [
                styles.metricValuePhone,
                metric.value.length > 6 && styles.metricValuePhoneCompact,
              ]
            : [
                styles.metricValue,
                metric.value.length > 5 && styles.metricValueCompact,
              ];
          return (
            <View
              key={metric.key}
              style={isPhone ? styles.metricPhone : styles.metric}
            >
              <Icon
                color={metric.tint}
                size={isPhone ? 19 : 15}
                strokeWidth={2.3}
              />
              <View
                style={[
                  styles.metricValueRow,
                  isPhone && styles.metricValueRowPhone,
                ]}
              >
                <Text numberOfLines={1} style={valueStyle}>
                  {metric.value}
                </Text>
                {metric.unit ? (
                  <Text
                    style={[
                      styles.metricUnit,
                      isPhone && styles.metricUnitPhone,
                    ]}
                  >
                    {metric.unit}
                  </Text>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.metricLabel,
                  isPhone && styles.metricLabelPhone,
                ]}
              >
                {metric.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Year switcher */}
      <View style={[styles.yearRow, isPhone && styles.yearRowPhone]}>
        <View style={styles.yearNav}>
          <Pressable
            onPress={onPrev}
            disabled={!canPrev}
            accessibilityRole="button"
            accessibilityLabel="Предыдущий год"
            accessibilityState={{ disabled: !canPrev }}
            style={({ pressed }) => [
              styles.navButton,
              isPhone && styles.navButtonPhone,
              !canPrev && styles.navDisabled,
              pressed && { opacity: 0.6 },
            ]}
          >
            <ChevronLeft
              color={P.ink}
              size={isPhone ? 22 : 18}
              strokeWidth={2.4}
            />
          </Pressable>
          <Text style={[styles.yearText, isPhone && styles.yearTextPhone]}>
            {year}
          </Text>
          <Pressable
            onPress={onNext}
            disabled={!canNext}
            accessibilityRole="button"
            accessibilityLabel="Следующий год"
            accessibilityState={{ disabled: !canNext }}
            style={({ pressed }) => [
              styles.navButton,
              isPhone && styles.navButtonPhone,
              !canNext && styles.navDisabled,
              pressed && { opacity: 0.6 },
            ]}
          >
            <ChevronRight
              color={P.ink}
              size={isPhone ? 22 : 18}
              strokeWidth={2.4}
            />
          </Pressable>
        </View>
        <Text style={[styles.yearNights, isPhone && styles.yearNightsPhone]}>
          {stats.nights} {sleepWord(stats.nights)}
        </Text>
      </View>

      {/* Heatmap */}
      <Animated.View
        style={{
          opacity: reveal,
          transform: [
            {
              translateY: reveal.interpolate({
                inputRange: [0, 1],
                outputRange: [6, 0],
              }),
            },
          ],
        }}
      >
        {isPhone ? (
          <View style={styles.mapRow}>
            <View
              style={[
                styles.axis,
                { width: PHONE_AXIS_WIDTH, marginRight: 4 },
              ]}
            >
              <View style={{ height: monthRowHeight + 2 }} />
              <View style={[styles.axisLabels, { height: gridHeight }]}>
                {renderWeekdayAxis(true)}
              </View>
            </View>
            <ScrollView
              ref={scrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.scrollTrack}
              contentContainerStyle={styles.scrollTrackContent}
              onLayout={(event) =>
                setScrollWidth(Math.round(event.nativeEvent.layout.width))
              }
            >
              <View>
                <View
                  style={[
                    styles.monthRow,
                    { height: monthRowHeight, width: gridWidth },
                  ]}
                >
                  {renderMonthLabels(true)}
                </View>
                <View
                  style={[
                    styles.grid,
                    { gap, width: gridWidth, marginTop: 2 },
                  ]}
                >
                  {weeks.map((week, weekIndex) => (
                    <View
                      key={weekIndex}
                      style={[styles.column, { gap }]}
                    >
                      {week.map(renderCell)}
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>
          </View>
        ) : (
          <View style={styles.mapRow}>
            <View style={styles.axis}>
              <View style={{ height: monthRowHeight + 2 }} />
              <View style={[styles.axisLabels, { height: gridHeight }]}>
                {renderWeekdayAxis(false)}
              </View>
            </View>

            <View style={styles.track} onLayout={handleTrackLayout}>
              <View style={[styles.monthRow, { height: monthRowHeight }]}>
                {renderMonthLabels(false)}
              </View>
              <View
                style={[
                  styles.grid,
                  { gap, marginTop: 2 },
                  cellSize <= 0 && styles.gridPlaceholder,
                ]}
              >
                {cellSize > 0
                  ? weeks.map((week, weekIndex) => (
                      <View
                        key={weekIndex}
                        style={[styles.column, { gap }]}
                      >
                        {week.map(renderCell)}
                      </View>
                    ))
                  : null}
              </View>
            </View>
          </View>
        )}

        {/* Legend */}
        <View style={[styles.legend, isPhone && styles.legendPhone]}>
          <Text style={[styles.legendTitle, isPhone && styles.legendTitlePhone]}>
            Часов сна
          </Text>
          {SLEEP_LEVELS.map((item) => {
            const tone = sleepTone(item.level, true);
            if (!tone) return null;
            return (
              <View key={item.level} style={styles.legendItem}>
                <View
                  style={[
                    styles.legendSwatch,
                    isPhone && styles.legendSwatchPhone,
                    { backgroundColor: tone.main },
                  ]}
                />
                <Text
                  style={[styles.legendText, isPhone && styles.legendTextPhone]}
                >
                  {item.short}
                </Text>
              </View>
            );
          })}
        </View>

        <Text style={[styles.hint, isPhone && styles.hintPhone]}>
          {stats.nights === 0
            ? `Пока нет записей за ${year} год. Нажми на любой день, чтобы отметить сон.`
            : isPhone
              ? 'Листай карту вбок и нажми на день, чтобы изменить запись. Норма — 7–9 часов.'
              : 'Нажми на день, чтобы изменить запись. Норма для взрослых — 7–9 часов.'}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 14,
    borderRadius: 28,
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 15,
    backgroundColor: P.background,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: P.border,
  },
  cardPhone: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 17,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  metricsGridPhone: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metric: {
    flex: 1,
    minWidth: 0,
    borderRadius: 15,
    backgroundColor: P.metric,
    paddingVertical: 9,
    paddingHorizontal: 7,
  },
  metricPhone: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 0,
    borderRadius: 18,
    backgroundColor: P.metric,
    paddingVertical: 12,
    paddingHorizontal: 13,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
    marginTop: 6,
  },
  metricValueRowPhone: {
    gap: 4,
    marginTop: 7,
  },
  metricValue: {
    fontFamily: fonts.extrabold,
    fontSize: 15.5,
    lineHeight: 19,
    letterSpacing: -0.4,
    color: P.ink,
  },
  metricValuePhone: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.7,
    color: P.ink,
  },
  metricValueCompact: {
    fontSize: 14,
    letterSpacing: -0.5,
  },
  metricValuePhoneCompact: {
    fontSize: 20,
    letterSpacing: -0.6,
  },
  metricUnit: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    lineHeight: 14,
    color: P.inkSecondary,
  },
  metricUnitPhone: {
    fontSize: 14,
    lineHeight: 18,
  },
  metricLabel: {
    fontFamily: fonts.medium,
    fontSize: 9.5,
    lineHeight: 13,
    color: P.inkMuted,
    marginTop: 1,
  },
  metricLabelPhone: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 2,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 17,
    marginBottom: 11,
  },
  yearRowPhone: {
    marginTop: 18,
    marginBottom: 12,
  },
  yearNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  navButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: P.metric,
  },
  navButtonPhone: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  navDisabled: {
    opacity: 0.32,
  },
  yearText: {
    fontFamily: fonts.extrabold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -1,
    color: P.ink,
    marginHorizontal: 5,
    minWidth: 74,
    textAlign: 'center',
  },
  yearTextPhone: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.2,
    minWidth: 88,
    marginHorizontal: 8,
  },
  yearNights: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 15,
    color: P.inkSecondary,
  },
  yearNightsPhone: {
    fontSize: 13,
    lineHeight: 18,
  },
  mapRow: {
    flexDirection: 'row',
  },
  axis: {
    width: AXIS_WIDTH,
    marginRight: 3,
  },
  axisLabels: {
    position: 'relative',
  },
  axisLabel: {
    position: 'absolute',
    left: 0,
    fontFamily: fonts.semibold,
    fontSize: 9,
    lineHeight: 10,
    color: P.inkMuted,
  },
  axisLabelPhone: {
    fontSize: 11,
    lineHeight: 12,
  },
  track: {
    flex: 1,
    minWidth: 0,
  },
  scrollTrack: {
    flex: 1,
    minWidth: 0,
  },
  scrollTrackContent: {
    paddingRight: 8,
  },
  monthRow: {
    height: MONTH_ROW_HEIGHT,
    position: 'relative',
  },
  monthLabel: {
    position: 'absolute',
    top: 0,
    width: 26,
    fontFamily: fonts.semibold,
    fontSize: 9,
    lineHeight: 13,
    color: P.inkMuted,
  },
  monthLabelPhone: {
    width: 34,
    fontSize: 11,
    lineHeight: 15,
  },
  grid: {
    flexDirection: 'row',
    gap: CELL_GAP,
    marginTop: 2,
  },
  gridPlaceholder: {
    minHeight: 72,
  },
  column: {
    flexDirection: 'column',
    gap: CELL_GAP,
  },
  cell: {
    overflow: 'hidden',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 9,
    rowGap: 5,
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: P.border,
  },
  legendPhone: {
    columnGap: 11,
    rowGap: 7,
    marginTop: 17,
    paddingTop: 13,
  },
  legendTitle: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    lineHeight: 14,
    color: P.inkSecondary,
    marginRight: 1,
  },
  legendTitlePhone: {
    fontSize: 12.5,
    lineHeight: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendSwatch: {
    width: 8,
    height: 8,
    borderRadius: 2.5,
  },
  legendSwatchPhone: {
    width: 11,
    height: 11,
    borderRadius: 3.5,
  },
  legendText: {
    fontFamily: fonts.medium,
    fontSize: 9.5,
    lineHeight: 13,
    color: P.inkMuted,
  },
  legendTextPhone: {
    fontSize: 12,
    lineHeight: 16,
    color: P.inkSecondary,
  },
  hint: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 10.5,
    lineHeight: 15,
    color: P.inkMuted,
  },
  hintPhone: {
    marginTop: 12,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
