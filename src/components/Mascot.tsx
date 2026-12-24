import React from 'react';
import {
  Image,
  ImageStyle,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import mascotMask from '../../assets/mascot.png';
import { useHabits } from '@/store/HabitContext';

interface MascotProps {
  size?: number;
  color?: string;
  style?: StyleProp<ImageStyle>;
}

/**
 * The Ritual mascot — a hooded figure with narrow eyes from the app icon.
 * `assets/mascot.png` is a white alpha mask, so the silhouette is tinted at
 * runtime and follows the active theme.
 */
export function Mascot({ size = 28, color, style }: MascotProps) {
  const { colors } = useHabits();
  return (
    <Image
      source={mascotMask}
      accessibilityIgnoresInvertColors
      resizeMode="contain"
      style={[
        { width: size, height: size, tintColor: color ?? colors.ink },
        style,
      ]}
    />
  );
}

interface MascotTileProps {
  size?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Mini app-icon: the mascot on the inverted surface. In the light theme it is
 * a dark tile with a light mascot, in the dark theme the other way round, so
 * the mark always stays sharp and matches the «Добавить привычку» button.
 */
export function MascotTile({ size = 36, radius, style }: MascotTileProps) {
  const { colors } = useHabits();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: radius ?? Math.round(size * 0.3),
          backgroundColor: colors.inverse,
        },
        style,
      ]}
    >
      <Mascot
        size={Math.round(size * 0.74)}
        color={colors.inverseText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
