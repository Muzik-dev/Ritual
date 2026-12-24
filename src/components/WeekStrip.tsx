import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  WEEKDAY_SHORT,
  fromKey,
  todayKey as getTodayKey,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import { dayStats } from '@/store/selectors';
import { hapticSelect } from '@/utils/haptics';
import { fonts } from '@/theme/theme';
import { shadowSoft } from '@/theme/typography';
import { DayDot } from './DayDot';

interface WeekStripProps {
  days: string[];
  selectedKey: string;
  todayKey?: string;
  onSelect: (dateKey: string) => void;
}

export function WeekStrip({
  days,
  selectedKey,
  todayKey = getTodayKey(),
  onSelect,
}: WeekStripProps) {
  const { habits, completions, colors, settings } = useHabits();

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {days.map((dateKey, index) => {
        const date = fromKey(dateKey);
        const selected = dateKey === selectedKey;
        const isToday = dateKey === todayKey;
        const isFuture = dateKey > todayKey;
        const stats = dayStats(habits, completions, dateKey);

        const weekdayColor = selected
          ? colors.ink
          : isToday
            ? colors.orange
            : isFuture
              ? colors.inkMuted
              : colors.inkSecondary;
        const dateColor = isFuture && !selected ? colors.inkMuted : colors.ink;

        return (
          <Pressable
            key={dateKey}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${WEEKDAY_SHORT[index]}, ${date.getDate()}. ${
              stats.total > 0
                ? `Выполнено ${stats.completed} из ${stats.total}`
                : 'Нет привычек по расписанию'
            }`}
            onPress={() => {
              hapticSelect(settings.haptics);
              onSelect(dateKey);
            }}
            style={({ pressed }) => [
              styles.cell,
              {
                backgroundColor: selected
                  ? colors.surfaceElevated
                  : colors.surface,
                borderColor: selected ? colors.ink : 'transparent',
              },
              selected && shadowSoft,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.weekday, { color: weekdayColor }]}>
              {WEEKDAY_SHORT[index]}
            </Text>
            <Text style={[styles.date, { color: dateColor }]}>
              {date.getDate()}
            </Text>
            <DayDot
              completed={stats.completed}
              total={stats.total}
              colors={colors}
              muted={isFuture && stats.completed === 0}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 5,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 13,
    paddingBottom: 12,
    borderRadius: 23,
    borderWidth: 2,
    gap: 3,
  },
  pressed: {
    opacity: 0.82,
  },
  weekday: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
  },
  date: {
    fontFamily: fonts.extrabold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.3,
  },
});
