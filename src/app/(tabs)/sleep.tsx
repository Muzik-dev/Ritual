import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CalendarDays,
  Flame,
  HeartPulse,
  LucideIcon,
  Minus,
  Moon,
  MoonStar,
  Plus,
} from 'lucide-react-native';
import { Screen } from '@/components/Screen';
import { SleepEditorModal } from '@/components/SleepEditorModal';
import { SleepYearCard } from '@/components/SleepYearCard';
import { fromKey, todayKey as getTodayKey } from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import {
  SLEEP_MAX_HOURS,
  SLEEP_MIN_HOURS,
  SLEEP_STEP,
  clampSleepHours,
  formatSleepAverage,
  formatSleepDuration,
  formatSleepValue,
  sleepLevel,
  sleepLevelMeta,
  sleepLogYears,
  sleepQuality,
  sleepStats,
  sleepWord,
} from '@/store/sleep';
import { formatClock } from '@/store/sleepTracking';
import type { HabitColorName } from '@/store/types';
import { sleepTone } from '@/theme/sleep';
import { fonts, habitColor, layout } from '@/theme/theme';
import { text } from '@/theme/typography';
import { hapticSelect, hapticSuccess } from '@/utils/haptics';
import { usePulseOnChange } from '@/utils/motion';

interface QuickStat {
  key: string;
  label: string;
  value: string;
  unit: string;
  note: string;
  Icon: LucideIcon;
  tint: HabitColorName;
  solidIcon?: boolean;
}

