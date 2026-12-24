import React, { useEffect } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { Flame } from 'lucide-react-native';
import { useHabits } from '@/store/HabitContext';
import {
  USE_NATIVE_DRIVER,
  useAnimatedValue,
  usePulseOnChange,
  useReducedMotion,
} from '@/utils/motion';

interface HabitFlameProps {
  /** True when the habit is done (held) — the flame lights up white. */
  lit: boolean;
  size?: number;
}

/**
 * Tiny ember under a habit card: grey outline while the habit is not done,
 * white flame on a warm badge with a pop + soft flicker when it is done.
 */
export function HabitFlame({ lit, size = 22 }: HabitFlameProps) {
  const { colors } = useHabits();
  const reduced = useReducedMotion();
  const pop = usePulseOnChange(lit);
  const flicker = useAnimatedValue(0);

  useEffect(() => {
    if (!lit || reduced) {
      flicker.stopAnimation();
      flicker.setValue(0);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(flicker, {
          toValue: 1,
          duration: 760,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(flicker, {
          toValue: 0,
          duration: 760,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [lit, reduced, flicker]);

  const flickerScale = flicker.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });
  const combinedScale = Animated.multiply(pop, flickerScale);

  return (
    <Animated.View
      accessible={false}
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: lit ? colors.orange : colors.surfaceStrong,
          transform: [{ scale: combinedScale }],
        },
      ]}
    >
      <Flame
        color={lit ? colors.white : colors.inkMuted}
        fill={lit ? colors.white : 'none'}
        size={Math.round(size * 0.62)}
        strokeWidth={2.2}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
