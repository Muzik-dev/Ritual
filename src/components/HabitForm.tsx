import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Flame, ImagePlus, Plus, Trash2, X } from 'lucide-react-native';
import { ProgressRing } from '@/components/ProgressRing';
import { Screen } from '@/components/Screen';
import {
  ALL_DAYS,
  WEEKDAYS,
  WEEKDAY_SHORT,
  WEEKEND,
  formatNumber,
  isSameDays,
  scheduleLabel,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import type {
  Habit,
  HabitColorName,
  HabitIconName,
  HabitType,
  NewHabitInput,
} from '@/store/types';
import {
  HABIT_ICON_CATEGORIES,
  HABIT_ICONS,
  habitIconMeta,
  type HabitIconCategory,
} from '@/theme/habits';
import { HabitGlyph } from '@/components/HabitGlyph';
import {
  HueSlider,
  SHADE_DEFAULT,
  SHADE_MAX,
  SHADE_MIN,
  ShadeSlider,
  customAccentHex,
} from '@/components/HueSlider';
import {
  HABIT_COLOR_NAMES,
  fonts,
  habitColor,
  hexToHsl,
  hexToHue,
  layout,
} from '@/theme/theme';
import { shadowSoft, text } from '@/theme/typography';
import { hapticSelect, hapticSuccess } from '@/utils/haptics';
import { pickHabitImage } from '@/utils/habitImage';

interface HabitFormProps {
  mode: 'create' | 'edit';
  habit?: Habit;
}

const COLOR_LABELS: Record<HabitColorName, string> = {
  green: 'Зелёный',
  orange: 'Оранжевый',
  purple: 'Фиолетовый',
  blue: 'Синий',
  pink: 'Розовый',
  yellow: 'Жёлтый',
  teal: 'Бирюзовый',
  red: 'Красный',
};

const DAY_PRESETS = [
  { key: 'all', label: 'Каждый день', days: ALL_DAYS },
  { key: 'weekdays', label: 'Будни', days: WEEKDAYS },
  { key: 'weekend', label: 'Выходные', days: WEEKEND },
];

/** Deep, muted shades for people who prefer darker accents. */
const DARK_COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: 'Тёмно-зелёный', hex: '#1F5F43' },
  { name: 'Тёмно-оранжевый', hex: '#8A4B1E' },
  { name: 'Тёмно-фиолетовый', hex: '#4A3178' },
  { name: 'Тёмно-синий', hex: '#1F3F73' },
  { name: 'Тёмно-розовый', hex: '#7A2E4F' },
  { name: 'Тёмно-жёлтый', hex: '#7A5A12' },
  { name: 'Тёмно-бирюзовый', hex: '#174F52' },
  { name: 'Тёмно-красный', hex: '#7A2429' },
];

function clampShade(value: number): number {
  return Math.min(SHADE_MAX, Math.max(SHADE_MIN, Math.round(value)));
}

function digitsOnly(value: string): string {
  return value.replace(/[^\d]/g, '').slice(0, 7);
}

function goBackOrHome() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