export default function SleepScreen() {
  const { sleepLogs, sleepTracker, colors, isDark, settings, setSleep } =
    useHabits();
  const insets = useSafeAreaInsets();
  const today = getTodayKey();
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const sessionStart = sleepTracker.sessionStart;
  const [clockNow, setClockNow] = useState(() => Date.now());

  useEffect(() => {
    if (sessionStart == null) return;
    const update = () => setClockNow(Date.now());
    const kickoff = setTimeout(update, 0);
    const id = setInterval(update, 30_000);
    return () => {
      clearTimeout(kickoff);
      clearInterval(id);
    };
  }, [sessionStart]);

  const stats = useMemo(
    () => sleepStats(sleepLogs, today),
    [sleepLogs, today],
  );

  const currentYear = useMemo(() => fromKey(today).getFullYear(), [today]);
  const earliestYear = useMemo(() => {
    const years = sleepLogYears(sleepLogs);
    return years.length > 0 ? Math.min(years[0], currentYear) : currentYear;
  }, [sleepLogs, currentYear]);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const year = Math.max(earliestYear, Math.min(currentYear, selectedYear));
  const canPrevYear = year > earliestYear;
  const canNextYear = year < currentYear;

  const todayHours = stats.todayHours;
  const heroPop = usePulseOnChange(todayHours);
  const todayMeta = sleepLevelMeta(todayHours);
  const todayLevel = sleepLevel(todayHours);
  const todayTone = sleepTone(todayLevel, isDark);
  const atMinToday = todayHours != null && todayHours <= SLEEP_MIN_HOURS;
  const atMaxToday = todayHours != null && todayHours >= SLEEP_MAX_HOURS;

  // Works on both dark (light theme) and light (dark theme) inverse cards.
  const subtleButtonBg = isDark
    ? 'rgba(20, 20, 21, 0.08)'
    : 'rgba(255, 255, 255, 0.13)';

  const quickStats: QuickStat[] = [
    {
      key: 'week',
      label: 'Среднее 7 дней',
      value: stats.avg7 != null ? formatSleepAverage(stats.avg7) : '—',
      unit: stats.avg7 != null ? 'ч' : '',
      note: 'По отмеченным ночам недели',
      Icon: MoonStar,
      tint: 'purple',
    },
    {
      key: 'month',
      label: 'За 30 дней',
      value: stats.avg30 != null ? formatSleepAverage(stats.avg30) : '—',
      unit: stats.avg30 != null ? 'ч' : '',
      note: `Отмечено ${stats.nights30} ${sleepWord(stats.nights30)}`,
      Icon: CalendarDays,
      tint: 'blue',
    },
    {
      key: 'healthy',
      label: '7+ часов',
      value: stats.nights7 > 0 ? String(stats.healthy7) : '—',
      unit: stats.nights7 > 0 ? `из ${stats.nights7}` : '',
      note: 'Ночей в норме за 7 дней',
      Icon: HeartPulse,
      tint: 'green',
    },
    {
      key: 'streak',
      label: 'Серия',
      value: String(stats.streak),
      unit: sleepWord(stats.streak),
      note: 'Подряд ночей с 7+ часами',
      Icon: Flame,
      tint: 'orange',
      solidIcon: true,
    },
  ];

  function adjustToday(delta: number) {
    const next =
      todayHours == null
        ? delta > 0
          ? 8
          : 7.5
        : clampSleepHours(todayHours + delta);
    if (next === todayHours) return;
    setSleep(today, next);
    hapticSelect(settings.haptics);
  }

  function openEditor(dateKey: string) {
    hapticSelect(settings.haptics);
    setEditingKey(dateKey);
  }

  function closeEditor() {
    setEditingKey(null);
  }

  function saveEditor(hours: number) {
    if (editingKey) setSleep(editingKey, hours);
    setEditingKey(null);
    hapticSuccess(settings.haptics);
  }

  function clearEditor() {
    if (editingKey) setSleep(editingKey, null);
    setEditingKey(null);
    hapticSelect(settings.haptics);
  }

  function showPreviousYear() {
    if (!canPrevYear) return;
    hapticSelect(settings.haptics);
    setSelectedYear(year - 1);
  }

  function showNextYear() {
    if (!canNextYear) return;
    hapticSelect(settings.haptics);
    setSelectedYear(year + 1);
  }

  const editorHours = editingKey ? (sleepLogs[editingKey] ?? null) : null;

  return (
    <Screen withDecor>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
      >
        <Text style={[text.hero, { color: colors.ink }]}>Сон</Text>
        <Text
          style={[text.small, { color: colors.inkSecondary, marginTop: 4 }]}
        >
          Твой ночной ритм и карта сна
        </Text>

        {/* Last night's sleep with quick stepper */}
        <View style={[styles.heroCard, { backgroundColor: colors.inverse }]}>
          <View style={styles.heroTopRow}>
            <Text style={[text.overline, { color: colors.inverseMuted }]}>
              Прошлой ночью
            </Text>
            <View
              style={[styles.heroMoon, { backgroundColor: subtleButtonBg }]}
            >
              <Moon color={colors.inverseText} size={19} strokeWidth={2.2} />
            </View>
          </View>

          <View style={styles.heroStepper}>
            <Pressable
              onPress={() => adjustToday(-SLEEP_STEP)}
              disabled={atMinToday}
              accessibilityRole="button"
              accessibilityLabel={`Уменьшить сон на 30 минут${
                todayHours != null
                  ? `, сейчас ${formatSleepValue(todayHours)} ч`
                  : ''
              }`}
              accessibilityState={{ disabled: atMinToday }}
              style={({ pressed }) => [
                styles.heroStepButton,
                { backgroundColor: subtleButtonBg },
                atMinToday && styles.disabled,
                pressed && { opacity: 0.65 },
              ]}
            >
              <Minus color={colors.inverseText} size={28} strokeWidth={2.6} />
            </Pressable>

            <Pressable
              onPress={() => openEditor(today)}
              accessibilityRole="button"
              accessibilityLabel={
                todayHours == null
                  ? 'Сон за прошлую ночь не отмечен. Добавить'
                  : `Сон за прошлую ночь: ${formatSleepValue(
                      todayHours,
                    )} ч, ${sleepQuality(todayHours)}. Изменить`
              }
              style={({ pressed }) => [
                styles.heroCenter,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Animated.View
                style={[
                  styles.heroCenterInner,
                  { transform: [{ scale: heroPop }] },
                ]}
              >
                <View style={styles.heroValueRow}>
                  <Text
                    style={[styles.heroValue, { color: colors.inverseText }]}
                  >
                    {todayHours != null ? formatSleepValue(todayHours) : '—'}
                  </Text>
                  {todayHours != null ? (
                    <Text
                      style={[styles.heroUnit, { color: colors.inverseMuted }]}
                    >
                      ч
                    </Text>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.qualityPill,
                    {
                      backgroundColor: todayTone
                        ? todayTone.main
                        : subtleButtonBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      text.caption,
                      {
                        color: todayTone ? todayTone.on : colors.inverseText,
                        fontSize: 13.5,
                        lineHeight: 17,
                      },
                    ]}
                  >
                    {todayMeta ? todayMeta.label : 'Нет отметки'}
                  </Text>
                </View>
              </Animated.View>
            </Pressable>

            <Pressable
              onPress={() => adjustToday(SLEEP_STEP)}
              disabled={atMaxToday}
              accessibilityRole="button"
              accessibilityLabel={`Увеличить сон на 30 минут${
                todayHours != null
                  ? `, сейчас ${formatSleepValue(todayHours)} ч`
                  : ''
              }`}
              accessibilityState={{ disabled: atMaxToday }}
              style={({ pressed }) => [
                styles.heroStepButton,
                { backgroundColor: subtleButtonBg },
                atMaxToday && styles.disabled,
                pressed && { opacity: 0.65 },
              ]}
            >
              <Plus color={colors.inverseText} size={28} strokeWidth={2.6} />
            </Pressable>
          </View>

          <Text
            style={[
              text.caption,
              {
                color: colors.inverseMuted,
                textAlign: 'center',
                marginTop: 12,
                fontSize: 13,
                lineHeight: 18,
              },
            ]}
          >
            {todayHours == null
              ? 'Нажми «+» или открой точный выбор'
              : `${todayMeta?.range ?? ''} · шаг 30 минут`}
          </Text>
        </View>

        {sessionStart != null ? (
          <View
            style={[styles.autoCard, { backgroundColor: colors.surface }]}
            accessibilityLabel={`Автотрекинг сна идёт с ${formatClock(
              sessionStart,
            )}`}
          >
            <View
              style={[
                styles.autoIcon,
                { backgroundColor: colors.purpleSoft },
              ]}
            >
              <MoonStar color={colors.purple} size={20} strokeWidth={2.2} />
            </View>
            <View style={styles.autoBody}>
              <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
                Автотрекинг сна идёт
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                Считаем с {formatClock(sessionStart)} · уже{' '}
                {formatSleepDuration(
                  Math.max(0, (clockNow - sessionStart) / 3_600_000),
                )}
              </Text>
            </View>
            <View
              style={[styles.autoDot, { backgroundColor: colors.green }]}
            />
          </View>
        ) : null}

        {/* Yearly sleep map */}
        <SleepYearCard
          key={year}
          year={year}
          logs={sleepLogs}
          today={today}
          canPrev={canPrevYear}
          canNext={canNextYear}
          onPrev={showPreviousYear}
          onNext={showNextYear}
          onPressDay={openEditor}
        />

        {/* Summary cards */}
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
                      fill={item.solidIcon ? tone.main : 'none'}
                      size={20}
                      strokeWidth={2.3}
                    />
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.quickLabel, { color: colors.inkSecondary }]}
                  >
                    {item.label}
                  </Text>
                </View>
                <View style={styles.quickValueRow}>
                  <Text style={[styles.quickValue, { color: colors.ink }]}>
                    {item.value}
                  </Text>
                  {item.unit ? (
                    <Text style={[styles.quickUnit, { color: colors.inkMuted }]}>
                      {item.unit}
                    </Text>
                  ) : null}
                </View>
                <Text
                  numberOfLines={2}
                  style={[styles.quickNote, { color: colors.inkMuted }]}
                >
                  {item.note}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <SleepEditorModal
        visible={editingKey !== null}
        dateKey={editingKey ?? today}
        todayKey={today}
        initialHours={editorHours}
        onClose={closeEditor}
        onSave={saveEditor}
        onClear={clearEditor}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.gutter,
    paddingBottom: 40,
  },
  heroCard: {
    marginTop: 22,
    borderRadius: 30,
    padding: 20,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroMoon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  heroStepButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
  heroCenter: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  heroCenterInner: {
    alignItems: 'center',
    gap: 6,
  },
  heroValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  heroValue: {
    fontFamily: fonts.extrabold,
    fontSize: 52,
    lineHeight: 58,
    letterSpacing: -1.8,
  },
  heroUnit: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
  },
  qualityPill: {
    minHeight: 30,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 12,
    borderRadius: 22,
    padding: 13,
  },
  autoIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  autoDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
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
    borderRadius: 24,
    padding: 16,
    minHeight: 126,
    gap: 6,
  },
  quickTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  quickValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 3,
  },
  quickValue: {
    fontFamily: fonts.extrabold,
    fontSize: 32,
    lineHeight: 37,
    letterSpacing: -0.9,
  },
  quickUnit: {
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 20,
  },
  quickNote: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
});
