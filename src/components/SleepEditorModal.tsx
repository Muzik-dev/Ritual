import React, { useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Minus, Plus, Trash2, X } from 'lucide-react-native';
import {
  WEEKDAY_LONG,
  addDaysKey,
  formatDateWithYear,
  getDayIndexFromKey,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import {
  SLEEP_MAX_HOURS,
  SLEEP_MIN_HOURS,
  SLEEP_PRESETS,
  SLEEP_STEP,
  clampSleepHours,
  formatSleepValue,
  sleepLevelMeta,
} from '@/store/sleep';
import { sleepTone } from '@/theme/sleep';
import { fonts, layout } from '@/theme/theme';
import { text } from '@/theme/typography';
import { hapticSelect } from '@/utils/haptics';
import { useEntrance, usePulseOnChange } from '@/utils/motion';

interface SleepEditorModalProps {
  visible: boolean;
  dateKey: string;
  todayKey: string;
  initialHours: number | null;
  onClose: () => void;
  onSave: (hours: number) => void;
  onClear: () => void;
}

function editorTitle(dateKey: string, today: string): string {
  if (dateKey === today) return 'Сегодня';
  if (dateKey === addDaysKey(today, -1)) return 'Вчера';
  return WEEKDAY_LONG[getDayIndexFromKey(dateKey)];
}

/**
 * Mounts the sheet only while visible so local state starts fresh from the
 * tapped day and no state-syncing effects are needed.
 */
export function SleepEditorModal(props: SleepEditorModalProps) {
  if (!props.visible) return null;
  return <SleepEditorSheet {...props} />;
}

function SleepEditorSheet({
  dateKey,
  todayKey,
  initialHours,
  onClose,
  onSave,
  onClear,
}: SleepEditorModalProps) {
  const { colors, isDark, settings } = useHabits();
  const insets = useSafeAreaInsets();
  const entrance = useEntrance(280);
  const [hours, setHours] = useState(() =>
    initialHours != null ? clampSleepHours(initialHours) : 8,
  );
  const valueScale = usePulseOnChange(hours);

  const level = sleepLevelMeta(hours)?.level ?? 0;
  const meta = sleepLevelMeta(hours);
  const tone = sleepTone(level, isDark);
  const hasExisting = initialHours != null;
  const atMin = hours <= SLEEP_MIN_HOURS;
  const atMax = hours >= SLEEP_MAX_HOURS;

  function changeValue(delta: number) {
    const next = clampSleepHours(hours + delta);
    if (next === hours) return;
    setHours(next);
    hapticSelect(settings.haptics);
  }

  function pickPreset(value: number) {
    const next = clampSleepHours(value);
    if (next === hours) return;
    setHours(next);
    hapticSelect(settings.haptics);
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
          accessibilityLabel="Закрыть"
        />
        <Animated.View
          accessibilityViewIsModal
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
            <View
              style={[styles.handle, { backgroundColor: colors.borderStrong }]}
            />
          </View>

          <View style={styles.titleRow}>
            <View style={styles.titleText}>
              <Text style={[text.overline, { color: colors.inkMuted }]}>
                Сон за ночь
              </Text>
              <Text style={[text.h2, { color: colors.ink, marginTop: 2 }]}>
                {editorTitle(dateKey, todayKey)}
              </Text>
              <Text
                style={[
                  text.small,
                  { color: colors.inkSecondary, marginTop: 2 },
                ]}
              >
                {formatDateWithYear(dateKey)}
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

          <View
            style={[
              styles.valuePanel,
              { backgroundColor: tone ? tone.soft : colors.surface },
            ]}
          >
            <View
              style={[
                styles.qualityPill,
                { backgroundColor: tone ? tone.main : colors.surfaceStrong },
              ]}
            >
              <Text
                style={[
                  text.caption,
                  {
                    color: tone ? tone.on : colors.inkSecondary,
                    fontSize: 13.5,
                    lineHeight: 17,
                  },
                ]}
              >
                {meta ? `${meta.label} · ${meta.range}` : 'Нет отметки'}
              </Text>
            </View>

            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => changeValue(-SLEEP_STEP)}
                disabled={atMin}
                accessibilityRole="button"
                accessibilityLabel="Уменьшить на 30 минут"
                accessibilityState={{ disabled: atMin }}
                style={({ pressed }) => [
                  styles.stepButton,
                  { backgroundColor: colors.surfaceElevated },
                  atMin && styles.disabled,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Minus color={colors.ink} size={24} strokeWidth={2.6} />
              </Pressable>

              <View style={styles.valueWrap}>
                <Animated.View
                  style={[
                    styles.valueRow,
                    { transform: [{ scale: valueScale }] },
                  ]}
                >
                  <Text
                    style={[styles.valueText, { color: colors.ink }]}
                    accessibilityLabel={`${formatSleepValue(hours)} часов`}
                  >
                    {formatSleepValue(hours)}
                  </Text>
                  <Text
                    style={[styles.valueUnit, { color: colors.inkSecondary }]}
                  >
                    ч
                  </Text>
                </Animated.View>
              </View>

              <Pressable
                onPress={() => changeValue(SLEEP_STEP)}
                disabled={atMax}
                accessibilityRole="button"
                accessibilityLabel="Увеличить на 30 минут"
                accessibilityState={{ disabled: atMax }}
                style={({ pressed }) => [
                  styles.stepButton,
                  { backgroundColor: colors.surfaceElevated },
                  atMax && styles.disabled,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Plus color={colors.ink} size={24} strokeWidth={2.6} />
              </Pressable>
            </View>

            <Text
              style={[
                text.caption,
                {
                  color: colors.inkMuted,
                  textAlign: 'center',
                  marginTop: 10,
                  fontSize: 13,
                  lineHeight: 18,
                },
              ]}
            >
              Шаг — 30 минут
            </Text>
          </View>

          <View style={styles.presetsBlock}>
            <Text
              style={[
                styles.sectionLabel,
                { color: colors.inkSecondary, marginBottom: 9 },
              ]}
            >
              Быстрый выбор
            </Text>
            <View style={styles.presetsRow}>
              {SLEEP_PRESETS.map((preset) => {
                const active = preset === hours;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => pickPreset(preset)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Выбрать ${preset} часов`}
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        backgroundColor: active
                          ? colors.inverse
                          : colors.surface,
                      },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text
                      style={[
                        text.smallSemibold,
                        {
                          color: active
                            ? colors.inverseText
                            : colors.inkSecondary,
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

          <View style={styles.actions}>
            {hasExisting ? (
              <Pressable
                onPress={onClear}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.clearButton,
                  { backgroundColor: colors.dangerSoft },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Trash2 color={colors.danger} size={18} strokeWidth={2.3} />
                <Text style={[text.smallSemibold, { color: colors.danger }]}>
                  Удалить
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => onSave(hours)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: colors.inverse },
                pressed && { opacity: 0.86 },
              ]}
            >
              <Check color={colors.inverseText} size={19} strokeWidth={2.6} />
              <Text
                style={[text.smallSemibold, { color: colors.inverseText }]}
              >
                Сохранить
              </Text>
            </Pressable>
          </View>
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
    marginBottom: 12,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  titleText: {
    flex: 1,
    minWidth: 0,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valuePanel: {
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: 'center',
  },
  qualityPill: {
    paddingHorizontal: 12,
    height: 25,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    gap: 12,
  },
  stepButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.38,
  },
  valueWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  valueText: {
    fontFamily: fonts.extrabold,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1.4,
  },
  valueUnit: {
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 26,
  },
  presetsBlock: {
    marginTop: 16,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  clearButton: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  saveButton: {
    flex: 1.4,
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
});
