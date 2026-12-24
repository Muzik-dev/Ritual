import React, { PropsWithChildren, useEffect } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  EASE_OUT_CUBIC,
  useAnimatedValue,
  useReducedMotion,
} from '@/utils/motion';
import { AnimatedSvgCircle } from './AnimatedSvgCircle';

interface ProgressRingProps {
  size: number;
  strokeWidth: number;
  /** 0..1 */
  progress: number;
  color: string;
  trackColor?: string;
  cap?: 'round' | 'butt';
  children?: React.ReactNode;
}

export function ProgressRing({
  size,
  strokeWidth,
  progress,
  color,
  trackColor = 'transparent',
  cap = 'round',
  children,
}: PropsWithChildren<ProgressRingProps>) {
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  const reduced = useReducedMotion();
  const animated = useAnimatedValue(0);

  useEffect(() => {
    if (reduced) {
      animated.setValue(clamped);
      return;
    }
    const animation = Animated.timing(animated, {
      toValue: clamped,
      duration: 560,
      easing: EASE_OUT_CUBIC,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [animated, clamped, reduced]);

  const dashOffset = animated.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {trackColor !== 'transparent' ? (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
        ) : null}
        {clamped > 0 ? (
          <AnimatedSvgCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap={cap}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${center} ${center})`}
          />
        ) : null}
      </Svg>
      {children ? (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
