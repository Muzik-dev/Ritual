import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  Flame,
  Minus,
  Pencil,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react-native';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DayDot } from '@/components/DayDot';
import { HabitGlyph } from '@/components/HabitGlyph';
import { ProgressRing } from '@/components/ProgressRing';
import { Screen } from '@/components/Screen';
import {
  WEEKDAY_SHORT,
  addDaysKey,
  daysWord,
  formatDateShort,
  formatNumber,
  fromKey,
  scheduleLabel,
  todayKey as getTodayKey,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import {
  getCount,
  habitBestStreak,
  habitRangeStats,
  habitStreak,
  habitTotalDone,
  isActiveOn,
  isDoneOn,
  isResetOn,
  progressFor,
} from '@/store/selectors';
import { fonts, habitColor, layout } from '@/theme/theme';
import { shadowSoft, text } from '@/theme/typography';
import {
  hapticImpact,
  hapticSelect,
  hapticSuccess,
  hapticWarning,
} from '@/utils/haptics';

function leaveScreen() {
  if (router.canGoBack()) router.back();
  else router.replace('/habits');
}

export default function HabitDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const {
    habits,
    completions,
    colors,
    isDark,
    settings,
    toggleHabit,
    adjustCount,
    resetQuitHabit,
    setArchived,
    deleteHabit,
  } = useHabits();
  const insets = useSafeAreaInsets();
  const today = getTodayKey();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [quitResetOpen, setQuitResetOpen] = useState(false);

  const habit = habits.find((item) => item.id === id);

  const data = useMemo(() => {
    if (!habit) return null;
    const isQuit = habit.type === 'quit';
    const count = getCount(completions, habit.id, today);
    const done = isDoneOn(habit, completions, today);
    const progress = isQuit ? (done ? 1 : 0) : progressFor(habit, count);
    const start30 = addDaysKey(today, -29);
    const last7 = Array.from({ length: 7 }, (_, index) => {
      const dateKey = addDaysKey(today, index - 6);
      const scheduled = isActiveOn(habit, dateKey);
      const dayCount = getCount(completions, habit.id, dateKey);
      const dayDone = scheduled && isDoneOn(habit, completions, dateKey);
      return {
        dateKey,
        scheduled,
        count: isQuit ? (dayDone ? 1 : 0) : dayCount,
        done: dayDone,
        partial: !isQuit && scheduled && dayCount > 0 && dayCount < habit.target,
      };
    });
    return {
      count,
      done,
      progress,
      resetToday: isQuit && isResetOn(habit, today),
      streak: habitStreak(habit, completions, today),
      best: habitBestStreak(habit, completions, today),
      total: habitTotalDone(habit, completions, today),
      last30: habitRangeStats(habit, completions, start30, today),
      last7,
    };
  }, [habit, completions, today]);

  if (!habit || !data) {
    return (
      <Screen>
        <View style={[styles.notFound, { paddingTop: insets.top + 16 }]}>
          <Pressable
            onPress={leaveScreen}
            accessibilityRole="button"
            accessibilityLabel="Назад"
            style={({ pressed }) => [
              styles.roundButton,
              { backgroundColor: colors.surface },
              pressed && { opacity: 0.7 },
            ]}
          >
            <ArrowLeft color={colors.ink} size={21} strokeWidth={2.4} />
          </Pressable>
          <Text style={[text.h2, { color: colors.ink, marginTop: 24 }]}>
            Привычка не найдена
          </Text>
          <Text
            style={[text.body, { color: colors.inkSecondary, marginTop: 8 }]}
          >
            Возможно, она была удалена. Вернись назад и выбери другую.
          </Text>
          <Pressable
            onPress={leaveScreen}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.goBackPill,
              { backgroundColor: colors.inverse, marginTop: 20 },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={[text.smallSemibold, { color: colors.inverseText }]}>
              Вернуться к привычкам
            </Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const accent = habitColor(habit.color, isDark, habit.customColor);
  const isCounter = habit.type === 'counter';
  const isQuit = habit.type === 'quit';
  const archived = Boolean(habit.archivedAt);
  const { count, done, progress, resetToday, streak, best, total, last30, last7 } =
    data;
  const unit = habit.unit.trim();
  const onAccent = isDark ? '#151516' : '#FFFFFF';
  const canIncrease = !done && !archived;
  const canDecrease = count > 0 && !archived;

  function toggleToday() {
    if (archived) return;
    toggleHabit(habit!.id, today);
    if (done) hapticSelect(settings.haptics);
    else hapticSuccess(settings.haptics);
  }

  function changeCount(delta: number) {
    if (archived) return;
    const next = Math.max(0, Math.min(habit!.target, count + delta));
    if (next === count) return;
    adjustCount(habit!.id, today, delta);
    if (next >= habit!.target && count < habit!.target) {
      hapticSuccess(settings.haptics);
    } else {
      hapticImpact(settings.haptics);
    }
  }

  function toggleArchive() {
    if (!habit) return;
    setArchived(habit.id, !archived);
    hapticImpact(settings.haptics);
  }

  function confirmDelete() {
    if (!habit) return;
    deleteHabit(habit.id);
    setDeleteOpen(false);
    hapticWarning(settings.haptics);
    leaveScreen();
  }

  function confirmQuitReset() {
    if (!habit || archived) return;
    resetQuitHabit(habit.id, today);
    setQuitResetOpen(false);
    hapticWarning(settings.haptics);
  }

  const ringColor = done ? colors.green : accent.main;

  return (
    <Screen withDecor>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={leaveScreen}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Назад"
          style={({ pressed }) => [
            styles.roundButton,
            { backgroundColor: colors.surface },
            pressed && { opacity: 0.7 },
          ]}
        >
          <ArrowLeft color={colors.ink} size={21} strokeWidth={2.4} />
        </Pressable>
        <Text style={[text.smallSemibold, { color: colors.inkSecondary }]}>
          Привычка
        </Text>
        <Pressable
          onPress={() => {
            hapticSelect(settings.haptics);
            router.push(`/edit-habit?id=${habit.id}`);
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Редактировать привычку"
          style={({ pressed }) => [
            styles.roundButton,
            { backgroundColor: colors.surface },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Pencil color={colors.ink} size={19} strokeWidth={2.3} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View
            style={[styles.heroIcon, { backgroundColor: accent.soft }]}
          >
            <HabitGlyph
              name={habit.icon}
              imageUri={habit.imageUri}
              color={accent.main}
              size={36}
              strokeWidth={2.2}
            />
          </View>
          <View style={styles.heroTitleRow}>
            <Text style={[text.hero, styles.heroTitle, { color: colors.ink }]}>
              {habit.name}
            </Text>
            {archived ? (
              <View
                style={[
                  styles.archivedPill,
                  { backgroundColor: colors.surfaceStrong },
                ]}
              >
                <Text style={[text.caption, { color: colors.inkSecondary }]}>
                  В архиве
                </Text>
              </View>
            ) : null}
          </View>
          {habit.note.trim() ? (
            <Text
              style={[
                text.body,
                { color: colors.inkSecondary, marginTop: 8 },
              ]}
            >
              {habit.note}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            <View
              style={[styles.metaPill, { backgroundColor: colors.surface }]}
            >
              <CalendarDays
                color={colors.inkSecondary}
                size={15}
                strokeWidth={2.2}
              />
              <Text style={[text.small, { color: colors.inkSecondary }]}>
                {scheduleLabel(habit.days)}
              </Text>
            </View>
            <View
              style={[styles.metaPill, { backgroundColor: colors.surface }]}
            >
              <Text style={[text.small, { color: colors.inkSecondary }]}>
                {isCounter
                  ? `Цель: ${formatNumber(habit.target)}${
                      unit ? ` ${unit}` : ''
                    }`
                  : isQuit
                    ? 'Автоматически'
                    : 'Отметка за день'}
              </Text>
            </View>
          </View>
        </View>

        {/* Today's log card */}
        <View
          style={[
            styles.logCard,
            { backgroundColor: colors.surface },
            shadowSoft,
          ]}
        >
          <View style={styles.logTopRow}>
            <Text style={[text.smallSemibold, { color: colors.inkSecondary }]}>
              Сегодня, {formatDateShort(today)}
            </Text>
            {archived ? (
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: colors.surfaceStrong },
                ]}
              >
                <Text style={[text.caption, { color: colors.inkSecondary }]}>
                  Отметки недоступны
                </Text>
              </View>
            ) : done ? (
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: colors.greenSoft },
                ]}
              >
                <Check color={colors.greenText} size={13} strokeWidth={3} />
                <Text style={[text.caption, { color: colors.greenText }]}>
                  {isQuit ? 'Держусь' : 'Цель дня'}
                </Text>
              </View>
            ) : isQuit ? (
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: colors.dangerSoft },
                ]}
              >
                <Text style={[text.caption, { color: colors.danger }]}>
                  Срыв
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.logMain}>
            <ProgressRing
              size={116}
              strokeWidth={10}
              progress={done ? 1 : progress}
              color={ringColor}
              trackColor={colors.track}
            >
              {isCounter ? (
                <View style={styles.ringCenter}>
                  <Text
                    style={[
                      styles.ringPercent,
                      { color: colors.ink },
                    ]}
                  >
                    {Math.round(progress * 100)}%
                  </Text>
                  <Text
                    style={[text.caption, { color: colors.inkMuted }]}
                  >
                    за сегодня
                  </Text>
                </View>
              ) : (
                <HabitGlyph
                  name={habit.icon}
                  imageUri={habit.imageUri}
                  color={done ? colors.green : accent.main}
                  size={40}
                  strokeWidth={2.1}
                />
              )}
            </ProgressRing>

            <View style={styles.logInfo}>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                {isCounter
                  ? 'Собрано за день'
                  : isQuit
                    ? 'Статус'
                    : 'Статус на сегодня'}
              </Text>
              <Text
                style={[
                  text.h2,
                  styles.logValue,
                  {
                    color: done
                      ? colors.greenText
                      : isQuit
                        ? colors.danger
                        : colors.ink,
                  },
                ]}
              >
                {isCounter
                  ? `${formatNumber(count)} / ${formatNumber(habit.target)}`
                  : isQuit
                    ? done
                      ? 'Держусь'
                      : 'Срыв'
                    : done
                      ? 'Выполнено'
                      : 'Ещё нет'}
              </Text>
              <Text style={[text.small, { color: colors.inkSecondary }]}>
                {archived
                  ? 'Привычка в архиве'
                  : isQuit
                    ? done
                      ? 'Засчитывается автоматически. Сорвался — сам нажми «Ну всё».'
                      : 'Срыв отмечен. Новая серия начнётся завтра.'
                    : isCounter
                    ? done
                      ? unit
                        ? `Цель дня: ${formatNumber(habit.target)} ${unit}`
                        : 'Цель дня достигнута'
                      : `Осталось ${formatNumber(
                          habit.target - count,
                        )}${
                          unit && habit.target - count !== 1 ? ` ${unit}` : ''
                        } · шаг +${formatNumber(habit.step)}`
                    : done
                      ? 'Отличная работа! Серия растёт'
                      : 'Один тап по кнопке ниже — и день засчитан'}
              </Text>
            </View>
          </View>

          {archived ? (
            <View
              style={[
                styles.archiveNote,
                { borderColor: colors.dashed },
              ]}
            >
              <Archive
                color={colors.inkSecondary}
                size={18}
                strokeWidth={2.2}
              />
              <Text
                style={[
                  text.small,
                  { color: colors.inkSecondary, flex: 1 },
                ]}
              >
                Привычка в архиве. Верни её ниже, чтобы снова отмечать выполнение.
              </Text>
            </View>
          ) : isQuit ? (
            <>
              <Text
                style={[
                  text.small,
                  { color: colors.inkSecondary, marginTop: 16 },
                ]}
              >
                {resetToday
                  ? 'Сегодня срыв уже отмечен. Завтра привычка снова будет держаться автоматически.'
                  : 'Пока ты не нажал «Ну всё», привычка держится и серия растёт. Сорвался — отметь это честно.'}
              </Text>
              <Pressable
                onPress={() => {
                  if (resetToday) return;
                  hapticImpact(settings.haptics);
                  setQuitResetOpen(true);
                }}
                disabled={resetToday}
                accessibilityRole="button"
                accessibilityLabel={
                  resetToday
                    ? 'Срыв на сегодня уже отмечен'
                    : 'Ну всё — отметить срыв'
                }
                accessibilityState={{ disabled: resetToday }}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: colors.dangerSoft },
                  resetToday && { opacity: 0.45 },
                  pressed && !resetToday && { opacity: 0.8 },
                ]}
              >
                <Flame color={colors.danger} size={20} strokeWidth={2.6} />
                <Text
                  style={[text.h3, { color: colors.danger, fontSize: 16 }]}
                >
                  {resetToday ? 'Срыв отмечен' : 'Ну всё'}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              {isCounter ? (
                <View style={styles.counterControls}>
                  <Pressable
                    onPress={() => changeCount(-habit.step)}
                    disabled={!canDecrease}
                    accessibilityRole="button"
                    accessibilityLabel={`Убавить ${formatNumber(habit.step)}`}
                    accessibilityState={{ disabled: !canDecrease }}
                    style={({ pressed }) => [
                      styles.stepperButton,
                      { backgroundColor: colors.surfaceStrong },
                      !canDecrease && { opacity: 0.35 },
                      pressed && canDecrease && { opacity: 0.7 },
                    ]}
                  >
                    <Minus color={colors.ink} size={22} strokeWidth={2.5} />
                  </Pressable>
                  <Text
                    style={[text.small, { color: colors.inkSecondary }]}
                  >
                    Шаг: +{formatNumber(habit.step)}
                  </Text>
                  <Pressable
                    onPress={() => changeCount(habit.step)}
                    disabled={!canIncrease}
                    accessibilityRole="button"
                    accessibilityLabel={`Добавить ${formatNumber(habit.step)}`}
                    accessibilityState={{ disabled: !canIncrease }}
                    style={({ pressed }) => [
                      styles.stepperButton,
                      { backgroundColor: accent.main },
                      !canIncrease && {
                        backgroundColor: colors.surfaceStrong,
                        opacity: 0.5,
                      },
                      pressed && canIncrease && { opacity: 0.8 },
                    ]}
                  >
                    <Plus
                      color={canIncrease ? onAccent : colors.inkMuted}
                      size={22}
                      strokeWidth={2.5}
                    />
                  </Pressable>
                </View>
              ) : null}

              <Pressable
                onPress={toggleToday}
                accessibilityRole="button"
                accessibilityLabel={
                  done
                    ? 'Сбросить отметку на сегодня'
                    : 'Отметить привычку выполненной сегодня'
                }
                style={({ pressed }) => [
                  styles.primaryButton,
                  isCounter && { marginTop: 12 },
                  {
                    backgroundColor: done
                      ? colors.greenSoft
                      : colors.inverse,
                  },
                  pressed && { opacity: 0.86 },
                ]}
              >
                <Check
                  color={done ? colors.greenText : colors.inverseText}
                  size={20}
                  strokeWidth={2.8}
                />
                <Text
                  style={[
                    text.h3,
                    {
                      color: done ? colors.greenText : colors.inverseText,
                      fontSize: 16,
                    },
                  ]}
                >
                  {done ? 'Выполнено' : 'Отметить выполненной'}
                </Text>
              </Pressable>
            </>
          )}
        </View>

        {/* Stats */}
        <Text style={[styles.sectionTitle, { color: colors.ink }]}>
          Статистика
        </Text>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Flame
              color={colors.orange}
              fill={colors.orange}
              size={20}
              strokeWidth={2}
            />
            <View style={styles.statValueRow}>
              <Text style={[styles.statValue, { color: colors.ink }]}>
                {streak}
              </Text>
              <Text style={[text.small, { color: colors.inkMuted }]}>
                {daysWord(streak)}
              </Text>
            </View>
            <Text style={[text.caption, { color: colors.inkSecondary }]}>
              Серия
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <Trophy
              color={habitColor('yellow', isDark).main}
              size={20}
              strokeWidth={2.2}
            />
            <View style={styles.statValueRow}>
              <Text style={[styles.statValue, { color: colors.ink }]}>
                {best}
              </Text>
              <Text style={[text.small, { color: colors.inkMuted }]}>
                {daysWord(best)}
              </Text>
            </View>
            <Text style={[text.caption, { color: colors.inkSecondary }]}>
              Лучшая серия
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
            <View
              style={[
                styles.statCheckCircle,
                { backgroundColor: colors.greenSoft },
              ]}
            >
              <Check color={colors.greenText} size={13} strokeWidth={3.2} />
            </View>
            <View style={styles.statValueRow}>
              <Text style={[styles.statValue, { color: colors.ink }]}>
                {total}
              </Text>
            </View>
            <Text style={[text.caption, { color: colors.inkSecondary }]}>
              {isQuit ? 'Дней держусь' : 'Выполнено раз'}
            </Text>
          </View>
        </View>

        <View
          style={[styles.weekCard, { backgroundColor: colors.surface }]}
        >
          <View style={styles.weekCardHeader}>
            <Text style={[text.smallSemibold, { color: colors.ink }]}>
              Последние 7 дней
            </Text>
            <Text style={[text.caption, { color: colors.inkMuted }]}>
              {last30.scheduled > 0
                ? `${Math.round(last30.rate * 100)}% за 30 дней`
                : 'Пока нет данных'}
            </Text>
          </View>
          <View style={styles.weekRow}>
            {last7.map((day) => {
              const date = fromKey(day.dateKey);
              const weekdayIndex = (date.getDay() + 6) % 7;
              const isToday = day.dateKey === today;
              return (
                <View
                  key={day.dateKey}
                  style={[
                    styles.weekCell,
                    isToday && { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <Text
                    style={[
                      text.caption,
                      { color: isToday ? colors.orange : colors.inkMuted },
                    ]}
                  >
                    {WEEKDAY_SHORT[weekdayIndex]}
                  </Text>
                  <Text
                    style={[
                      text.smallSemibold,
                      {
                        color: isToday ? colors.ink : colors.inkSecondary,
                      },
                    ]}
                  >
                    {date.getDate()}
                  </Text>
                  <DayDot
                    completed={day.done ? 1 : day.count}
                    total={day.scheduled ? habit.target : 0}
                    colors={colors}
                    size={26}
                  />
                </View>
              );
            })}
          </View>
        </View>

        {/* Actions */}
        <Text style={[styles.sectionTitle, { color: colors.ink }]}>
          Управление
        </Text>
        <View style={[styles.actionsCard, { backgroundColor: colors.surface }]}>
          <Pressable
            onPress={() => {
              hapticSelect(settings.haptics);
              router.push(`/edit-habit?id=${habit.id}`);
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { opacity: 0.65 },
            ]}
          >
            <Pencil color={colors.ink} size={20} strokeWidth={2.2} />
            <Text style={[text.body, styles.actionLabel, { color: colors.ink }]}>
              Редактировать привычку
            </Text>
            <ChevronRight color={colors.inkMuted} size={19} strokeWidth={2.2} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Pressable
            onPress={toggleArchive}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { opacity: 0.65 },
            ]}
          >
            {archived ? (
              <ArchiveRestore color={colors.ink} size={20} strokeWidth={2.2} />
            ) : (
              <Archive color={colors.ink} size={20} strokeWidth={2.2} />
            )}
            <Text style={[text.body, styles.actionLabel, { color: colors.ink }]}>
              {archived ? 'Вернуть из архива' : 'Архивировать'}
            </Text>
            <ChevronRight color={colors.inkMuted} size={19} strokeWidth={2.2} />
          </Pressable>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Pressable
            onPress={() => {
              hapticImpact(settings.haptics);
              setDeleteOpen(true);
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.actionRow,
              pressed && { opacity: 0.65 },
            ]}
          >
            <Trash2 color={colors.danger} size={20} strokeWidth={2.2} />
            <Text
              style={[text.body, styles.actionLabel, { color: colors.danger }]}
            >
              Удалить привычку
            </Text>
            <ChevronRight color={colors.inkMuted} size={19} strokeWidth={2.2} />
          </Pressable>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={deleteOpen}
        title="Удалить привычку?"
        message={`«${habit.name}» и все отметки по ней исчезнут навсегда. Это действие нельзя отменить.`}
        confirmLabel="Удалить"
        icon={Trash2}
        tone="danger"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        visible={quitResetOpen}
        title="Ну всё, сорвался?"
        message={`Сегодняшний день по привычке «${habit.name}» станет срывом, а текущая серия обнулится. Лучший рекорд сохранится. Если не нажимать — привычка держится дальше.`}
        confirmLabel="Ну всё"
        cancelLabel="Держусь"
        icon={Flame}
        tone="danger"
        onCancel={() => setQuitResetOpen(false)}
        onConfirm={confirmQuitReset}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    paddingHorizontal: layout.gutter,
  },
  goBackPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.gutter,
    paddingBottom: 8,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: layout.gutter,
    paddingTop: 8,
    paddingBottom: 48,
  },
  hero: {
    marginTop: 8,
  },
  heroIcon: {
    width: 78,
    height: 78,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  heroTitle: {
    flexShrink: 1,
  },
  archivedPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 17,
  },
  logCard: {
    marginTop: 22,
    borderRadius: 28,
    padding: 18,
  },
  logTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
  },
  logMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 16,
  },
  ringCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPercent: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
  },
  logInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  logValue: {
    fontSize: 23,
    lineHeight: 29,
  },
  archiveNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 18,
    padding: 13,
  },
  counterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  stepperButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    height: 52,
    borderRadius: 26,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.3,
    marginTop: 26,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 9,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 13,
    gap: 5,
    minHeight: 106,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 1,
  },
  statValue: {
    fontFamily: fonts.extrabold,
    fontSize: 23,
    lineHeight: 27,
    letterSpacing: -0.5,
  },
  statCheckCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekCard: {
    marginTop: 14,
    borderRadius: 22,
    padding: 14,
  },
  weekCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 16,
  },
  actionsCard: {
    borderRadius: 22,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    height: 56,
  },
  actionLabel: {
    flex: 1,
    fontFamily: fonts.semibold,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
  },
});
