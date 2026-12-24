import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BedDouble,
  Check,
  ChevronRight,
  Heart,
  ListChecks,
  Monitor,
  Moon,
  MoonStar,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Vibrate,
  X,
} from 'lucide-react-native';
import { AvatarPicker } from '@/components/AvatarPicker';
import { BedtimePicker } from '@/components/BedtimePicker';
import { BrandLogo } from '@/components/BrandLogo';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Screen } from '@/components/Screen';
import { UserAvatar } from '@/components/UserAvatar';
import {
  daysWord,
  formatMonthYear,
  todayKey as getTodayKey,
} from '@/store/date';
import { useHabits } from '@/store/HabitContext';
import {
  activeHabits,
  overallBestStreak,
  totalDoneAcrossHabits,
} from '@/store/selectors';
import {
  SLEEP_ACTIVE_BUFFER_MINUTES,
  SLEEP_AWAY_THRESHOLD_MINUTES,
  formatMinutesLabel,
  normalizeBedtime,
} from '@/store/sleepTracking';
import type { ThemePreference } from '@/store/types';
import { fonts, layout } from '@/theme/theme';
import { shadowSoft, text } from '@/theme/typography';
import {
  hapticImpact,
  hapticSelect,
  hapticSuccess,
  hapticWarning,
} from '@/utils/haptics';

type ConfirmAction = 'progress' | 'all' | 'sleep' | null;

const THEMES: {
  key: ThemePreference;
  label: string;
  Icon: typeof Monitor;
}[] = [
  { key: 'system', label: 'Система', Icon: Monitor },
  { key: 'light', label: 'Светлая', Icon: Sun },
  { key: 'dark', label: 'Тёмная', Icon: Moon },
];

