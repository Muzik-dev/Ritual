import React, { PropsWithChildren } from 'react';
import {
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useHabits } from '@/store/HabitContext';
import { Mascot } from './Mascot';

interface ScreenProps {
  withDecor?: boolean;
  style?: StyleProp<ViewStyle>;
}

function DecorativeRings() {
  const { colors } = useHabits();
  return (
    <>
      <View pointerEvents="none" style={styles.decor}>
        <Svg width={620} height={620} viewBox="0 0 620 620">
          <Circle
            cx={310}
            cy={310}
            r={288}
            stroke={colors.bgDeco}
            strokeWidth={52}
            fill="none"
          />
          <Circle
            cx={310}
            cy={310}
            r={206}
            stroke={colors.bgDeco}
            strokeWidth={42}
            fill="none"
          />
          <Circle
            cx={310}
            cy={310}
            r={128}
            stroke={colors.bgDeco}
            strokeWidth={36}
            fill="none"
          />
        </Svg>
      </View>
      {/* Mascot peeking from the bottom-right corner, subtle as the rings. */}
      <View pointerEvents="none" style={styles.mascot}>
        <Mascot size={380} color={colors.bgDeco} />
      </View>
    </>
  );
}

export function Screen({
  children,
  withDecor = false,
  style,
}: PropsWithChildren<ScreenProps>) {
  const { colors } = useHabits();
  return (
    <View style={[styles.root, { backgroundColor: colors.bg }, style]}>
      {withDecor ? <DecorativeRings /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  decor: {
    position: 'absolute',
    right: -250,
    top: 360,
    width: 620,
    height: 620,
  },
  mascot: {
    position: 'absolute',
    right: -136,
    bottom: -112,
    width: 380,
    height: 380,
    opacity: 0.55,
  },
});
