import React, { useMemo, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Flame,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { BrandLogo } from '@/components/BrandLogo';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { MascotTile } from '@/components/Mascot';
import { UserAvatar } from '@/components/UserAvatar';
import { DayDot } from '@/components/DayDot';
import { HabitCard } from '@/components/HabitCard';
import { Screen } from '@/components/Screen';
import { WeekPickerModal } from '@/components/WeekPickerModal';
import { WeekStrip } from '@/components/WeekStrip';
import {
  daysWord,
  formatDayTitle,
  formatWeekTitle,
  fromKey,
  habitsWord,
  startOfWeek,
  toKey,
  todayKey as getTodayKey,
  weekKeys,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import {
  activeHabits,
  dayStats,
  getCount,
  isDoneOn,
  scheduledHabitsFor,
  visitStreak,
} from '@/store/selectors';
import { Habit } from '@/store/types';
import { fonts, layout } from '@/theme/theme';
import { shadow, text } from '@/theme/typography';
import {
  hapticImpact,
  hapticSelect,
  hapticSuccess,
  hapticWarning,
} from '@/utils/haptics';
import { usePulseOnChange } from '@/utils/motion';

interface InsightInput {
  selectedKey: string;
  today: string;
  dayTitle: string;
  scheduled: Habit[];
  active: Habit[];
  completed: number;
  total: number;
  streak: number;
}

function buildInsight({
  selectedKey,
  today,
  dayTitle,
  scheduled,
  active,
  completed,
  total,
  streak,
}: InsightInput): string {
  if (selectedKey > today) {
    if (total === 0) {
      return 'На этот день пока ничего не запланировано. Самое время добавить привычку заранее.';
    }
    return `На этот день запланировано ${total} ${habitsWord(
      total,
    )}. Отметить выполненные можно будет в сам день.`;
  }

  if (selectedKey < today) {
    if (total === 0) {
      return 'В этот день привычек по расписанию не было. Спокойный день без обязательств.';
    }
    if (completed === total) {
      return 'Отличный день в истории: все привычки по расписанию выполнены. Так и держи!';
    }
    if (completed === 0) {
      return 'В этот день отметок нет. Если что-то всё же сделано — вернись и отметь, история любит точность.';
    }
    const remaining = total - completed;
    return `${dayTitle} выполнено ${completed} из ${total}. Осталось ${remaining} ${habitsWord(
      remaining,
    )} — можно отметить задним числом.`;
  }

  if (active.length === 0) {
    return 'Добавь первую привычку — и я подскажу, с какого маленького шага начать.';
  }
  if (total === 0) {
    return 'Сегодня по расписанию свободный день. Отдохни или загляни в другой день недели.';
  }
  if (completed === total) {
    return `Идеальный день: все привычки выполнены. Серия — ${streak} ${daysWord(
      streak,
    )}. Так держать!`;
  }
  if (completed === 0) {
    return `Начни с одной привычки — например, «${scheduled[0].name}». Один маленький шаг запускает ритм.`;
  }
  const remaining = total - completed;
  const tail =
    streak > 0
      ? `, а серия уже ${streak} ${daysWord(
          streak,
        )} — не разрывай её сегодня.`
      : '. Ты уже в ритме!';
  return `Сделано ${completed} из ${total}. Осталось ${remaining} ${habitsWord(
    remaining,
  )} до идеального дня${tail}`;
}

export default function TodayScreen() {
  const {
    habits,
    completions,
    visits,
    colors,
    settings,
    quickLogHabit,
    resetQuitHabit,
  } = useHabits();
  const insets = useSafeAreaInsets();
  const today = getTodayKey();
  const [selectedKey, setSelectedKey] = useState(today);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [quitResetId, setQuitResetId] = useState<string | null>(null);

  const days = useMemo(() => weekKeys(selectedKey), [selectedKey]);
  const weekStartKey = useMemo(
    () => toKey(startOfWeek(fromKey(selectedKey))),
    [selectedKey],
  );
  const scheduled = useMemo(
    () => scheduledHabitsFor(habits, selectedKey),
    [habits, selectedKey],
  );
  const stats = useMemo(
    () => dayStats(habits, completions, selectedKey),
    [habits, completions, selectedKey],
  );
  const active = useMemo(() => activeHabits(habits), [habits]);
  // Top-right streak counts days the app was opened, not habit completions.
  const streak = useMemo(() => visitStreak(visits, today), [visits, today]);
  const streakScale = usePulseOnChange(streak);
  const quitResetHabit = habits.find((habit) => habit.id === quitResetId);

  const weekTitle = formatWeekTitle(weekStartKey, today);
  const dayTitle = formatDayTitle(selectedKey, today);
  const isFuture = selectedKey > today;

  const insight = buildInsight({
    selectedKey,
    today,
    dayTitle,
    scheduled,
    active,
    completed: stats.completed,
    total: stats.total,
    streak,
  });

  function handleQuickLog(habit: Habit) {
    if (isFuture || habit.type === 'quit') return;
    const count = getCount(completions, habit.id, selectedKey);
    const wasDone = isDoneOn(habit, completions, selectedKey);
    const nextCount = wasDone
      ? 0
      : habit.type === 'counter'
        ? Math.min(habit.target, count + habit.step)
        : habit.target;
    quickLogHabit(habit.id, selectedKey);
    if (wasDone) {
      hapticSelect(settings.haptics);
    } else if (nextCount >= habit.target) {
      hapticSuccess(settings.haptics);
    } else {
      hapticImpact(settings.haptics);
    }
  }

  function confirmQuitReset() {
    if (!quitResetId || isFuture) return;
    resetQuitHabit(quitResetId, selectedKey);
    setQuitResetId(null);
    hapticWarning(settings.haptics);
  }

  function handleSelectDate(dateKey: string) {
    setSelectedKey(dateKey);
  }

  const hasActiveHabits = active.length > 0;

  return (
    <Screen withDecor>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 10,
            paddingBottom: 164,
          },
        ]}
      >
        <View style={styles.header}>
          <BrandLogo />
          <View
            accessible
            accessibilityLabel={`Текущая серия: ${streak} ${daysWord(streak)}`}
            style={styles.streak}
          >
            <Animated.View
              style={[
                styles.streakInner,
                { transform: [{ scale: streakScale }] },
              ]}
            >
              <Flame
                size={26}
                color={colors.orange}
                fill={colors.orange}
                strokeWidth={2}
              />
              <Text style={[styles.streakText, { color: colors.ink }]}>
                {streak}
              </Text>
            </Animated.View>
          </View>
        </View>

        <Pressable
          onPress={() => {
            hapticSelect(settings.haptics);
            setPickerOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={`${weekTitle}. Выбрать неделю`}
          style={({ pressed }) => [
            styles.weekHeader,
            pressed && { opacity: 0.65 },
          ]}
        >
          <CalendarDays color={colors.ink} size={24} strokeWidth={2.2} />
          <Text style={[text.h2, { color: colors.ink }]}>{weekTitle}</Text>
          <ChevronDown color={colors.ink} size={19} strokeWidth={2.5} />
        </Pressable>

        <View style={styles.weekStrip}>
          <WeekStrip
            days={days}
            selectedKey={selectedKey}
            todayKey={today}
            onSelect={handleSelectDate}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Sparkles
              color={colors.purple}
              fill={colors.purple}
              size={24}
              strokeWidth={1.8}
            />
            <Text style={[text.h2, { color: colors.ink }]}>Для тебя</Text>
          </View>
          <View
            style={[
              styles.insight,
              {
                borderColor: colors.dashed,
              },
            ]}
          >
            <UserAvatar size={42} />
            <Text
              style={[
                text.body,
                styles.insightText,
                {
                  color: colors.inkSecondary,
                  fontFamily: fonts.medium,
                  fontSize: 16,
                  lineHeight: 24,
                },
              ]}
            >
              {insight}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.habitsHeader}>
            <Text style={[text.h2, { color: colors.ink }]}>
              Мои привычки
            </Text>
            <Pressable
              onPress={() => {
                hapticSelect(settings.haptics);
                router.push('/habits');
              }}
              accessibilityRole="button"
              accessibilityLabel="Все привычки: активные, архив и управление"
              style={({ pressed }) => [
                styles.allHabitsLink,
                { backgroundColor: colors.surface },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text
                style={[text.smallSemibold, { color: colors.inkSecondary }]}
              >
                Все
              </Text>
              <ChevronRight
                color={colors.inkMuted}
                size={16}
                strokeWidth={2.4}
              />
            </Pressable>
          </View>

          <View style={styles.dayMetaRow}>
            <View style={styles.dayMetaLeft}>
              <DayDot
                completed={stats.completed}
                total={stats.total}
                colors={colors}
                size={25}
              />
              <Text style={[text.title, { color: colors.inkSecondary }]}>
                {dayTitle}
              </Text>
            </View>
            {stats.total > 0 ? (
              <Text style={[text.small, { color: colors.inkMuted }]}>
                {stats.completed} из {stats.total}
              </Text>
            ) : null}
          </View>

          <View style={styles.list}>
            {scheduled.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                dateKey={selectedKey}
                disabled={isFuture}
                onOpen={() => router.push(`/habit/${habit.id}`)}
                onQuickLog={
                  habit.type === 'quit'
                    ? undefined
                    : () => handleQuickLog(habit)
                }
                onQuitReset={
                  habit.type === 'quit'
                    ? () => {
                        hapticImpact(settings.haptics);
                        setQuitResetId(habit.id);
                      }
                    : undefined
                }
              />
            ))}

            {scheduled.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { borderColor: colors.dashed },
                ]}
              >
                <MascotTile size={58} radius={19} style={styles.emptyIcon} />
                <Text
                  style={[
                    text.title,
                    { color: colors.ink, textAlign: 'center' },
                  ]}
                >
                  {hasActiveHabits
                    ? 'На этот день ничего не запланировано'
                    : 'Пока нет привычек'}
                </Text>
                <Text
                  style={[
                    text.small,
                    styles.emptyText,
                    { color: colors.inkSecondary },
                  ]}
                >
                  {hasActiveHabits
                    ? 'Выбери другой день в календаре или добавь привычку с этим расписанием.'
                    : 'Создай первую привычку — маленький шаг, который хочется повторять каждый день.'}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      <View pointerEvents="box-none" style={styles.ctaWrap}>
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', colors.bg]}
          locations={[0, 0.62]}
          style={styles.ctaFade}
        />
        <Pressable
          onPress={() => {
            hapticImpact(settings.haptics);
            router.push('/new-habit');
          }}
          accessibilityRole="button"
          accessibilityLabel="Добавить привычку"
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: colors.inverse },
            shadow,
            pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
          ]}
        >
          <Plus color={colors.inverseText} size={24} strokeWidth={2.4} />
          <Text
            style={[
              text.h3,
              { color: colors.inverseText, fontSize: 17.5 },
            ]}
          >
            Добавить привычку
          </Text>
        </Pressable>
      </View>

      <WeekPickerModal
        visible={pickerOpen}
        selectedKey={selectedKey}
        todayKey={today}
        onClose={() => setPickerOpen(false)}
        onSelectDate={handleSelectDate}
      />

      <ConfirmDialog
        visible={quitResetId !== null}
        title="Ну всё, сорвался?"
        message={`«${quitResetHabit?.name ?? 'Привычка'}»: ${
          selectedKey === today ? 'сегодня' : 'выбранный день'
        } станет срывом, а текущая серия обнулится. Если не нажимать — привычка держится дальше. Лучший рекорд сохранится.`}
        confirmLabel="Ну всё"
        cancelLabel="Держусь"
        icon={Flame}
        tone="danger"
        onCancel={() => setQuitResetId(null)}
        onConfirm={confirmQuitReset}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.gutter,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingLeft: 6,
  },
  streakInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  streakText: {
    fontFamily: fonts.extrabold,
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  weekHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 9,
    marginTop: 22,
    paddingVertical: 4,
    paddingRight: 8,
  },
  weekStrip: {
    marginTop: 12,
  },
  section: {
    marginTop: 28,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  insight: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 86,
  },
  insightText: {
    flex: 1,
    minWidth: 0,
  },
  dayMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 13,
  },
  habitsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  allHabitsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
    height: 34,
    paddingLeft: 13,
    paddingRight: 7,
    borderRadius: 17,
  },
  dayMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  list: {
    marginTop: 14,
    gap: 10,
  },
  emptyCard: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyIcon: {
    marginBottom: 4,
  },
  emptyText: {
    textAlign: 'center',
    maxWidth: 280,
  },
  ctaWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.gutter,
    paddingBottom: 12,
  },
  ctaFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 136,
  },
  cta: {
    height: 60,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 44,
  },
});