export default function ProfileScreen() {
  const {
    habits,
    completions,
    settings,
    colors,
    updateSettings,
    clearProgress,
    clearSleep,
    clearAllHabits,
  } = useHabits();
  const insets = useSafeAreaInsets();
  const today = getTodayKey();
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState<string | null>(
    settings.avatar,
  );
  const [bedtimeOpen, setBedtimeOpen] = useState(false);
  const [bedtimeDraft, setBedtimeDraft] = useState(settings.bedtime);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);

  const data = useMemo(() => {
    const active = activeHabits(habits);
    const totalDone = totalDoneAcrossHabits(habits, completions, today);
    const best = overallBestStreak(completions, today);
    const earliest = habits.reduce<string | null>((current, habit) => {
      if (!current) return habit.createdAt;
      return habit.createdAt < current ? habit.createdAt : current;
    }, null);
    return { active, archivedCount: habits.length - active.length, totalDone, best, earliest };
  }, [habits, completions, today]);

  const { active, archivedCount, totalDone, best, earliest } = data;
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  function openAvatarEditor() {
    hapticSelect(settings.haptics);
    setAvatarDraft(settings.avatar);
    setAvatarOpen(true);
  }

  function saveAvatar() {
    updateSettings({ avatar: avatarDraft });
    hapticSuccess(settings.haptics);
    setAvatarOpen(false);
  }

  function openBedtimeEditor() {
    hapticSelect(settings.haptics);
    setBedtimeDraft(settings.bedtime);
    setBedtimeOpen(true);
  }

  function saveBedtime() {
    updateSettings({ bedtime: normalizeBedtime(bedtimeDraft) });
    hapticSuccess(settings.haptics);
    setBedtimeOpen(false);
  }

  function changeTheme(theme: ThemePreference) {
    hapticSelect(settings.haptics);
    updateSettings({ theme });
  }

  function confirmReset() {
    if (confirmAction === 'progress') {
      clearProgress();
    } else if (confirmAction === 'all') {
      clearAllHabits();
    } else if (confirmAction === 'sleep') {
      clearSleep();
    }
    setConfirmAction(null);
    hapticWarning(settings.haptics);
  }

  const confirmTitle =
    confirmAction === 'all'
      ? 'Удалить все привычки?'
      : confirmAction === 'sleep'
        ? 'Очистить данные сна?'
        : 'Сбросить прогресс?';
  const confirmMessage =
    confirmAction === 'all'
      ? 'Исчезнут все привычки, их расписание и история отметок. Данные сна останутся. Это действие нельзя отменить.'
      : confirmAction === 'sleep'
        ? 'Все отметки сна исчезнут, а карта сна опустеет. Привычки и их история останутся на месте.'
        : 'Все отметки привычек и серии обнулятся. Сами привычки и их расписание останутся на месте, данные сна не изменятся.';
  const confirmLabel =
    confirmAction === 'all'
      ? 'Удалить всё'
      : confirmAction === 'sleep'
        ? 'Очистить сон'
        : 'Сбросить прогресс';
  const ConfirmIcon =
    confirmAction === 'all'
      ? Trash2
      : confirmAction === 'sleep'
        ? BedDouble
        : RotateCcw;

  return (
    <Screen withDecor>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
      >
        <Text style={[text.hero, { color: colors.ink }]}>Профиль</Text>
        <Text
          style={[text.small, { color: colors.inkSecondary, marginTop: 4 }]}
        >
          Твой ритм, настройки и данные
        </Text>

        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface },
            shadowSoft,
          ]}
        >
          <View style={styles.profileTop}>
            <Pressable
              onPress={openAvatarEditor}
              accessibilityRole="button"
              accessibilityLabel="Изменить аватарку"
              style={({ pressed }) => [
                styles.avatarButton,
                pressed && { opacity: 0.78 },
              ]}
            >
              <UserAvatar size={62} />
              <View
                style={[
                  styles.avatarBadge,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.surface,
                  },
                ]}
              >
                <Pencil
                  color={colors.inkSecondary}
                  size={11}
                  strokeWidth={2.5}
                />
              </View>
            </Pressable>
            <View style={styles.profileText}>
              <Text style={[styles.profileTitle, { color: colors.ink }]}>
                Твой профиль
              </Text>
              <Text style={[text.small, { color: colors.inkMuted }]}>
                {earliest
                  ? `В Ritual с ${formatMonthYear(earliest)}`
                  : 'Начни свой ритм сегодня'}
              </Text>
            </View>
          </View>

          <View style={[styles.profileDivider, { backgroundColor: colors.border }]} />

          <View style={styles.profileStats}>
            <View style={styles.profileStat}>
              <Text style={[styles.profileStatValue, { color: colors.ink }]}>
                {active.length}
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                привычек
              </Text>
            </View>
            <View
              style={[styles.statDivider, { backgroundColor: colors.border }]}
            />
            <View style={styles.profileStat}>
              <Text style={[styles.profileStatValue, { color: colors.ink }]}>
                {totalDone}
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                отметок
              </Text>
            </View>
            <View
              style={[styles.statDivider, { backgroundColor: colors.border }]}
            />
            <View style={styles.profileStat}>
              <Text style={[styles.profileStatValue, { color: colors.ink }]}>
                {best}
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                {daysWord(best)} рекорд
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => {
            hapticSelect(settings.haptics);
            router.push('/habits');
          }}
          accessibilityRole="button"
          accessibilityLabel={`Мои привычки: ${active.length} активных, ${archivedCount} в архиве`}
          style={({ pressed }) => [
            styles.habitsLink,
            { backgroundColor: colors.surface },
            pressed && { opacity: 0.7 },
          ]}
        >
          <View
            style={[styles.settingIcon, { backgroundColor: colors.orangeSoft }]}
          >
            <ListChecks color={colors.orange} size={19} strokeWidth={2.2} />
          </View>
          <View style={styles.settingBody}>
            <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
              Мои привычки
            </Text>
            <Text style={[text.caption, { color: colors.inkMuted }]}>
              Активные и архивные привычки
            </Text>
          </View>
          <ChevronRight color={colors.inkMuted} size={19} strokeWidth={2.2} />
        </Pressable>

        <Text style={[styles.sectionTitle, { color: colors.ink }]}>
          Оформление
        </Text>
        <View
          style={[styles.themeCard, { backgroundColor: colors.surface }]}
        >
          {THEMES.map(({ key, label, Icon }) => {
            const selected = settings.theme === key;
            return (
              <Pressable
                key={key}
                onPress={() => changeTheme(key)}
                accessibilityRole="radio"
                aria-checked={selected}
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`Тема: ${label}`}
                style={({ pressed }) => [
                  styles.themeOption,
                  selected && {
                    backgroundColor: colors.inverse,
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Icon
                  color={selected ? colors.inverseText : colors.inkSecondary}
                  size={22}
                  strokeWidth={2.1}
                />
                <Text
                  style={[
                    text.caption,
                    {
                      color: selected
                        ? colors.inverseText
                        : colors.inkSecondary,
                      fontSize: 11.5,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.ink }]}>
          Настройки
        </Text>
        <View
          style={[styles.settingsCard, { backgroundColor: colors.surface }]}
        >
          <View style={styles.settingRow}>
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Vibrate color={colors.inkSecondary} size={19} strokeWidth={2.2} />
            </View>
            <View style={styles.settingBody}>
              <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
                Вибрация при отметке
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                Мягкий отклик, когда привычка выполнена
              </Text>
            </View>
            <Switch
              value={settings.haptics}
              onValueChange={(value) => {
                updateSettings({ haptics: value });
                if (value) hapticSelect(true);
              }}
              trackColor={{
                false: colors.surfaceStrong,
                true: colors.green,
              }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.surfaceStrong}
              accessibilityLabel="Вибрация при отметке"
            />
          </View>
          <View
            style={[styles.settingDivider, { backgroundColor: colors.border }]}
          />
          <Pressable
            onPress={openBedtimeEditor}
            accessibilityRole="button"
            accessibilityLabel={`Время отхода ко сну: ${settings.bedtime}. Изменить`}
            style={({ pressed }) => [
              styles.settingRow,
              pressed && { opacity: 0.65 },
            ]}
          >
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: colors.purpleSoft },
              ]}
            >
              <MoonStar color={colors.purple} size={19} strokeWidth={2.2} />
            </View>
            <View style={styles.settingBody}>
              <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
                Время отхода ко сну
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                {settings.bedtime} · автотрекинг сна
              </Text>
            </View>
            <ChevronRight color={colors.inkMuted} size={19} strokeWidth={2.2} />
          </Pressable>
          <View
            style={[styles.settingDivider, { backgroundColor: colors.border }]}
          />
          <Pressable
            onPress={() => {
              hapticImpact(settings.haptics);
              setConfirmAction('progress');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.settingRow,
              pressed && { opacity: 0.65 },
            ]}
          >
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <RotateCcw
                color={colors.inkSecondary}
                size={19}
                strokeWidth={2.2}
              />
            </View>
            <View style={styles.settingBody}>
              <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
                Сбросить прогресс
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                Обнулить все отметки, оставив привычки
              </Text>
            </View>
          </Pressable>
          <View
            style={[styles.settingDivider, { backgroundColor: colors.border }]}
          />
          <Pressable
            onPress={() => {
              hapticImpact(settings.haptics);
              setConfirmAction('sleep');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.settingRow,
              pressed && { opacity: 0.65 },
            ]}
          >
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: colors.purpleSoft },
              ]}
            >
              <BedDouble color={colors.purple} size={19} strokeWidth={2.2} />
            </View>
            <View style={styles.settingBody}>
              <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
                Очистить данные сна
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                Удалить все отметки из карты сна
              </Text>
            </View>
          </Pressable>
          <View
            style={[styles.settingDivider, { backgroundColor: colors.border }]}
          />
          <Pressable
            onPress={() => {
              hapticImpact(settings.haptics);
              setConfirmAction('all');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.settingRow,
              pressed && { opacity: 0.65 },
            ]}
          >
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: colors.dangerSoft },
              ]}
            >
              <Trash2 color={colors.danger} size={19} strokeWidth={2.2} />
            </View>
            <View style={styles.settingBody}>
              <Text style={[text.title, { color: colors.danger, fontSize: 15 }]}>
                Удалить все привычки
              </Text>
              <Text style={[text.caption, { color: colors.inkMuted }]}>
                Очистить трекер и начать с чистого листа
              </Text>
            </View>
          </Pressable>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.ink }]}>
          О приложении
        </Text>
        <View
          style={[styles.aboutCard, { backgroundColor: colors.surface }]}
        >
          <View style={styles.aboutTop}>
            <BrandLogo compact />
            <Text style={[text.caption, { color: colors.inkMuted }]}>
              v{appVersion}
            </Text>
          </View>
          <Text
            style={[
              text.body,
              { color: colors.inkSecondary, marginTop: 10, fontSize: 14 },
            ]}
          >
            Ritual помогает превращать маленькие действия в устойчивый ритм.
            Без давления и лишнего шума — только твои шаги и прогресс.
          </Text>
          <View style={[styles.privacyRow, { marginTop: 14 }]}>
            <ShieldCheck
              color={colors.greenText}
              size={17}
              strokeWidth={2.2}
            />
            <Text style={[text.caption, { color: colors.inkMuted }]}>
              Все данные хранятся только на этом устройстве
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Heart color={colors.inkFaint} size={14} strokeWidth={2} />
          <Text style={[text.caption, { color: colors.inkMuted }]}>
            Маленькие шаги. Большой ритм.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={avatarOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setAvatarOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.overlay },
            ]}
            onPress={() => setAvatarOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
          />
          <View
            style={[
              styles.avatarCard,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[text.h3, { color: colors.ink }]}>Аватарка</Text>
              <Pressable
                onPress={() => setAvatarOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Закрыть"
              >
                <X color={colors.inkMuted} size={20} strokeWidth={2.3} />
              </Pressable>
            </View>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.avatarScroll}
            >
              <AvatarPicker
                compact
                value={avatarDraft}
                onChange={setAvatarDraft}
              />
            </ScrollView>
            <Pressable
              onPress={saveAvatar}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: colors.inverse },
                pressed && { opacity: 0.86 },
              ]}
            >
              <Check color={colors.inverseText} size={19} strokeWidth={2.6} />
              <Text style={[text.smallSemibold, { color: colors.inverseText }]}>
                Сохранить
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={bedtimeOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setBedtimeOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.overlay },
            ]}
            onPress={() => setBedtimeOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[text.h3, { color: colors.ink }]}>Время сна</Text>
              <Pressable
                onPress={() => setBedtimeOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Закрыть"
              >
                <X color={colors.inkMuted} size={20} strokeWidth={2.3} />
              </Pressable>
            </View>
            <BedtimePicker
              value={bedtimeDraft}
              onChange={setBedtimeDraft}
            />
            <Text
              style={[
                text.caption,
                {
                  color: colors.inkMuted,
                  marginTop: 12,
                  lineHeight: 17,
                },
              ]}
            >
              {`После этого времени Ritual начнёт следить за сном: ${formatMinutesLabel(
                SLEEP_AWAY_THRESHOLD_MINUTES,
              )} без телефона запустят таймер, а короткие взгляды на экран до ${formatMinutesLabel(
                SLEEP_ACTIVE_BUFFER_MINUTES,
              )} его не собьют.`}
            </Text>
            <Pressable
              onPress={saveBedtime}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: colors.inverse },
                pressed && { opacity: 0.86 },
              ]}
            >
              <Check color={colors.inverseText} size={19} strokeWidth={2.6} />
              <Text style={[text.smallSemibold, { color: colors.inverseText }]}>
                Сохранить
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmAction !== null}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        icon={ConfirmIcon}
        tone="danger"
        onCancel={() => setConfirmAction(null)}
        onConfirm={confirmReset}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.gutter,
    paddingBottom: 40,
  },
  profileCard: {
    marginTop: 22,
    borderRadius: 28,
    padding: 18,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  avatarButton: {
    width: 62,
    height: 62,
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '90%',
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
  },
  avatarScroll: {
    paddingBottom: 4,
  },
  profileText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  profileDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 17,
    marginBottom: 14,
  },
  profileStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  profileStatValue: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.4,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  sectionTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.3,
    marginTop: 26,
    marginBottom: 12,
  },
  themeCard: {
    flexDirection: 'row',
    padding: 5,
    borderRadius: 22,
    gap: 4,
  },
  themeOption: {
    flex: 1,
    height: 72,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  settingsCard: {
    borderRadius: 22,
    paddingHorizontal: 14,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 13,
    minHeight: 66,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 12,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  settingBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  settingDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 47,
  },
  aboutCard: {
    borderRadius: 22,
    padding: 16,
  },
  aboutTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 28,
    marginBottom: 6,
  },
  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  saveButton: {
    marginTop: 14,
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
});
