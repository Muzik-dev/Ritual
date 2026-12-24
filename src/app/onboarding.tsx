import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ListChecks,
  MoonStar,
  Sun,
  Timer,
  TrendingUp,
} from 'lucide-react-native';
import { AvatarPicker } from '@/components/AvatarPicker';
import { BedtimePicker } from '@/components/BedtimePicker';
import { MascotTile } from '@/components/Mascot';
import { Screen } from '@/components/Screen';
import { UserAvatar } from '@/components/UserAvatar';
import { useHabits } from '@/store/HabitContext';
import {
  SLEEP_ACTIVE_BUFFER_MINUTES,
  SLEEP_AWAY_THRESHOLD_MINUTES,
  formatMinutesLabel,
  normalizeBedtime,
} from '@/store/sleepTracking';
import { fonts, layout } from '@/theme/theme';
import { text } from '@/theme/typography';
import { hapticSelect, hapticSuccess } from '@/utils/haptics';
import {
  EASE_OUT_CUBIC,
  USE_NATIVE_DRIVER,
  useAnimatedFraction,
  useAnimatedValue,
  useReducedMotion,
} from '@/utils/motion';

const TOTAL_STEPS = 4;

export default function OnboardingScreen() {
  const { settings, colors, completeOnboarding } = useHabits();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [step, setStep] = useState(0);
  const [avatar, setAvatar] = useState<string | null>(settings.avatar);
  const [bedtime, setBedtime] = useState(settings.bedtime);

  const progress = useAnimatedFraction((step + 1) / TOTAL_STEPS, 380);
  const contentProgress = useAnimatedValue(1);

  useEffect(() => {
    if (reduced) {
      contentProgress.setValue(1);
      return;
    }
    contentProgress.setValue(0);
    const animation = Animated.timing(contentProgress, {
      toValue: 1,
      duration: 260,
      easing: EASE_OUT_CUBIC,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [step, reduced, contentProgress]);

  if (settings.onboardingDone) {
    return <Redirect href="/" />;
  }

  const isLast = step === TOTAL_STEPS - 1;
  const displayBedtime = normalizeBedtime(bedtime);

  function goTo(next: number) {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    setStep(next);
  }

  function goNext() {
    if (isLast) {
      completeOnboarding({ avatar, bedtime: displayBedtime });
      hapticSuccess(settings.haptics);
      router.replace('/');
      return;
    }
    hapticSelect(settings.haptics);
    goTo(Math.min(TOTAL_STEPS - 1, step + 1));
  }

  function goPrev() {
    if (step === 0) return;
    hapticSelect(settings.haptics);
    goTo(Math.max(0, step - 1));
  }

  return (
    <Screen withDecor>
      <View style={[styles.top, { paddingTop: insets.top + 14 }]}>
        <View style={styles.progressMeta}>
          <Text style={[text.overline, { color: colors.inkMuted }]}>
            Знакомство
          </Text>
          <Text style={[text.caption, { color: colors.inkSecondary }]}>
            {step + 1} из {TOTAL_STEPS}
          </Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 1, max: TOTAL_STEPS, now: step + 1 }}
          style={[styles.progressTrack, { backgroundColor: colors.track }]}
        >
          <Animated.View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.ink,
                width: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View
          style={[
            styles.slide,
            {
              opacity: contentProgress,
              transform: [
                {
                  translateY: contentProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {step === 0 ? <WelcomeSlide /> : null}
          {step === 1 ? (
            <AvatarSlide
              avatar={avatar}
              onChange={(value) => {
                setAvatar(value);
              }}
            />
          ) : null}
          {step === 2 ? (
            <BedtimeSlide bedtime={bedtime} onChange={setBedtime} />
          ) : null}
          {step === 3 ? (
            <FinishSlide avatar={avatar} bedtime={displayBedtime} />
          ) : null}
        </Animated.View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.bg,
            paddingBottom: Math.max(insets.bottom, 14) + 6,
          },
        ]}
      >
        <Pressable
          onPress={goPrev}
          disabled={step === 0}
          accessibilityRole="button"
          accessibilityLabel="Назад"
          accessibilityState={{ disabled: step === 0 }}
          style={({ pressed }) => [
            styles.backButton,
            { backgroundColor: colors.surface },
            step === 0 && styles.disabled,
            pressed && { opacity: 0.72 },
          ]}
        >
          <ArrowLeft color={colors.ink} size={19} strokeWidth={2.4} />
          <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
            Назад
          </Text>
        </Pressable>
        <Pressable
          onPress={goNext}
          accessibilityRole="button"
          accessibilityLabel={isLast ? 'Я готов' : 'Далее'}
          style={({ pressed }) => [
            styles.nextButton,
            { backgroundColor: colors.inverse },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={[styles.nextText, { color: colors.inverseText }]}>
            {isLast ? 'Я готов' : 'Далее'}
          </Text>
          {isLast ? (
            <Check color={colors.inverseText} size={20} strokeWidth={2.8} />
          ) : (
            <ArrowRight color={colors.inverseText} size={20} strokeWidth={2.6} />
          )}
        </Pressable>
      </View>
    </Screen>
  );
}

function WelcomeSlide() {
  const { colors } = useHabits();
  const features = [
    {
      key: 'habits',
      title: 'Привычки и серии',
      caption: 'Отмечай маленькие шаги каждый день и следи за прогрессом.',
      Icon: ListChecks,
      iconColor: colors.orange,
      iconBg: colors.orangeSoft,
    },
    {
      key: 'sleep',
      title: 'Сон без лишних движений',
      caption: 'Карта сна за год и автотрекинг после времени отхода ко сну.',
      Icon: MoonStar,
      iconColor: colors.purple,
      iconBg: colors.purpleSoft,
    },
    {
      key: 'insights',
      title: 'Обзор и статистика',
      caption: 'Серии, активность за 30 дней и лучшие показатели на одном экране.',
      Icon: TrendingUp,
      iconColor: colors.green,
      iconBg: colors.greenSoft,
    },
  ];

  return (
    <View>
      <View style={styles.greetingRow}>
        <MascotTile size={76} radius={24} />
        <View style={styles.greetingText}>
          <Text style={[text.overline, { color: colors.inkMuted }]}>Ritual</Text>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.ink }]}
          >
            Привет!
          </Text>
        </View>
      </View>

      <Text style={[styles.lead, { color: colors.inkSecondary }]}>
        Твой спокойный трекер привычек и сна. Помогает превращать маленькие
        действия в устойчивый ритм — без давления и лишнего шума.
      </Text>

      <View style={styles.features}>
        {features.map(({ key, title, caption, Icon, iconColor, iconBg }) => (
          <View
            key={key}
            style={[styles.featureCard, { backgroundColor: colors.surface }]}
          >
            <View style={[styles.featureIcon, { backgroundColor: iconBg }]}>
              <Icon color={iconColor} size={22} strokeWidth={2.2} />
            </View>
            <View style={styles.featureBody}>
              <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
                {title}
              </Text>
              <Text style={[text.small, { color: colors.inkMuted }]}>
                {caption}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <Text style={[text.caption, styles.greetingNote, { color: colors.inkMuted }]}>
        Настройка займёт меньше минуты
      </Text>
    </View>
  );
}

function AvatarSlide({
  avatar,
  onChange,
}: {
  avatar: string | null;
  onChange: (value: string | null) => void;
}) {
  const { colors } = useHabits();
  return (
    <View>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.ink }]}
      >
        Выбери аватарку
      </Text>
      <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
        Она появится в профиле и на вкладке «Для тебя». Это просто для красоты —
        можно поменять позже.
      </Text>
      <View style={styles.pickerWrap}>
        <AvatarPicker value={avatar} onChange={onChange} />
      </View>
    </View>
  );
}

function BedtimeSlide({
  bedtime,
  onChange,
}: {
  bedtime: string;
  onChange: (value: string) => void;
}) {
  const { colors } = useHabits();
  const display = normalizeBedtime(bedtime);
  const away = formatMinutesLabel(SLEEP_AWAY_THRESHOLD_MINUTES);
  const buffer = formatMinutesLabel(SLEEP_ACTIVE_BUFFER_MINUTES);

  return (
    <View>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.ink }]}
      >
        Во сколько ложишься?
      </Text>
      <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
        Это точка отсчёта для автотрекинга. Приложение поймёт, что ты уснул,
        только после выбранного времени.
      </Text>

      <View style={styles.bedtimeWrap}>
        <BedtimePicker value={bedtime} onChange={onChange} />
      </View>

      <View
        style={[styles.hintCard, { backgroundColor: colors.surface }]}
      >
        <View style={styles.hintRow}>
          <View
            style={[styles.hintIcon, { backgroundColor: colors.purpleSoft }]}
          >
            <MoonStar color={colors.purple} size={18} strokeWidth={2.2} />
          </View>
          <Text style={[text.small, styles.hintText, { color: colors.inkSecondary }]}>
            <Text style={[styles.hintStrong, { color: colors.ink }]}>
              {away} без телефона
            </Text>{' '}
            после {display} — и Ritual запустит таймер сна.
          </Text>
        </View>
        <View style={styles.hintRow}>
          <View
            style={[styles.hintIcon, { backgroundColor: colors.orangeSoft }]}
          >
            <Timer color={colors.orange} size={18} strokeWidth={2.2} />
          </View>
          <Text style={[text.small, styles.hintText, { color: colors.inkSecondary }]}>
            Взгляд на экран{' '}
            <Text style={[styles.hintStrong, { color: colors.ink }]}>
              до {buffer}
            </Text>{' '}
            не собьёт отсчёт.
          </Text>
        </View>
        <View style={styles.hintRow}>
          <View
            style={[styles.hintIcon, { backgroundColor: colors.greenSoft }]}
          >
            <Sun color={colors.green} size={18} strokeWidth={2.2} />
          </View>
          <Text style={[text.small, styles.hintText, { color: colors.inkSecondary }]}>
            Дневной покой за сон не считается.
          </Text>
        </View>
      </View>
    </View>
  );
}

