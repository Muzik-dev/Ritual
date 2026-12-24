import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Check, Plus } from 'lucide-react-native';
import { Colors } from '@/theme/theme';
import { popIn, pulse, useAnimatedValue, useReducedMotion } from '@/utils/motion';
import { ProgressRing } from './ProgressRing';

interface CheckButtonProps {
  done: boolean;
  progress: number;
  variant: 'binary' | 'counter';
  accentColor: string;
  colors: Colors;
  disabled?: boolean;
  size?: number;
  onPress: () => void;
  accessibilityLabel: string;
}

export function CheckButton({
  done,
  progress,
  variant,
  accentColor,
  colors,
  disabled = false,
  size = 42,
  onPress,
  accessibilityLabel,
}: CheckButtonProps) {
  const reduced = useReducedMotion();
  const scale = useAnimatedValue(1);
  const previousDone = useRef(done);
  const previousProgress = useRef(progress);

  useEffect(() => {
    const wasDone = previousDone.current;
    const lastProgress = previousProgress.current;
    previousDone.current = done;
    previousProgress.current = progress;

    if (reduced) {
      scale.setValue(1);
      return;
    }
    if (done && !wasDone) {
      // Completing a habit: bouncy pop of the green check.
      popIn(scale);
    } else if (!done && variant === 'counter' && lastProgress !== progress) {
      // Counter progress without reaching the goal: tiny bump.
      pulse(scale, 1.08);
    }
  }, [done, progress, variant, reduced, scale]);

  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={done}
      accessibilityState={{ checked: done, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pressable,
        { width: size, height: size },
        pressed && { transform: [{ scale: 0.9 }] },
        disabled && { opacity: 0.35 },
      ]}
    >
      <Animated.View
        style={[
          styles.pop,
          {
            width: size,
            height: size,
            transform: [{ scale }],
          },
        ]}
      >
        {done ? (
          <Animated.View
            style={[
              styles.doneCircle,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: colors.green,
              },
            ]}
          >
            <Check color={colors.white} size={size * 0.5} strokeWidth={3} />
          </Animated.View>
        ) : (
          <ProgressRing
            size={size}
            strokeWidth={2.8}
            progress={variant === 'counter' ? progress : 0}
            color={accentColor}
            trackColor={colors.borderStrong}
          >
            {variant === 'counter' ? (
              <Plus
                color={colors.inkSecondary}
                size={size * 0.44}
                strokeWidth={2.6}
              />
            ) : (
              <Check
                color={colors.inkMuted}
                size={size * 0.44}
                strokeWidth={2.6}
              />
            )}
          </ProgressRing>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pop: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
