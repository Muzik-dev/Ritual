import React, { useEffect } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CircleHelp, LucideIcon } from 'lucide-react-native';
import { useHabits } from '@/store/HabitContext';
import { fonts, layout } from '@/theme/theme';
import { text } from '@/theme/typography';
import {
  EASE_OUT_CUBIC,
  USE_NATIVE_DRIVER,
  useAnimatedValue,
  useReducedMotion,
} from '@/utils/motion';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
  icon?: LucideIcon;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Отмена',
  tone = 'danger',
  icon,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { colors } = useHabits();
  const Icon = icon ?? CircleHelp;
  const isDanger = tone === 'danger';
  const iconBg = isDanger ? colors.dangerSoft : colors.surfaceStrong;
  const iconColor = isDanger ? colors.danger : colors.ink;

  const reduced = useReducedMotion();
  const entrance = useAnimatedValue(0);

  useEffect(() => {
    if (!visible) {
      entrance.setValue(0);
      return;
    }
    if (reduced) {
      entrance.setValue(1);
      return;
    }
    const animation = Animated.timing(entrance, {
      toValue: 1,
      duration: 240,
      easing: EASE_OUT_CUBIC,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [visible, reduced, entrance]);

  const cardScale = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Закрыть диалог"
        />
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              opacity: entrance,
              transform: [{ scale: cardScale }],
            },
          ]}
          accessibilityViewIsModal
        >
          <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
            <Icon color={iconColor} size={24} strokeWidth={2.2} />
          </View>
          <Text style={[text.h3, styles.title, { color: colors.ink }]}>
            {title}
          </Text>
          <Text
            style={[text.body, styles.message, { color: colors.inkSecondary }]}
          >
            {message}
          </Text>

          <View style={styles.actions}>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: colors.surfaceStrong },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[text.smallSemibold, { color: colors.ink }]}>
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: isDanger ? colors.danger : colors.inverse,
                },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text
                style={[
                  text.smallSemibold,
                  {
                    color: isDanger ? colors.white : colors.inverseText,
                  },
                ]}
              >
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: Math.min(380, layout.maxWidth - 48),
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    textAlign: 'center',
    fontFamily: fonts.extrabold,
    fontSize: 19,
    lineHeight: 25,
  },
  message: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 14.5,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    width: '100%',
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