export function HabitForm({ mode, habit }: HabitFormProps) {
  const {
    colors,
    isDark,
    settings,
    addHabit,
    updateHabit,
  } = useHabits();
  const insets = useSafeAreaInsets();
  const isEdit = mode === 'edit' && Boolean(habit);

  const initialIcon = habit?.icon ?? 'sun';
  const [name, setName] = useState(habit?.name ?? '');
  const [note, setNote] = useState(habit?.note ?? '');
  const [icon, setIcon] = useState<HabitIconName>(initialIcon);
  const [iconCategory, setIconCategory] = useState<
    HabitIconCategory | 'all'
  >(() => habitIconMeta(initialIcon)?.category ?? 'all');
  const [color, setColor] = useState<HabitColorName>(habit?.color ?? 'orange');
  const [customColor, setCustomColor] = useState<string | null>(
    habit?.customColor ?? null,
  );
  const [hue, setHue] = useState(() =>
    hexToHue(
      habit?.customColor ?? habitColor(habit?.color ?? 'orange', isDark).main,
    ),
  );
  const [shade, setShade] = useState(() =>
    habit?.customColor
      ? clampShade(hexToHsl(habit.customColor).l)
      : SHADE_DEFAULT,
  );
  const [imageUri, setImageUri] = useState<string | null>(
    habit?.imageUri ?? null,
  );
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState('');
  const [type, setType] = useState<HabitType>(habit?.type ?? 'binary');
  const [days, setDays] = useState<number[]>(habit?.days ?? ALL_DAYS);
  const [targetText, setTargetText] = useState(
    habit?.type === 'counter' ? String(habit.target) : '8',
  );
  const [stepText, setStepText] = useState(
    habit?.type === 'counter' ? String(habit.step) : '1',
  );
  const [unit, setUnit] = useState(habit?.unit ?? '');

  const isCounter = type === 'counter';
  const isQuit = type === 'quit';
  const target = isCounter ? Number.parseInt(targetText, 10) : 1;
  const step = isCounter ? Number.parseInt(stepText, 10) : 1;

  const nameValid = name.trim().length > 0;
  const daysValid = days.length > 0;
  const targetValid =
    !isCounter ||
    (Number.isFinite(target) && target >= 2 && target <= 1_000_000);
  const stepValid =
    !isCounter ||
    (Number.isFinite(step) && step >= 1 && targetValid && step <= target);
  const valid = nameValid && daysValid && targetValid && stepValid;

  const accent = habitColor(color, isDark, customColor);
  const selectedIconMeta = habitIconMeta(icon);
  const visibleIcons =
    iconCategory === 'all'
      ? HABIT_ICONS
      : HABIT_ICONS.filter((meta) => meta.category === iconCategory);
  const iconCategories: { id: HabitIconCategory | 'all'; label: string }[] = [
    { id: 'all', label: 'Все' },
    ...HABIT_ICON_CATEGORIES,
  ];

  const targetError = !isCounter
    ? ''
    : targetText.length === 0
      ? 'Укажи цель — например, 8.'
      : !targetValid
        ? 'Цель — целое число от 2 до 1 000 000.'
        : '';

  const stepError = !isCounter
    ? ''
    : stepText.length === 0
      ? 'Укажи, сколько добавляет одно нажатие.'
      : !targetValid
        ? 'Сначала укажи корректную цель.'
        : !stepValid
          ? `Шаг — целое число от 1 до ${formatNumber(target)}.`
          : '';

  function changeType(next: HabitType) {
    if (next === type) return;
    hapticSelect(settings.haptics);
    setType(next);
    if (next === 'counter' && targetText === '1') {
      setTargetText('8');
      setStepText('1');
    }
  }

  function toggleDay(index: number) {
    hapticSelect(settings.haptics);
    setDays((previous) =>
      previous.includes(index)
        ? previous.filter((day) => day !== index)
        : [...previous, index].sort((a, b) => a - b),
    );
  }

  function applyPreset(preset: number[]) {
    hapticSelect(settings.haptics);
    setDays([...preset]);
  }

  function selectColor(colorName: HabitColorName) {
    hapticSelect(settings.haptics);
    setColor(colorName);
    setCustomColor(null);
    setShade(SHADE_DEFAULT);
    setHue(hexToHue(habitColor(colorName, isDark).main));
  }

  function selectCustomHex(hex: string) {
    hapticSelect(settings.haptics);
    const hsl = hexToHsl(hex);
    setCustomColor(hex.toUpperCase());
    setHue(Math.round(hsl.h) % 360);
    setShade(clampShade(hsl.l));
  }

  function changeHue(next: number) {
    setHue(next);
    setCustomColor(customAccentHex(next, shade));
  }

  function changeShade(next: number) {
    const clamped = clampShade(next);
    setShade(clamped);
    setCustomColor(customAccentHex(hue, clamped));
  }

  function selectIcon(next: HabitIconName) {
    hapticSelect(settings.haptics);
    setIcon(next);
    setImageUri(null);
    setImageError('');
  }

  async function handlePickImage() {
    if (imageBusy) return;
    setImageBusy(true);
    setImageError('');
    try {
      const uri = await pickHabitImage();
      if (uri) {
        setImageUri(uri);
        hapticSuccess(settings.haptics);
      }
    } catch {
      setImageError('Не удалось выбрать изображение. Попробуй ещё раз.');
    } finally {
      setImageBusy(false);
    }
  }

  function handleSave() {
    if (!valid) return;
    const payload: NewHabitInput = {
      name: name.trim().slice(0, 40),
      note: note.trim().slice(0, 90),
      icon,
      color,
      customColor: customColor ?? null,
      imageUri: imageUri ?? null,
      type,
      target: isCounter ? target : 1,
      step: isCounter ? step : 1,
      unit: isCounter ? unit.trim().slice(0, 20) : '',
      days: [...days].sort((a, b) => a - b),
    };
    if (isEdit && habit) {
      updateHabit(habit.id, payload);
    } else {
      addHabit(payload);
    }
    hapticSuccess(settings.haptics);
    goBackOrHome();
  }

  const previewSubtitle = isCounter
    ? `${scheduleLabel(days)} · ${formatNumber(
        targetValid ? target : 0,
      )} ${unit.trim() || 'ед.'}`
    : isQuit
      ? `${scheduleLabel(days)} · держусь`
      : `${scheduleLabel(days)} · отметка`;

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.topBar,
            { paddingTop: insets.top + 8 },
          ]}
        >
          <Pressable
            onPress={goBackOrHome}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: colors.surface },
              pressed && { opacity: 0.7 },
            ]}
          >
            <X color={colors.ink} size={21} strokeWidth={2.4} />
          </Pressable>
          <Text style={[text.h3, { color: colors.ink }]}>
            {isEdit ? 'Редактировать' : 'Новая привычка'}
          </Text>
          <View style={styles.topBarSpacer} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[text.overline, { color: colors.inkMuted }]}>
            Превью
          </Text>
          <View
            style={[
              styles.previewCard,
              { backgroundColor: colors.surface },
              shadowSoft,
            ]}
          >
            <View
              style={[
                styles.previewIcon,
                { backgroundColor: accent.soft },
              ]}
            >
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  accessibilityIgnoresInvertColors
                  resizeMode="cover"
                  style={styles.previewImage}
                />
              ) : (
                <HabitGlyph
                  name={icon}
                  color={accent.main}
                  size={26}
                  strokeWidth={2.3}
                />
              )}
            </View>
            <View style={styles.previewBody}>
              <Text
                numberOfLines={1}
                style={[
                  text.title,
                  { color: nameValid ? colors.ink : colors.inkMuted },
                ]}
              >
                {name.trim() || 'Название привычки'}
              </Text>
              <Text
                numberOfLines={1}
                style={[text.small, { color: colors.inkSecondary }]}
              >
                {previewSubtitle}
              </Text>
            </View>
            <ProgressRing
              size={42}
              strokeWidth={2.8}
              progress={0}
              color={accent.main}
              trackColor={colors.borderStrong}
            >
              {isCounter ? (
                <Plus color={colors.inkSecondary} size={18} strokeWidth={2.6} />
              ) : isQuit ? (
                <Flame color={colors.inkSecondary} size={18} strokeWidth={2.4} />
              ) : (
                <Check color={colors.inkMuted} size={18} strokeWidth={2.6} />
              )}
            </ProgressRing>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.inkSecondary }]}>
              Название
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Например, «Читать 20 минут»"
              placeholderTextColor={colors.inkMuted}
              maxLength={40}
              selectionColor={colors.green}
              returnKeyType="next"
              accessibilityLabel="Название привычки"
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.ink,
                  fontFamily: fonts.semibold,
                  fontSize: 16,
                },
              ]}
            />
            <Text style={[text.caption, styles.helper, { color: colors.inkMuted }]}>
              {name.length}/40 · коротко и понятно, что именно сделать
            </Text>

            <Text
              style={[
                styles.label,
                { color: colors.inkSecondary, marginTop: 18 },
              ]}
            >
              Заметка <Text style={{ color: colors.inkMuted }}>· необязательно</Text>
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Зачем тебе эта привычка?"
              placeholderTextColor={colors.inkMuted}
              maxLength={90}
              selectionColor={colors.green}
              accessibilityLabel="Заметка к привычке"
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.ink,
                  fontFamily: fonts.medium,
                  fontSize: 15,
                },
              ]}
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.inkSecondary }]}>
              Как отмечать
            </Text>
            <View
              style={[
                styles.segment,
                { backgroundColor: colors.surface },
              ]}
            >
              {(
                [
                  { value: 'binary', label: 'Отметка', Icon: Check },
                  { value: 'counter', label: 'Счётчик', Icon: Plus },
                  { value: 'quit', label: 'Злая', Icon: Flame },
                ] as const
              ).map(({ value, label, Icon }) => {
                const active = type === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => changeType(value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.segmentItem,
                      active && [
                        styles.segmentItemActive,
                        { backgroundColor: colors.surfaceElevated },
                        shadowSoft,
                      ],
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <Icon
                      size={17}
                      color={active ? colors.ink : colors.inkMuted}
                      strokeWidth={2.6}
                    />
                    <Text
                      style={[
                        text.smallSemibold,
                        {
                          color: active ? colors.ink : colors.inkSecondary,
                          fontSize: 14,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[text.small, styles.typeHint, { color: colors.inkMuted }]}>
              {isQuit
                ? 'Злая привычка — та же механика, но автоматически: каждый запланированный день засчитывается сам. Сорвался — сам нажми «Ну всё» на карточке или в деталях; пока не нажал, серия держится.'
                : isCounter
                  ? 'Счётчик копит прогресс: стаканы воды, страницы, шаги. Одно нажатие добавляет шаг.'
                  : 'Отметка — сделал или нет. Один тап по кружку завершает привычку на сегодня.'}
            </Text>

            {isCounter ? (
              <View
                style={[
                  styles.counterCard,
                  { backgroundColor: colors.surface },
                ]}
              >
                <View style={styles.fieldRow}>
                  <View style={styles.flex}>
                    <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                      Цель
                    </Text>
                    <TextInput
                      value={targetText}
                      onChangeText={(value) => setTargetText(digitsOnly(value))}
                      keyboardType="number-pad"
                      inputMode="numeric"
                      maxLength={7}
                      selectionColor={colors.green}
                      accessibilityLabel="Цель за день"
                      style={[
                        styles.fieldInput,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: targetError
                            ? colors.danger
                            : colors.border,
                          color: colors.ink,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                      Шаг за нажатие
                    </Text>
                    <TextInput
                      value={stepText}
                      onChangeText={(value) => setStepText(digitsOnly(value))}
                      keyboardType="number-pad"
                      inputMode="numeric"
                      maxLength={7}
                      selectionColor={colors.green}
                      accessibilityLabel="Шаг за одно нажатие"
                      style={[
                        styles.fieldInput,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: stepError ? colors.danger : colors.border,
                          color: colors.ink,
                        },
                      ]}
                    />
                  </View>
                </View>
                <View>
                  <Text style={[styles.fieldLabel, { color: colors.inkSecondary }]}>
                    Единица измерения
                  </Text>
                  <TextInput
                    value={unit}
                    onChangeText={setUnit}
                    placeholder="стаканов, страниц, шагов"
                    placeholderTextColor={colors.inkMuted}
                    maxLength={20}
                    selectionColor={colors.green}
                    accessibilityLabel="Единица измерения"
                    style={[
                      styles.fieldInput,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>
                {targetError || stepError ? (
                  <Text style={[text.small, { color: colors.danger }]}>
                    {targetError || stepError}
                  </Text>
                ) : (
                  <Text style={[text.small, { color: colors.inkMuted }]}>
                    Одно нажатие: +{formatNumber(step)}. Цель —{' '}
                    {formatNumber(target)}.
                  </Text>
                )}
              </View>
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.inkSecondary }]}>
              Расписание
            </Text>
            <View style={styles.presetRow}>
              {DAY_PRESETS.map((preset) => {
                const active = isSameDays(days, preset.days);
                return (
                  <Pressable
                    key={preset.key}
                    onPress={() => applyPreset(preset.days)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        backgroundColor: active
                          ? colors.inverse
                          : colors.surface,
                      },
                      pressed && { opacity: 0.75 },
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
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.daysRow}>
              {WEEKDAY_SHORT.map((label, index) => {
                const selected = days.includes(index);
                return (
                  <Pressable
                    key={index}
                    onPress={() => toggleDay(index)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={label}
                    style={({ pressed }) => [
                      styles.dayCircle,
                      {
                        backgroundColor: selected
                          ? colors.inverse
                          : colors.surface,
                      },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayCircleText,
                        {
                          color: selected
                            ? colors.inverseText
                            : colors.inkMuted,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {!daysValid ? (
              <Text
                style={[
                  text.small,
                  { color: colors.danger, marginTop: 10 },
                ]}
              >
                Выбери хотя бы один день недели.
              </Text>
            ) : (
              <Text
                style={[
                  text.small,
                  { color: colors.inkMuted, marginTop: 10 },
                ]}
              >
                {scheduleLabel(days)}. Отмечать можно в любой день, но прогресс считается по расписанию.
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.iconHeader}>
              <Text
                style={[
                  styles.label,
                  { color: colors.inkSecondary, marginBottom: 0 },
                ]}
              >
                Иконка
              </Text>
              {imageUri ? (
                <Text
                  numberOfLines={1}
                  style={[text.caption, { color: accent.main, flexShrink: 1 }]}
                >
                  Своё изображение
                </Text>
              ) : selectedIconMeta ? (
                <Text
                  numberOfLines={1}
                  style={[text.caption, { color: accent.main, flexShrink: 1 }]}
                >
                  {selectedIconMeta.label}
                </Text>
              ) : null}
            </View>

            <View
              style={[
                styles.uploadCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: imageUri ? accent.main : colors.border,
                },
              ]}
            >
              <View
                style={[styles.uploadPreview, { backgroundColor: accent.soft }]}
              >
                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    accessibilityIgnoresInvertColors
                    resizeMode="cover"
                    style={styles.uploadImage}
                  />
                ) : (
                  <ImagePlus color={accent.main} size={20} strokeWidth={2.2} />
                )}
              </View>
              <View style={styles.uploadBody}>
                <Text
                  numberOfLines={1}
                  style={[text.smallSemibold, { color: colors.ink }]}
                >
                  Своё изображение
                </Text>
                <Text
                  numberOfLines={2}
                  style={[text.caption, { color: colors.inkMuted }]}
                >
                  Вместо иконки — фото или картинка
                </Text>
              </View>
              <Pressable
                onPress={handlePickImage}
                disabled={imageBusy}
                accessibilityRole="button"
                accessibilityLabel={
                  imageUri ? 'Заменить изображение' : 'Загрузить изображение'
                }
                accessibilityState={{ disabled: imageBusy }}
                style={({ pressed }) => [
                  styles.uploadButton,
                  { backgroundColor: colors.inverse },
                  (pressed || imageBusy) && { opacity: 0.78 },
                ]}
              >
                <Text
                  style={[
                    text.caption,
                    {
                      color: colors.inverseText,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {imageBusy ? '…' : imageUri ? 'Заменить' : 'Выбрать'}
                </Text>
              </Pressable>
            </View>
            {imageError ? (
              <Text
                style={[
                  text.caption,
                  styles.uploadError,
                  { color: colors.danger },
                ]}
              >
                {imageError}
              </Text>
            ) : null}
            {imageUri ? (
              <Pressable
                onPress={() => {
                  hapticSelect(settings.haptics);
                  setImageUri(null);
                }}
                accessibilityRole="button"
                accessibilityLabel="Убрать изображение"
                hitSlop={8}
                style={({ pressed }) => [
                  styles.removeImage,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Trash2 color={colors.inkMuted} size={14} strokeWidth={2.3} />
                <Text style={[text.caption, { color: colors.inkSecondary }]}>
                  Убрать изображение
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.categoryWrap}>
              {iconCategories.map((category) => {
                const active = category.id === iconCategory;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => {
                      hapticSelect(settings.haptics);
                      setIconCategory(category.id);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Категория иконок: ${category.label}`}
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.categoryChip,
                      {
                        backgroundColor: active ? accent.soft : colors.surface,
                        borderColor: active ? accent.main : colors.border,
                      },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        {
                          color: active ? accent.main : colors.inkSecondary,
                        },
                      ]}
                    >
                      {category.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.iconGrid}>
              {visibleIcons.map((meta) => {
                const selected = !imageUri && meta.name === icon;
                const MetaIcon = meta.Icon;
                return (
                  <Pressable
                    key={meta.name}
                    onPress={() => selectIcon(meta.name)}
                    accessibilityRole="button"
                    accessibilityLabel={meta.label}
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.iconCell,
                      {
                        backgroundColor: selected
                          ? accent.soft
                          : colors.surface,
                        borderColor: selected ? accent.main : 'transparent',
                      },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <MetaIcon
                      color={selected ? accent.main : colors.inkSecondary}
                      size={22}
                      strokeWidth={2.2}
                    />
                  </Pressable>
                );
              })}
            </View>
            <Text
              style={[
                text.caption,
                styles.iconHint,
                { color: colors.inkMuted },
              ]}
            >
              {imageUri
                ? 'Нажми на иконку, чтобы вернуться к ней'
                : `${visibleIcons.length === HABIT_ICONS.length ? `${HABIT_ICONS.length} иконок` : `${visibleIcons.length} из ${HABIT_ICONS.length} иконок`} · выбери категорию или открой «Все»`}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.inkSecondary }]}>
              Цвет
            </Text>
            <View style={styles.colorRow}>
              {HABIT_COLOR_NAMES.map((colorName) => {
                const tone = habitColor(colorName, isDark);
                const selected = customColor == null && colorName === color;
                return (
                  <Pressable
                    key={colorName}
                    onPress={() => selectColor(colorName)}
                    accessibilityRole="button"
                    accessibilityLabel={COLOR_LABELS[colorName]}
                    accessibilityState={{ selected }}
                    hitSlop={4}
                    style={({ pressed }) => [
                      styles.swatchOuter,
                      {
                        borderColor: selected ? colors.ink : 'transparent',
                      },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: tone.main },
                      ]}
                    >
                      {selected ? (
                        <Check
                          color={isDark ? '#151516' : '#FFFFFF'}
                          size={16}
                          strokeWidth={3.2}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.darkColors}>
              <Text
                style={[
                  text.smallSemibold,
                  { color: colors.inkSecondary, marginBottom: 8 },
                ]}
              >
                Тёмные оттенки
              </Text>
              <View style={styles.colorRow}>
                {DARK_COLOR_PRESETS.map((preset) => {
                  const selected =
                    customColor?.toUpperCase() === preset.hex.toUpperCase();
                  return (
                    <Pressable
                      key={preset.hex}
                      onPress={() => selectCustomHex(preset.hex)}
                      accessibilityRole="button"
                      accessibilityLabel={preset.name}
                      accessibilityState={{ selected }}
                      hitSlop={4}
                      style={({ pressed }) => [
                        styles.swatchOuter,
                        {
                          borderColor: selected ? colors.ink : 'transparent',
                        },
                        pressed && { opacity: 0.72 },
                      ]}
                    >
                      <View
                        style={[
                          styles.swatch,
                          { backgroundColor: preset.hex },
                        ]}
                      >
                        {selected ? (
                          <Check color="#FFFFFF" size={16} strokeWidth={3.2} />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.customColor}>
              <View style={styles.customColorHeader}>
                <Text
                  style={[
                    text.smallSemibold,
                    { color: colors.inkSecondary },
                  ]}
                >
                  Свой цвет
                </Text>
                <View style={styles.customColorValue}>
                  <View
                    style={[
                      styles.customDot,
                      { backgroundColor: accent.main },
                    ]}
                  />
                  <Text
                    numberOfLines={1}
                    style={[text.caption, { color: colors.inkMuted }]}
                  >
                    {customColor ?? 'двигай шкалы — выбери оттенок и темноту'}
                  </Text>
                </View>
              </View>
              <HueSlider
                hue={hue}
                onChange={changeHue}
                onSlidingComplete={() => hapticSelect(settings.haptics)}
                accessibilityLabel="Оттенок"
              />
              <Text
                style={[
                  text.caption,
                  { color: colors.inkMuted, marginTop: 8, marginBottom: 2 },
                ]}
              >
                Темнее ← → светлее
              </Text>
              <ShadeSlider
                hue={hue}
                lightness={shade}
                onChange={changeShade}
                onSlidingComplete={() => hapticSelect(settings.haptics)}
                accessibilityLabel="Темнота цвета"
              />
            </View>
          </View>
        </ScrollView>

        <View
          pointerEvents="box-none"
          style={[styles.saveWrap, { paddingBottom: Math.max(insets.bottom, 14) }]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['transparent', colors.bg]}
            locations={[0, 0.55]}
            style={styles.saveFade}
          />
          <Pressable
            onPress={handleSave}
            disabled={!valid}
            accessibilityRole="button"
            accessibilityLabel={isEdit ? 'Сохранить изменения' : 'Создать привычку'}
            accessibilityState={{ disabled: !valid }}
            style={({ pressed }) => [
              styles.saveButton,
              {
                backgroundColor: valid ? colors.inverse : colors.surfaceStrong,
              },
              pressed && valid && { opacity: 0.9, transform: [{ scale: 0.99 }] },
            ]}
          >
            {isEdit ? (
              <Check
                color={valid ? colors.inverseText : colors.inkMuted}
                size={21}
                strokeWidth={2.6}
              />
            ) : (
              <Plus
                color={valid ? colors.inverseText : colors.inkMuted}
                size={23}
                strokeWidth={2.5}
              />
            )}
            <Text
              style={[
                text.h3,
                {
                  color: valid ? colors.inverseText : colors.inkMuted,
                  fontSize: 17,
                },
              ]}
            >
              {isEdit ? 'Сохранить изменения' : 'Создать привычку'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.gutter,
    paddingBottom: 10,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarSpacer: {
    width: 40,
  },
  content: {
    paddingHorizontal: layout.gutter,
    paddingTop: 12,
    paddingBottom: 140,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 9,
    borderRadius: 24,
    padding: 14,
    paddingRight: 16,
  },
  previewIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: 40,
    height: 40,
    borderRadius: 13,
  },
  previewBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  section: {
    marginTop: 26,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 13.5,
    lineHeight: 18,
    marginBottom: 9,
  },
  input: {
    height: 52,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 0,
  },
  helper: {
    marginTop: 7,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 19,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    height: 44,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentItemActive: {
    // Colors are applied inline.
  },
  typeHint: {
    marginTop: 9,
    lineHeight: 19,
  },
  counterCard: {
    marginTop: 14,
    borderRadius: 20,
    padding: 14,
    gap: 12,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fieldLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 6,
  },
  fieldInput: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 0,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  presetChip: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 13,
  },
  dayCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  iconHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  uploadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    padding: 10,
    paddingRight: 12,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  uploadPreview: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  uploadImage: {
    width: 40,
    height: 40,
    borderRadius: 12,
  },
  uploadBody: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  uploadButton: {
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadError: {
    marginTop: 6,
  },
  removeImage: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 8,
    paddingVertical: 4,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
    marginBottom: 11,
  },
  categoryChip: {
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryChipText: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconHint: {
    marginTop: 10,
  },
  iconCell: {
    width: 46,
    height: 46,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkColors: {
    marginTop: 16,
  },
  customColor: {
    marginTop: 16,
  },
  customColorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  customColorValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  customDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  swatchOuter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.gutter,
  },
  saveFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 128,
  },
  saveButton: {
    height: 58,
    borderRadius: 29,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
