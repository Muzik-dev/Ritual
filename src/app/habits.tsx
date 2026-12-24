import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react-native';
import { DayDot } from '@/components/DayDot';
import { HabitGlyph } from '@/components/HabitGlyph';
import { MascotTile } from '@/components/Mascot';
import { Screen } from '@/components/Screen';
import {
  WEEKDAY_SHORT,
  formatDateShort,
  formatNumber,
  scheduleLabel,
  todayKey as getTodayKey,
  weekKeys,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import {
  activeHabits,
  archivedHabits,
  getCount,
  habitRangeStats,
  isActiveOn,
  isDoneOn,
} from '@/store/selectors';
import { Habit } from '@/store/types';
import { Colors, fonts, habitColor, layout } from '@/theme/theme';
import { shadowSoft, text } from '@/theme/typography';
import { hapticImpact, hapticSelect } from '@/utils/haptics';

type Filter = 'active' | 'archived';

interface HabitRowProps {
  habit: Habit;
  today: string;
  colors: Colors;
  isDark: boolean;
  weekDays: string[];
  onOpen: () => void;
}

function ActiveHabitRow({
  habit,
  today,
  colors,
  isDark,
  weekDays,
  onOpen,
}: HabitRowProps) {
  const { completions } = useHabits();
  const accent = habitColor(habit.color, isDark, habit.customColor);
  const weekStartKey = weekDays[0];
  const weekStats = habitRangeStats(habit, completions, weekStartKey, today);
  const percentText =
    weekStats.scheduled > 0
      ? `${Math.round(weekStats.rate * 100)}%`
      : '—';
  const subtitle = `${scheduleLabel(habit.days)} · ${
    habit.type === 'counter'
      ? `цель ${formatNumber(habit.target)}${
          habit.unit.trim() ? ` ${habit.unit.trim()}` : ''
        }`
      : habit.type === 'quit'
        ? 'злая · автоматически'
        : 'отметка'
  }`;

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${habit.name}. ${subtitle}. Выполнено ${percentText} за неделю`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface },
        pressed && { opacity: 0.86 },
      ]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.iconTile, { backgroundColor: accent.soft }]}>
          <HabitGlyph
            name={habit.icon}
            imageUri={habit.imageUri}
            color={accent.main}
            size={23}
            strokeWidth={2.3}
          />
        </View>
        <View style={styles.cardBody}>
          <Text
            numberOfLines={1}
            style={[text.title, { color: colors.ink }]}
          >
            {habit.name}
          </Text>
          <Text
            numberOfLines={1}
            style={[text.small, { color: colors.inkSecondary, marginTop: 2 }]}
          >
            {subtitle}
          </Text>
        </View>
        <View style={styles.weekPercent}>
          <Text style={[styles.weekPercentValue, { color: colors.ink }]}>
            {percentText}
          </Text>
          <Text style={[text.caption, { color: colors.inkMuted }]}>
            неделя
          </Text>
        </View>
        <ChevronRight color={colors.inkMuted} size={18} strokeWidth={2.2} />
      </View>

      <View
        style={[
          styles.weekDots,
          { borderTopColor: colors.border },
        ]}
      >
        {weekDays.map((dateKey, index) => {
          const isToday = dateKey === today;
          const isFuture = dateKey > today;
          const scheduled = !isFuture && isActiveOn(habit, dateKey);
          const count = getCount(completions, habit.id, dateKey);
          const done = scheduled && isDoneOn(habit, completions, dateKey);
          return (
            <View key={dateKey} style={styles.dotCell}>
              <Text
                style={[
                  styles.dotLabel,
                  {
                    color: isToday ? colors.orange : colors.inkMuted,
                  },
                ]}
              >
                {WEEKDAY_SHORT[index]}
              </Text>
              {isFuture || !scheduled ? (
                <View
                  style={[
                    styles.offDot,
                    { backgroundColor: colors.track },
                  ]}
                />
              ) : (
                <DayDot
                  completed={habit.type === 'quit' ? (done ? 1 : 0) : count}
                  total={habit.type === 'quit' ? (done ? 1 : 0) : habit.target}
                  colors={colors}
                  size={22}
                />
              )}
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

function ArchivedHabitRow({
  habit,
  colors,
  isDark,
  onOpen,
}: Omit<HabitRowProps, 'today' | 'weekDays'>) {
  const accent = habitColor(habit.color, isDark, habit.customColor);
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${habit.name}. В архиве`}
      style={({ pressed }) => [
        styles.archivedCard,
        { backgroundColor: colors.surface },
        pressed && { opacity: 0.86 },
      ]}
    >
      <View
        style={[
          styles.iconTile,
          { backgroundColor: accent.soft, opacity: 0.8 },
        ]}
      >
        <HabitGlyph
          name={habit.icon}
          imageUri={habit.imageUri}
          color={accent.main}
          size={23}
          strokeWidth={2.3}
        />
      </View>
      <View style={styles.cardBody}>
        <Text numberOfLines={1} style={[text.title, { color: colors.ink }]}>
          {habit.name}
        </Text>
        <Text
          numberOfLines={1}
          style={[text.small, { color: colors.inkSecondary, marginTop: 2 }]}
        >
          В архиве с{' '}
          {formatDateShort((habit.archivedAt ?? habit.createdAt).slice(0, 10))}
        </Text>
      </View>
      <ChevronRight color={colors.inkMuted} size={18} strokeWidth={2.2} />
    </Pressable>
  );
}

