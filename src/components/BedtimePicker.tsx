import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Minus, MoonStar, Plus } from 'lucide-react-native';
import { useHabits } from '@/store/HabitContext';
import {
  BEDTIME_PRESETS,
  BEDTIME_STEP_MINUTES,
  DEFAULT_BEDTIME_MINUTES,
  formatBedtime,
  parseBedtime,
  stepBedtime,
} from '@/store/sleepTracking';
import { fonts } from '@/theme/theme';
import { text } from '@/theme/typography';
import { hapticSelect } from '@/utils/haptics';

interface BedtimePickerProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Bedtime control: a big clock card with ±15 minute steppers and a row of
 * popular presets. Shared by onboarding and the profile settings.
 */
export function BedtimePicker({ value, onChange }: BedtimePickerProps) {
  const { colors, settings } = useHabits();
  const minutes = parseBedtime(value) ?? DEFAULT_BEDTIME_MINUTES;
  const display = formatBedtime(minutes);

  function adjust(direction: -1 | 1) {
    const next = stepBedtime(minutes, direction * BEDTIME_STEP_MINUTES);
    if (next === minutes) return;
    onChange(formatBedtime(next));
    hapticSelect(settings.haptics);
  }

  function pickPreset(preset: string) {
    if (preset === display) return;
    onChange(preset);
    hapticSelect(settings.haptics);
  }

  return (
    <View style={styles.root}>
      <View style={[styles.timeCard, { backgroundColor: colors.surface }]}>
        <View style={styles.timeHeader}>
          <MoonStar color={colors.purple} size={17} strokeWidth={2.2} />
          <Text style={[text.overline, { color: colors.inkMuted }]}>
            Время отхода ко сну
          </Text>
        </View>
        <Text
          accessibilityLabel={`Время отхода ко сну ${formatBedtime(minutes)}`}
          style={[styles.time, { color: colors.ink }]}
        >
          {display}
        </Text>
        <View style={styles.stepper}>
          <Pressable
            onPress={() => adjust(-1)}
            accessibilityRole="button"
            accessibilityLabel={`Уменьшить время на ${
              BEDTIME_STEP_MINUTES
            } минут`}
            style={({ pressed }) => [
              styles.stepButton,
              { backgroundColor: colors.surfaceElevated },
              pressed && { opacity: 0.65 },
            ]}
          >
            <Minus color={colors.ink} size={22} strokeWidth={2.6} />
          </Pressable>
          <Text style={[text.caption, { color: colors.inkMuted }]}>
            ± {BEDTIME_STEP_MINUTES} минут
          </Text>
          <Pressable
            onPress={() => adjust(1)}
            accessibilityRole="button"
            accessibilityLabel={`Увеличить время на ${
              BEDTIME_STEP_MINUTES
            } минут`}
            style={({ pressed }) => [
              styles.stepButton,
              { backgroundColor: colors.surfaceElevated },
              pressed && { opacity: 0.65 },
            ]}
          >
            <Plus color={colors.ink} size={22} strokeWidth={2.6} />
          </Pressable>
        </View>
      </View>

      <View style={styles.presets}>
        {BEDTIME_PRESETS.map((preset) => {
          const selected = preset === display;
          return (
            <Pressable
              key={preset}
              onPress={() => pickPreset(preset)}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              aria-checked={selected}
              accessibilityLabel={`Время сна ${preset}`}
              style={({ pressed }) => [
                styles.presetChip,
                {
                  backgroundColor: selected ? colors.inverse : colors.surface,
                },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text
                style={[
                  text.smallSemibold,
                  {
                    color: selected ? colors.inverseText : colors.inkSecondary,
                  },
                ]}
              >
                {preset}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 12,
  },
  timeCard: {
    borderRadius: 28,
    paddingVertical: 20,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  timeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  time: {
    fontFamily: fonts.extrabold,
    fontSize: 58,
    lineHeight: 66,
    letterSpacing: -2,
    marginTop: 4,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    gap: 12,
    marginTop: 8,
  },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  presetChip: {
    minWidth: 50,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
