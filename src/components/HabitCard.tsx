import React from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { formatNumber, scheduleLabel, todayKey } from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import { getCount, isDoneOn, progressFor } from '@/store/selectors';
import { Habit } from '@/store/types';
import { fonts, habitColor } from '@/theme/theme';
import { text } from '@/theme/typography';
import { useAnimatedFraction } from '@/utils/motion';
import { CheckButton } from './CheckButton';
import { HabitGlyph } from './HabitGlyph';
import { HabitMonthStrip } from './HabitMonthStrip';

interface HabitCardProps {
  habit: Habit;
  dateKey: string;
  onOpen: () => void;
  onQuickLog?: () => void;
  /** Quit («злая») habits: opens the «Ну всё» reset confirmation. */
  onQuitReset?: () => void;
  disabled?: boolean;
}

export function HabitCard({
  habit,
  dateKey,
  onOpen,
  onQuickLog,
  onQuitReset,
  disabled = false,
}: HabitCardProps) {
  const { completions, colors, isDark } = useHabits();
  const today = todayKey();
  const accent = habitColor(habit.color, isDark, habit.customColor);
  const count = getCount(completions, habit.id, dateKey);
  const isQuit = habit.type === 'quit';
  const isCounter = habit.type === 'counter';
  const done = isDoneOn(habit, completions, dateKey);
  const progress = isQuit
    ? done
      ? 1
      : 0
    : progressFor(habit, count);

  const subtitle = isQuit
    ? done
      ? 'Держусь автоматически'
      : disabled
        ? 'Автоматически'
        : 'Срыв отмечен'
    : isCounter
      ? `${formatNumber(count)} из ${formatNumber(habit.target)}${
          habit.unit.trim() ? ` ${habit.unit.trim()}` : ''
        }`
      : done
        ? 'Выполнено'
        : scheduleLabel(habit.days);

  const accentMain = done ? colors.green : accent.main;
  const subtitleColor = done
    ? colors.greenText
    : isQuit
      ? colors.danger
      : isCounter
        ? colors.inkSecondary
        : colors.inkMuted;

  const fill = useAnimatedFraction(progress, 460);
  const fillWidth = fill.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${habit.name}. ${subtitle}`}
          accessibilityHint="Открывает подробности привычки"
          onPress={onOpen}
          style={({ pressed }) => [
            styles.openArea,
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={[styles.iconTile, { backgroundColor: accent.soft }]}>
            <HabitGlyph
              name={habit.icon}
              imageUri={habit.imageUri}
              color={accent.main}
              size={25}
              strokeWidth={2.3}
            />
          </View>

          <View style={styles.body}>
            <Text
              numberOfLines={1}
              style={[text.title, { color: colors.ink }]}
            >
              {habit.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[text.small, styles.subtitle, { color: subtitleColor }]}
            >
              {subtitle}
            </Text>
            {isCounter ? (
              <View
                style={[styles.track, { backgroundColor: colors.track }]}
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: habit.target,
                  now: count,
                }}
              >
                <Animated.View
                  style={[
                    styles.fill,
                    {
                      width: fillWidth,
                      backgroundColor: accentMain,
                    },
                  ]}
                />
              </View>
            ) : null}
          </View>
        </Pressable>

        {isQuit ? (
          onQuitReset && done ? (
            <Pressable
              onPress={onQuitReset}
              disabled={disabled}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Ну всё — отметить срыв по привычке «${habit.name}»`}
              accessibilityState={{ disabled }}
              style={({ pressed }) => [
                styles.quitButton,
                { backgroundColor: colors.dangerSoft },
                disabled && styles.disabledControl,
                pressed && !disabled && { opacity: 0.7 },
              ]}
            >
              <Text
                style={[
                  styles.quitButtonText,
                  { color: colors.danger },
                ]}
              >
                Ну всё
              </Text>
            </Pressable>
          ) : (
            <View
              style={[
                styles.quitButton,
                { backgroundColor: colors.dangerSoft },
                disabled && styles.disabledControl,
              ]}
            >
              <Text
                style={[
                  styles.quitButtonText,
                  { color: colors.danger },
                ]}
              >
                {done ? 'Держусь' : 'Срыв'}
              </Text>
            </View>
          )
        ) : onQuickLog ? (
          <CheckButton
            done={done}
            progress={progress}
            variant={isCounter ? 'counter' : 'binary'}
            accentColor={accent.main}
            colors={colors}
            disabled={disabled}
            onPress={onQuickLog}
            accessibilityLabel={
              done
                ? `Сбросить отметку «${habit.name}»`
                : isCounter
                  ? `Прибавить ${formatNumber(habit.step)} к привычке «${habit.name}»`
                  : `Отметить «${habit.name}» выполненной`
            }
          />
        ) : null}
      </View>

      <Pressable
        onPress={onOpen}
        accessibilityHint="Открывает подробности привычки"
        style={({ pressed }) => pressed && { opacity: 0.82 }}
      >
        <HabitMonthStrip
          habit={habit}
          completions={completions}
          today={today}
          lit={done && !disabled}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 54,
  },
  openArea: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconTile: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  subtitle: {
    marginTop: 2,
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 8,
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
  quitButton: {
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quitButtonText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  disabledControl: {
    opacity: 0.4,
  },
});
