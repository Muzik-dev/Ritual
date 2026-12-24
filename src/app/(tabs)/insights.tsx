import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CheckCheck,
  ChevronRight,
  Flame,
  Plus,
  TrendingUp,
  Trophy,
} from 'lucide-react-native';
import { HabitGlyph } from '@/components/HabitGlyph';
import { MascotTile } from '@/components/Mascot';
import { ProgressRing } from '@/components/ProgressRing';
import { Screen } from '@/components/Screen';
import {
  WEEKDAY_SHORT,
  addDaysKey,
  daysWord,
  fromKey,
  habitsWord,
  startOfWeek,
  toKey,
  todayKey as getTodayKey,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import {
  activeHabits,
  dayStats,
  habitRangeStats,
  rangeTotals,
  recentDayStats,
  totalDoneAcrossHabits,
  visitBestStreak,
  visitStreak,
} from '@/store/selectors';
import { fonts, habitColor, layout } from '@/theme/theme';
import { text } from '@/theme/typography';
import { hapticImpact } from '@/utils/haptics';
import {
  EASE_OUT_CUBIC,
  useAnimatedFraction,
  useAnimatedValue,
  useReducedMotion,
} from '@/utils/motion';

function activityColor(level: number, isDark: boolean, zero: string): string {
  const ramp = isDark
    ? ['#2B2B2F', '#1C3A2D', '#1F5A3D', '#278A58', '#31C275']
    : ['#E4E2DC', '#CBEBD8', '#93DAB2', '#4FC48B', '#1EA45F'];
  return level <= 0 ? zero : ramp[level];
}

interface WeeklyBarProps {
  /** 0..1 share of scheduled habits done on that day. */
  fraction: number;
  /** Target fill height in px. */
  height: number;
  color: string;
  trackColor: string;
  /** Stagger on first mount, ms. */
  delay: number;
}

/** Vertical bar of the "last 7 days" chart. Grows from the bottom on mount. */
function WeeklyBar({
  fraction,
  height,
  color,
  trackColor,
  delay,
}: WeeklyBarProps) {
  const reduced = useReducedMotion();
  const grow = useAnimatedValue(0);
  const firstRun = useRef(true);

  useEffect(() => {
    if (reduced) {
      grow.setValue(height);
      return;
    }
    const startDelay = firstRun.current ? delay : 0;
    firstRun.current = false;
    const animation = Animated.timing(grow, {
      toValue: height,
      duration: 480,
      delay: startDelay,
      easing: EASE_OUT_CUBIC,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [grow, height, delay, reduced]);

  return (
    <View style={[styles.barTrack, { backgroundColor: trackColor }]}>
      {fraction > 0 ? (
        <Animated.View
          style={[
            styles.barFill,
            { height: grow, backgroundColor: color },
          ]}
        />
      ) : null}
    </View>
  );
}

interface HabitRateBarProps {
  /** 0..1 completion rate over the last 7 days. */
  fraction: number;
  color: string;
  trackColor: string;
}

/** Thin progress line in the per-habit list. */
function HabitRateBar({ fraction, color, trackColor }: HabitRateBarProps) {
  const fill = useAnimatedFraction(fraction, 520);
  const width = fill.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.habitTrack, { backgroundColor: trackColor }]}>
      <Animated.View
        style={[styles.habitFill, { width, backgroundColor: color }]}
      />
    </View>
  );
}

export default function InsightsScreen() {
  const { habits, completions, visits, colors, isDark, settings } = useHabits();
  const insets = useSafeAreaInsets();
  const today = getTodayKey();

  const data = useMemo(() => {
    const todayStats = dayStats(habits, completions, today);
    const active = activeHabits(habits);
    const last7 = recentDayStats(habits, completions, today, 7);
    const last7Totals = rangeTotals(habits, completions, today, 7);
    const monthTotals = rangeTotals(habits, completions, today, 30);
    const allDone = totalDoneAcrossHabits(habits, completions, today);
    const habitRows = active.map((habit) => {
      const stats = habitRangeStats(
        habit,
        completions,
        addDaysKey(today, -6),
        today,
      );
      return { habit, ...stats };
    });

    // Activity map: 5 rows of weeks, Monday → Sunday.
    const currentMonday = startOfWeek(fromKey(today));
    const mapStart = addDaysKey(toKey(currentMonday), -28);
    const weeks = Array.from({ length: 5 }, (_, weekIndex) =>
      Array.from({ length: 7 }, (_, dayIndex) => {
        const dateKey = addDaysKey(mapStart, weekIndex * 7 + dayIndex);
        const stats = dayStats(habits, completions, dateKey);
        let level = 0;
        if (stats.total > 0 && stats.completed > 0) {
          level = stats.allDone
            ? 4
            : stats.fraction >= 0.67
              ? 3
              : stats.fraction >= 0.34
                ? 2
                : 1;
        }
        return {
          dateKey,
          level,
          future: dateKey > today,
          isToday: dateKey === today,
        };
      }),
    );

    return {
      todayStats,
      active,
      last7,
      last7Totals,
      monthTotals,
      allDone,
      habitRows,
      weeks,
      streak: visitStreak(visits, today),
      best: visitBestStreak(visits, today),
    };
  }, [habits, completions, visits, today]);

  const {
    todayStats,
    active,
    last7,
    last7Totals,
    monthTotals,
    allDone,
    habitRows,
    weeks,
    streak,
    best,
  } = data;

  const hasNoData = active.length === 0 && allDone === 0;
  const remaining = Math.max(0, todayStats.total - todayStats.completed);
  const percentToday = Math.round(todayStats.fraction * 100);
  const last7Percent = Math.round(last7Totals.rate * 100);
  const monthPercent = Math.round(monthTotals.rate * 100);

  const heroText = allDone ? colors.inverseText : colors.inverseText;
  const heroMuted = colors.inverseMuted;
  const heroAccent = isDark ? '#17814A' : '#3AD187';
  const heroTrack = isDark ? '#DDDBD4' : '#303033';

  const quickStats = [
    {
      key: 'streak',
      label: 'Серия',
      value: String(streak),
      unit: daysWord(streak),
      note: 'заходов подряд',
      Icon: Flame,
      tint: 'orange' as const,
      solidIcon: true,
    },
    {
      key: 'best',
      label: 'Рекорд',
      value: String(best),
      unit: daysWord(best),
      note: 'лучшая серия',
      Icon: Trophy,
      tint: 'yellow' as const,
      solidIcon: false,
    },
    {
      key: 'week',
      label: 'За 7 дней',
      value: `${last7Percent}%`,
      unit: '',
      note: `${last7Totals.completed} из ${last7Totals.scheduled} отметок`,
      Icon: TrendingUp,
      tint: 'green' as const,
      solidIcon: false,
    },
    {
      key: 'total',
      label: 'За 30 дней',
      value: `${monthPercent}%`,
      unit: '',
      note: `Всего отметок: ${allDone}`,
      Icon: CheckCheck,
      tint: 'purple' as const,
      solidIcon: false,
    },
  ];

  function heroSubtitle(): string {
    if (active.length === 0) return 'Добавь привычку, чтобы начать';
    if (todayStats.total === 0) return 'Сегодня по расписанию свободный день';
    if (todayStats.allDone) return 'Идеальный день — всё выполнено!';
    return `Осталось ${remaining} ${habitsWord(remaining)}`;
  }

  return (
    <Screen withDecor>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
      >
        <Text style={[text.hero, { color: colors.ink }]}>Обзор</Text>
        <Text
          style={[text.small, { color: colors.inkSecondary, marginTop: 4 }]}
        >
          Твой ритм и прогресс в цифрах
        </Text>

        {hasNoData ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: colors.dashed },
            ]}
          >
            <MascotTile size={62} radius={21} style={styles.emptyIcon} />
            <Text
              style={[
                text.h3,
                { color: colors.ink, textAlign: 'center' },
              ]}
            >
              Здесь появится твой прогресс
            </Text>
            <Text
              style={[
                text.body,
                { color: colors.inkSecondary, textAlign: 'center' },
              ]}
            >
              Создай первую привычку и отмечай её каждый день — графики, серии и
              карта активности оживут сами.
            </Text>
            <Pressable
              onPress={() => {
                hapticImpact(settings.haptics);
                router.push('/new-habit');
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.emptyButton,
                { backgroundColor: colors.inverse },
                pressed && { opacity: 0.86 },
              ]}
            >
              <Plus color={colors.inverseText} size={19} strokeWidth={2.5} />
              <Text style={[text.smallSemibold, { color: colors.inverseText }]}>
                Добавить привычку
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Hero progress card */}
            <View
              style={[
                styles.heroCard,
                { backgroundColor: colors.inverse },
              ]}
            >
              <View style={styles.heroTopRow}>
                <Text style={[text.overline, { color: heroMuted }]}>
                  Сегодня
                </Text>
                <View style={styles.heroStreak}>
                  <Flame
                    color={colors.orange}
                    fill={colors.orange}
                    size={17}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      text.caption,
                      { color: heroText, fontSize: 12.5 },
                    ]}
                  >
                    серия {streak} {daysWord(streak)}
                  </Text>
                </View>
              </View>

              <View style={styles.heroMain}>
                <ProgressRing
                  size={104}
                  strokeWidth={9}
                  progress={todayStats.fraction}
                  color={heroAccent}
                  trackColor={heroTrack}
                >
                  <Text style={[styles.heroPercent, { color: heroText }]}>
                    {percentToday}%
                  </Text>
                </ProgressRing>
                <View style={styles.heroInfo}>
                  <Text style={[styles.heroBig, { color: heroText }]}>
                    {todayStats.completed} из {todayStats.total}
                  </Text>
                  <Text style={[text.small, { color: heroMuted }]}>
                    привычек выполнено
                  </Text>
                  <Text
                    style={[
                      text.smallSemibold,
                      { color: heroText, marginTop: 8 },
                    ]}
                  >
                    {heroSubtitle()}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick stats */}
            <View style={styles.quickGrid}>
              {quickStats.map((item) => {
                const tone = habitColor(item.tint, isDark);
                const Icon = item.Icon;
                return (
                  <View
                    key={item.key}
                    style={[
                      styles.quickCard,
                      { backgroundColor: colors.surface },
                    ]}
                  >
                    <View style={styles.quickTop}>
                      <View
                        style={[
                          styles.quickIcon,
                          { backgroundColor: tone.soft },
                        ]}
                      >
                        <Icon
                          color={tone.main}
                          fill={
                            item.solidIcon && item.key === 'streak'
                              ? tone.main
                              : 'none'
                          }
                          size={17}
                          strokeWidth={2.3}
                        />
                      </View>
                      <Text
                        style={[
                          text.caption,
                          { color: colors.inkSecondary },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </View>
                    <View style={styles.quickValueRow}>
                      <Text
                        style={[styles.quickValue, { color: colors.ink }]}
                      >
                        {item.value}
                      </Text>
                      {item.unit ? (
                        <Text
                          style={[text.small, { color: colors.inkMuted }]}
                        >
                          {item.unit}
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      numberOfLines={2}
                      style={[text.caption, { color: colors.inkMuted }]}
                    >
                      {item.note}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Weekly bars */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                Последние 7 дней
              </Text>
              <View
                style={[
                  styles.sectionBadge,
                  { backgroundColor: colors.greenSoft },
                ]}
              >
                <Text style={[text.caption, { color: colors.greenText }]}>
                  {last7Percent}%
                </Text>
              </View>
            </View>
            <View
              style={[styles.chartCard, { backgroundColor: colors.surface }]}
            >
              <View style={styles.chartRow}>
                {last7.map((point, index) => {
                  const date = fromKey(point.dateKey);
                  const weekday = WEEKDAY_SHORT[(date.getDay() + 6) % 7];
                  const isToday = point.dateKey === today;
                  const barHeight =
                    point.fraction > 0
                      ? Math.max(6, Math.round(point.fraction * 104))
                      : 0;
                  return (
                    <View key={point.dateKey} style={styles.chartColumn}>
                      <Text
                        style={[
                          styles.chartValue,
                          {
                            color: isToday
                              ? colors.ink
                              : point.fraction > 0
                                ? colors.inkSecondary
                                : colors.inkMuted,
                          },
                        ]}
                      >
                        {Math.round(point.fraction * 100)}%
                      </Text>
                      <WeeklyBar
                        fraction={point.fraction}
                        height={barHeight}
                        color={isToday ? colors.ink : colors.green}
                        trackColor={colors.surfaceStrong}
                        delay={index * 45}
                      />
                      <Text
                        style={[
                          styles.chartDay,
                          {
                            color: isToday ? colors.ink : colors.inkMuted,
                          },
                        ]}
                      >
                        {weekday}
                      </Text>
                      <View
                        style={[
                          styles.todayDot,
                          {
                            backgroundColor: isToday
                              ? colors.orange
                              : 'transparent',
                          },
                        ]}
                      />
                    </View>
                  );
                })}
              </View>
              <Text
                style={[
                  text.small,
                  { color: colors.inkSecondary, marginTop: 8 },
                ]}
              >
                {last7Totals.scheduled > 0
                  ? `Выполнено ${last7Totals.completed} из ${last7Totals.scheduled} запланированных привычек за неделю.`
                  : 'На этой неделе пока не было запланированных привычек.'}
              </Text>
            </View>

            {/* Activity map */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                Карта активности
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                5 недель
              </Text>
            </View>
            <View
              style={[styles.mapCard, { backgroundColor: colors.surface }]}
            >
              <View style={styles.mapLabels} accessible={false}>
                {WEEKDAY_SHORT.map((label) => (
                  <Text
                    key={label}
                    style={[styles.mapLabel, { color: colors.inkMuted }]}
                  >
                    {label}
                  </Text>
                ))}
              </View>
              <View accessible={false} style={styles.mapGrid}>
                {weeks.map((week, weekIndex) => (
                  <View key={weekIndex} style={styles.mapRow}>
                    {week.map((cell) => (
                      <View
                        key={cell.dateKey}
                        style={[
                          styles.mapCell,
                          {
                            backgroundColor: activityColor(
                              cell.level,
                              isDark,
                              colors.surfaceStrong,
                            ),
                            opacity: cell.future ? 0.4 : 1,
                            borderColor: cell.isToday
                              ? isDark
                                ? colors.white
                                : colors.ink
                              : 'transparent',
                          },
                        ]}
                      />
                    ))}
                  </View>
                ))}
              </View>
              <View style={styles.legendRow}>
                <Text style={[text.caption, { color: colors.inkMuted }]}>
                  Меньше
                </Text>
                {[0, 1, 2, 3, 4].map((level) => (
                  <View
                    key={level}
                    style={[
                      styles.legendCell,
                      {
                        backgroundColor: activityColor(
                          level,
                          isDark,
                          colors.surfaceStrong,
                        ),
                      },
                    ]}
                  />
                ))}
                <Text style={[text.caption, { color: colors.inkMuted }]}>
                  Больше
                </Text>
              </View>
            </View>

            {/* Per-habit progress */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                По привычкам
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                за 7 дней
              </Text>
            </View>
            {habitRows.length === 0 ? (
              <View
                style={[
                  styles.noHabitsCard,
                  { backgroundColor: colors.surface },
                ]}
              >
                <Text style={[text.body, { color: colors.inkSecondary }]}>
                  Все привычки в архиве. Верни их или создай новую, чтобы
                  продолжить ритм.
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.habitListCard,
                  { backgroundColor: colors.surface },
                ]}
              >
                {habitRows.map((row, index) => {
                  const accent = habitColor(
                    row.habit.color,
                    isDark,
                    row.habit.customColor,
                  );
                  const percent = Math.round(row.rate * 100);
                  return (
                    <React.Fragment key={row.habit.id}>
                      {index > 0 ? (
                        <View
                          style={[
                            styles.listDivider,
                            { backgroundColor: colors.border },
                          ]}
                        />
                      ) : null}
                      <Pressable
                        onPress={() => router.push(`/habit/${row.habit.id}`)}
                        accessibilityRole="button"
                        accessibilityLabel={`${row.habit.name}: ${percent}%`}
                        style={({ pressed }) => [
                          styles.habitRow,
                          pressed && { opacity: 0.65 },
                        ]}
                      >
                        <View
                          style={[
                            styles.habitIcon,
                            { backgroundColor: accent.soft },
                          ]}
                        >
                          <HabitGlyph
                            name={row.habit.icon}
                            imageUri={row.habit.imageUri}
                            color={accent.main}
                            size={21}
                            strokeWidth={2.3}
                          />
                        </View>
                        <View style={styles.habitBody}>
                          <Text
                            numberOfLines={1}
                            style={[text.smallSemibold, { color: colors.ink, fontSize: 14.5 }]}
                          >
                            {row.habit.name}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[text.caption, { color: colors.inkMuted }]}
                          >
                            {row.scheduled > 0
                              ? `${row.done} из ${row.scheduled} по расписанию`
                              : 'Нет дней по расписанию'}
                          </Text>
                          <HabitRateBar
                            fraction={row.rate}
                            color={accent.main}
                            trackColor={colors.track}
                          />
                        </View>
                        <Text
                          style={[styles.habitPercent, { color: colors.ink }]}
                        >
                          {percent}%
                        </Text>
                        <ChevronRight
                          color={colors.inkMuted}
                          size={18}
                          strokeWidth={2.2}
                        />
                      </Pressable>
                    </React.Fragment>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.gutter,
    paddingBottom: 36,
  },
  heroCard: {
    marginTop: 22,
    borderRadius: 28,
    padding: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroStreak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 16,
  },
  heroPercent: {
    fontFamily: fonts.extrabold,
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.6,
  },
  heroInfo: {
    flex: 1,
    minWidth: 0,
  },
  heroBig: {
    fontFamily: fonts.extrabold,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.7,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  quickCard: {
    flexGrow: 1,
    flexBasis: '46%',
    borderRadius: 22,
    padding: 14,
    minHeight: 114,
    gap: 5,
  },
  quickTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  quickIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 2,
  },
  quickValue: {
    fontFamily: fonts.extrabold,
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.7,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  sectionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  chartCard: {
    borderRadius: 24,
    padding: 16,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
  },
  chartValue: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    lineHeight: 15,
    marginBottom: 6,
  },
  barTrack: {
    width: '100%',
    maxWidth: 26,
    height: 104,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 10,
  },
  chartDay: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 7,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
  mapCard: {
    borderRadius: 24,
    padding: 14,
  },
  mapLabels: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
    paddingHorizontal: 1,
  },
  mapLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    lineHeight: 14,
  },
  mapGrid: {
    gap: 6,
  },
  mapRow: {
    flexDirection: 'row',
    gap: 6,
  },
  mapCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 12,
  },
  legendCell: {
    width: 12,
    height: 12,
    borderRadius: 4,
  },
  habitListCard: {
    borderRadius: 24,
    paddingHorizontal: 14,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
  },
  habitIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitBody: {
    flex: 1,
    minWidth: 0,
  },
  habitTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 7,
  },
  habitFill: {
    height: '100%',
    borderRadius: 3,
  },
  habitPercent: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
    lineHeight: 18,
    minWidth: 38,
    textAlign: 'right',
  },
  listDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 50,
  },
  noHabitsCard: {
    borderRadius: 24,
    padding: 18,
  },
  emptyCard: {
    marginTop: 28,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 26,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyIcon: {
    marginBottom: 2,
  },
  emptyButton: {
    marginTop: 10,
    height: 48,
    paddingHorizontal: 20,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
});
