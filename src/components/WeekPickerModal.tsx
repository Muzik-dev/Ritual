import React, { useMemo, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MONTHS_GEN,
  MONTHS_NOM,
  WEEKDAY_SHORT,
  addDays,
  formatDateShort,
  formatWeekRange,
  fromKey,
  startOfWeek,
  toKey,
  weekKeys,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import { dayStats } from '@/store/selectors';
import { layout } from '@/theme/theme';
import { text } from '@/theme/typography';
import { hapticSelect } from '@/utils/haptics';
import { useEntrance } from '@/utils/motion';
import { DayDot } from './DayDot';

interface WeekPickerModalProps {
  visible: boolean;
  selectedKey: string;
  todayKey: string;
  onClose: () => void;
  onSelectDate: (dateKey: string) => void;
}

export function WeekPickerModal(props: WeekPickerModalProps) {
  if (!props.visible) return null;
  return <WeekPickerSheet {...props} />;
}

function WeekPickerSheet({
  selectedKey,
  todayKey,
  onClose,
  onSelectDate,
}: WeekPickerModalProps) {
  const { habits, completions, colors, settings } = useHabits();
  const insets = useSafeAreaInsets();
  const entrance = useEntrance(280);
  const [cursorStartKey, setCursorStartKey] = useState(() =>
    toKey(startOfWeek(fromKey(selectedKey))),
  );

  const days = useMemo(() => weekKeys(cursorStartKey), [cursorStartKey]);
  const stats = useMemo(
    () => days.map((dateKey) => dayStats(habits, completions, dateKey)),
    [habits, completions, days],
  );

  const start = fromKey(cursorStartKey);
  const end = addDays(start, 6);
  const monthTitle =
    start.getMonth() === end.getMonth()
      ? `${MONTHS_NOM[start.getMonth()]} ${start.getFullYear()}`
      : `${MONTHS_NOM[start.getMonth()].slice(0, 3)} – ${MONTHS_NOM[
          end.getMonth()
        ].slice(0, 3)} ${end.getFullYear()}`;

  function shiftWeek(amount: number) {
    hapticSelect(settings.haptics);
    setCursorStartKey(toKey(addDays(fromKey(cursorStartKey), amount * 7)));
  }

  function pick(dateKey: string) {
    hapticSelect(settings.haptics);
    onSelectDate(dateKey);
    onClose();
  }

  function goToday() {
    hapticSelect(settings.haptics);
    onSelectDate(todayKey);
    onClose();
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Закрыть выбор недели"
        />
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surfaceElevated,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
              maxWidth: layout.maxWidth,
              transform: [
                {
                  translateY: entrance.interpolate({
                    inputRange: [0, 1],
                    outputRange: [44, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.handleRow}>
            <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          </View>

          <View style={styles.titleRow}>
            <View>
              <Text style={[text.h2, { color: colors.ink }]}>Выберите день</Text>
              <Text style={[text.small, { color: colors.inkSecondary, marginTop: 2 }]}>
                {formatWeekRange(cursorStartKey, todayKey)}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Закрыть"
              style={({ pressed }) => [
                styles.closeButton,
                { backgroundColor: colors.surface },
                pressed && { opacity: 0.7 },
              ]}
            >
              <X color={colors.ink} size={20} strokeWidth={2.4} />
            </Pressable>
          </View>

          <View style={styles.weekNav}>
            <Pressable
              onPress={() => shiftWeek(-1)}
              accessibilityRole="button"
              accessibilityLabel="Предыдущая неделя"
              style={({ pressed }) => [
                styles.navButton,
                { backgroundColor: colors.surface },
                pressed && { opacity: 0.7 },
              ]}
            >
              <ChevronLeft color={colors.ink} size={22} strokeWidth={2.4} />
            </Pressable>
            <Text style={[text.title, { color: colors.ink }]}>{monthTitle}</Text>
            <Pressable
              onPress={() => shiftWeek(1)}
              accessibilityRole="button"
              accessibilityLabel="Следующая неделя"
              style={({ pressed }) => [
                styles.navButton,
                { backgroundColor: colors.surface },
                pressed && { opacity: 0.7 },
              ]}
            >
              <ChevronRight color={colors.ink} size={22} strokeWidth={2.4} />
            </Pressable>
          </View>

          <ScrollView
            style={{ maxHeight: 340 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
          >
            {days.map((dateKey, index) => {
              const day = stats[index];
              const selected = dateKey === selectedKey;
              const isToday = dateKey === todayKey;
              const isFuture = dateKey > todayKey;
              return (
                <Pressable
                  key={dateKey}
                  onPress={() => pick(dateKey)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${WEEKDAY_SHORT[index]}, ${formatDateShort(dateKey)}`}
                  style={({ pressed }) => [
                    styles.dayRow,
                    {
                      backgroundColor: selected
                        ? colors.surface
                        : 'transparent',
                      borderColor: selected ? colors.ink : 'transparent',
                    },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <View style={styles.dayDate}>
                    <Text
                      style={[
                        text.caption,
                        { color: colors.inkMuted, textTransform: 'uppercase' },
                      ]}
                    >
                      {WEEKDAY_SHORT[index]}
                    </Text>
                    <Text
                      style={[
                        text.title,
                        { color: isFuture ? colors.inkMuted : colors.ink },
                      ]}
                    >
                      {fromKey(dateKey).getDate()}{' '}
                      {MONTHS_GEN[fromKey(dateKey).getMonth()]}
                    </Text>
                  </View>
                  <View style={styles.dayMeta}>
                    {isToday ? (
                      <View
                        style={[
                          styles.todayPill,
                          { backgroundColor: colors.greenSoft },
                        ]}
                      >
                        <Text style={[text.caption, { color: colors.greenText }]}>
                          Сегодня
                        </Text>
                      </View>
                    ) : null}
                    <Text style={[text.small, { color: colors.inkSecondary }]}>
                      {day.total > 0
                        ? `${day.completed} из ${day.total}`
                        : 'Свободно'}
                    </Text>
                    <DayDot
                      completed={day.completed}
                      total={day.total}
                      colors={colors}
                      size={28}
                      muted={isFuture}
                    />
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={goToday}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.todayButton,
              { backgroundColor: colors.inverse },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={[text.smallSemibold, { color: colors.inverseText }]}>
              Перейти к сегодняшнему дню
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: layout.gutter,
    paddingTop: 10,
  },
  handleRow: {
    alignItems: 'center',
    marginBottom: 14,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  dayDate: {
    flex: 1,
    gap: 1,
  },
  dayMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  todayPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  todayButton: {
    marginTop: 16,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
