import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link2 } from 'lucide-react-native';
import { MONTHS_NOM, fromKey } from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import { habitRecentDays } from '@/store/selectors';
import type { Completions, Habit } from '@/store/types';
import { fonts } from '@/theme/theme';
import { HabitFlame } from './HabitFlame';

interface HabitMonthStripProps {
  habit: Habit;
  completions: Completions;
  today: string;
  /** Whether the habit is done on the card's selected day — lights the flame. */
  lit: boolean;
}

/**
 * Month name, 30 day squares in one row and the little animated flame.
 * - Scheduled day done: green square.
 * - Scheduled day missed: red square.
 * - Off-schedule day of an existing habit: black square with a white chain
 *   link, so rest days never look like misses and the streak stays visually
 *   connected through them; a missed scheduled day dims the nearby links.
 * - Before the habit existed / after archive: neutral square.
 */
export function HabitMonthStrip({
  habit,
  completions,
  today,
  lit,
}: HabitMonthStripProps) {
  const { colors, isDark } = useHabits();
  const days = useMemo(
    () => habitRecentDays(habit, completions, today, 30),
    [habit, completions, today],
  );
  const monthName = MONTHS_NOM[fromKey(today).getMonth()];
  const doneCount = days.filter((day) => day.state === 'done').length;
  const missedCount = days.filter((day) => day.state === 'missed').length;
  const restCount = days.filter((day) => day.state === 'rest').length;
  const chainBackground = isDark ? colors.canvas : colors.inverse;

  const summary = `${monthName}, последние 30 дней: выполнено ${doneCount}, пропущено ${missedCount}${
    restCount > 0 ? `, вне расписания ${restCount}` : ''
  }`;

  return (
    <View
      accessible
      accessibilityLabel={`${summary}. Огонёк ${lit ? 'горит' : 'не горит'}.`}
      style={[styles.wrap, { borderTopColor: colors.border }]}
    >
      <View
        style={styles.header}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <HabitFlame lit={lit} size={20} />
        <Text style={[styles.month, { color: colors.inkSecondary }]}>
          {monthName}
        </Text>
        <Text style={[styles.range, { color: colors.inkMuted }]}>
          30 дней
        </Text>
      </View>
      <View
        style={styles.squares}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {days.map((day) => {
          if (day.state === 'rest') {
            return (
              <View
                key={day.dateKey}
                style={[
                  styles.square,
                  styles.chainSquare,
                  { backgroundColor: chainBackground },
                ]}
              >
                <Link2
                  color={
                    day.linked ? colors.white : 'rgba(255, 255, 255, 0.28)'
                  }
                  size={7}
                  strokeWidth={2.8}
                />
              </View>
            );
          }
          return (
            <View
              key={day.dateKey}
              style={[
                styles.square,
                {
                  backgroundColor:
                    day.state === 'done'
                      ? colors.green
                      : day.state === 'missed'
                        ? colors.danger
                        : colors.track,
                  opacity: day.state === 'off' ? 0.6 : 1,
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 7,
  },
  month: {
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 17,
  },
  range: {
    marginLeft: 'auto',
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 15,
  },
  squares: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1.5,
  },
  square: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 2.2,
  },
  chainSquare: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
