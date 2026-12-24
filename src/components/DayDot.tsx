import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Check } from 'lucide-react-native';
import { Colors } from '@/theme/theme';
import {
  EASE_OUT_CUBIC,
  popIn,
  useAnimatedValue,
  useReducedMotion,
} from '@/utils/motion';
import { AnimatedSvgCircle } from './AnimatedSvgCircle';

interface DayDotProps {
  completed: number;
  total: number;
  colors: Colors;
  size?: number;
  muted?: boolean;
}

/**
 * The small status mark under a date:
 *  - dashed ring  → nothing logged yet / no habits scheduled
 *  - progress arc → partially completed day with a dot in the middle
 *  - green check  → every scheduled habit completed
 */
export function DayDot({
  completed,
  total,
  colors,
  size = 30,
  muted = false,
}: DayDotProps) {
  const center = size / 2;
  const stroke = Math.max(2, size * 0.075);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const allDone = total > 0 && completed >= total;
  const fraction = total > 0 ? Math.min(1, completed / total) : 0;

  const reduced = useReducedMotion();

  // Progress arc: animates when the day's completion changes.
  const arc = useAnimatedValue(fraction);
  const previousFraction = useRef(fraction);
  useEffect(() => {
    const previous = previousFraction.current;
    previousFraction.current = fraction;
    if (reduced) {
      arc.setValue(fraction);
      return;
    }
    if (previous === fraction) return;
    const animation = Animated.timing(arc, {
      toValue: fraction,
      duration: 420,
      easing: EASE_OUT_CUBIC,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [arc, fraction, reduced]);

  // Check mark: pops in when the last habit of the day is completed.
  const doneScale = useAnimatedValue(1);
  const wasDone = useRef(allDone);
  useEffect(() => {
    const previous = wasDone.current;
    wasDone.current = allDone;
    if (reduced) {
      doneScale.setValue(1);
      return;
    }
    if (allDone && !previous) popIn(doneScale, 0.55);
    else if (!allDone && previous) doneScale.setValue(1);
  }, [allDone, reduced, doneScale]);

  const dashOffset = arc.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
    extrapolate: 'clamp',
  });

  if (allDone) {
    return (
      <Animated.View
        style={[
          styles.done,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.green,
            transform: [{ scale: doneScale }],
          },
        ]}
      >
        <Check color={colors.white} size={size * 0.56} strokeWidth={3.2} />
      </Animated.View>
    );
  }

  const hasProgress = fraction > 0 && !muted;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {hasProgress ? (
          <>
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={colors.track}
              strokeWidth={stroke}
              fill="none"
            />
            <AnimatedSvgCircle
              cx={center}
              cy={center}
              r={radius}
              stroke={colors.green}
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${center} ${center})`}
            />
          </>
        ) : (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={colors.dashed}
            strokeWidth={stroke}
            strokeDasharray={`${stroke * 1.3} ${stroke * 2.1}`}
            strokeLinecap="round"
            fill="none"
            opacity={muted ? 0.55 : 1}
          />
        )}
      </Svg>
      {hasProgress ? (
        <View
          style={[
            styles.dot,
            {
              width: size * 0.2,
              height: size * 0.2,
              borderRadius: size,
              backgroundColor: colors.green,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  done: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    left: '40%',
    top: '40%',
  },
});