export default function HabitsScreen() {
  const { habits, colors, isDark, settings } = useHabits();
  const insets = useSafeAreaInsets();
  const today = getTodayKey();
  const [filter, setFilter] = useState<Filter>('active');

  const active = useMemo(() => activeHabits(habits), [habits]);
  const archived = useMemo(() => archivedHabits(habits), [habits]);
  const weekDays = useMemo(() => weekKeys(today), [today]);

  const list = filter === 'active' ? active : archived;

  function openHabit(habit: Habit) {
    hapticSelect(settings.haptics);
    router.push(`/habit/${habit.id}`);
  }

  function goBack() {
    hapticSelect(settings.haptics);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Screen withDecor>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 8 },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={goBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Назад"
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: colors.surface },
              pressed && { opacity: 0.7 },
            ]}
          >
            <ArrowLeft color={colors.ink} size={21} strokeWidth={2.4} />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={[text.h1, { color: colors.ink }]}>Привычки</Text>
            <Text
              style={[
                text.small,
                { color: colors.inkSecondary, marginTop: 2 },
              ]}
            >
              Всё, что помогает держать ритм
            </Text>
          </View>
          <Pressable
            onPress={() => {
              hapticImpact(settings.haptics);
              router.push('/new-habit');
            }}
            accessibilityRole="button"
            accessibilityLabel="Добавить привычку"
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: colors.inverse },
              shadowSoft,
              pressed && { opacity: 0.86, transform: [{ scale: 0.96 }] },
            ]}
          >
            <Plus color={colors.inverseText} size={24} strokeWidth={2.5} />
          </Pressable>
        </View>

        <View style={[styles.segment, { backgroundColor: colors.surface }]}>
          {(
            [
              {
                key: 'active' as const,
                label: 'Активные',
                count: active.length,
              },
              {
                key: 'archived' as const,
                label: 'Архив',
                count: archived.length,
              },
            ]
          ).map((item) => {
            const selected = filter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  hapticSelect(settings.haptics);
                  setFilter(item.key);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.segmentItem,
                  selected && [
                    styles.segmentItemActive,
                    { backgroundColor: colors.surfaceElevated },
                    shadowSoft,
                  ],
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Text
                  style={[
                    text.smallSemibold,
                    {
                      color: selected ? colors.ink : colors.inkSecondary,
                      fontSize: 14,
                    },
                  ]}
                >
                  {item.label}
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: selected
                        ? colors.ink
                        : colors.surfaceStrong,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      {
                        color: selected
                          ? colors.bg
                          : colors.inkSecondary,
                      },
                    ]}
                  >
                    {item.count}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.list}>
          {filter === 'active'
            ? active.map((habit) => (
                <ActiveHabitRow
                  key={habit.id}
                  habit={habit}
                  today={today}
                  colors={colors}
                  isDark={isDark}
                  weekDays={weekDays}
                  onOpen={() => openHabit(habit)}
                />
              ))
            : archived.map((habit) => (
                <ArchivedHabitRow
                  key={habit.id}
                  habit={habit}
                  colors={colors}
                  isDark={isDark}
                  onOpen={() => openHabit(habit)}
                />
              ))}

          {list.length === 0 ? (
            <View
              style={[styles.emptyCard, { borderColor: colors.dashed }]}
            >
              <MascotTile size={60} radius={20} style={styles.emptyIcon} />
              <Text
                style={[
                  text.title,
                  { color: colors.ink, textAlign: 'center' },
                ]}
              >
                {filter === 'active'
                  ? 'Пока нет активных привычек'
                  : 'Архив пуст'}
              </Text>
              <Text
                style={[
                  text.small,
                  styles.emptyText,
                  { color: colors.inkSecondary },
                ]}
              >
                {filter === 'active'
                  ? 'Нажми на плюс вверху, чтобы создать первую привычку и начать свой ритм.'
                  : 'Привычки, которые ты решишь поставить на паузу, окажутся здесь. История отметок сохранится.'}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.gutter,
    paddingBottom: 36,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 11,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 20,
    gap: 4,
    marginTop: 20,
  },
  segmentItem: {
    flex: 1,
    height: 44,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  segmentItemActive: {},
  countBadge: {
    minWidth: 23,
    height: 21,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
  },
  list: {
    marginTop: 14,
    gap: 10,
  },
  card: {
    borderRadius: 24,
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  weekPercent: {
    alignItems: 'flex-end',
    marginRight: 2,
  },
  weekPercentValue: {
    fontFamily: fonts.extrabold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  weekDots: {
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  dotCell: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    height: 42,
    justifyContent: 'center',
  },
  dotLabel: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    lineHeight: 12,
  },
  offDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginVertical: 8,
  },
  archivedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    padding: 13,
  },
  emptyCard: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 32,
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
});