function FinishSlide({
  avatar,
  bedtime,
}: {
  avatar: string | null;
  bedtime: string;
}) {
  const { colors } = useHabits();
  return (
    <View style={styles.finish}>
      <MascotTile size={112} radius={34} />
      <Text
        accessibilityRole="header"
        style={[styles.title, styles.finishTitle, { color: colors.ink }]}
      >
        Твой ритм готов
      </Text>
      <Text style={[styles.finishText, { color: colors.inkSecondary }]}>
        Маленькие шаги каждый день складываются в большой ритм. Начни с одной
        привычки уже сегодня.
      </Text>

      <View
        style={[styles.summaryCard, { backgroundColor: colors.surface }]}
      >
        <UserAvatar size={42} avatar={avatar} />
        <View style={styles.summaryBody}>
          <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
            Твоя настройка
          </Text>
          <Text style={[text.caption, { color: colors.inkMuted }]}>
            {avatar ? 'Аватарка выбрана' : 'Аватарка по умолчанию'} · сон с{' '}
            {bedtime}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    paddingHorizontal: layout.gutter,
    paddingBottom: 12,
  },
  progressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: layout.gutter,
    paddingTop: 10,
    paddingBottom: 24,
  },
  slide: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 29,
    lineHeight: 35,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  lead: {
    fontFamily: fonts.medium,
    fontSize: 15.5,
    lineHeight: 23,
    marginTop: 18,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  greetingText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  features: {
    marginTop: 20,
    gap: 10,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    padding: 13,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  greetingNote: {
    textAlign: 'center',
    marginTop: 16,
  },
  pickerWrap: {
    marginTop: 20,
    alignItems: 'center',
  },
  bedtimeWrap: {
    marginTop: 20,
  },
  hintCard: {
    marginTop: 14,
    borderRadius: 22,
    padding: 14,
    gap: 11,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hintIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: {
    flex: 1,
    minWidth: 0,
    lineHeight: 19,
  },
  hintStrong: {
    fontFamily: fonts.bold,
  },
  finish: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  finishTitle: {
    marginTop: 22,
    textAlign: 'center',
  },
  finishText: {
    fontFamily: fonts.medium,
    fontSize: 15.5,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 320,
  },
  summaryCard: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignSelf: 'stretch',
    maxWidth: 360,
    width: '100%',
  },
  summaryBody: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: layout.gutter,
    paddingTop: 10,
  },
  backButton: {
    width: 116,
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  nextButton: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextText: {
    fontFamily: fonts.extrabold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  disabled: {
    opacity: 0.35,
  },
});
