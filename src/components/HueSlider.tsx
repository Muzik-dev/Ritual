import React, { useMemo, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { hslToHex } from '@/theme/theme';

const TRACK_HEIGHT = 28;
const THUMB_SIZE = 26;

const RAINBOW = [
  '#FF3B30',
  '#FF9500',
  '#FFCC00',
  '#34C759',
  '#00C7BE',
  '#32ADE6',
  '#007AFF',
  '#5856D6',
  '#AF52DE',
  '#FF2D55',
  '#FF3B30',
] as const;

export const SHADE_MIN = 18;
export const SHADE_MAX = 82;
export const SHADE_DEFAULT = 50;

export const HUE_SATURATION = 68;

/** Builds a custom accent hex from hue + chosen lightness. */
export function customAccentHex(hue: number, lightness: number): string {
  return hslToHex(hue, HUE_SATURATION, lightness);
}

interface HueSliderProps {
  /** Hue in degrees: 0…360. */
  hue: number;
  /** Fires continuously while dragging. */
  onChange: (hue: number) => void;
  /** Fires once when the gesture ends. */
  onSlidingComplete?: (hue: number) => void;
  accessibilityLabel?: string;
}

/**
 * Horizontal rainbow hue slider built on PanResponder, so it works on iOS,
 * Android and web without extra gesture libraries.
 */
export function HueSlider({
  hue,
  onChange,
  onSlidingComplete,
  accessibilityLabel = 'Оттенок',
}: HueSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);

  const panResponder = useMemo(() => {
    const usable = Math.max(1, trackWidth - THUMB_SIZE);

    const hueFromLocationX = (locationX: number): number => {
      const position = Math.min(
        usable,
        Math.max(0, locationX - THUMB_SIZE / 2),
      );
      return Math.round((position / usable) * 360) % 360;
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        onChange(hueFromLocationX(event.nativeEvent.locationX));
      },
      onPanResponderMove: (event) => {
        onChange(hueFromLocationX(event.nativeEvent.locationX));
      },
      onPanResponderRelease: (event) => {
        const next = hueFromLocationX(event.nativeEvent.locationX);
        onChange(next);
        onSlidingComplete?.(next);
      },
      onPanResponderTerminate: (event) => {
        const next = hueFromLocationX(event.nativeEvent.locationX);
        onChange(next);
        onSlidingComplete?.(next);
      },
    });
  }, [trackWidth, onChange, onSlidingComplete]);

  function handleLayout(event: LayoutChangeEvent) {
    setTrackWidth(event.nativeEvent.layout.width);
  }

  function stepHue(delta: number) {
    const next = (Math.round(hue) + delta + 360) % 360;
    onChange(next);
    onSlidingComplete?.(next);
  }

  const usable = Math.max(0, trackWidth - THUMB_SIZE);
  const thumbLeft = (hue / 360) * usable;

  return (
    <View
      onLayout={handleLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{
        min: 0,
        max: 360,
        now: Math.round(hue),
        text: `${Math.round(hue)}°`,
      }}
      accessibilityActions={[
        { name: 'increment', label: 'Следующий оттенок' },
        { name: 'decrement', label: 'Предыдущий оттенок' },
      ]}
      onAccessibilityAction={(event) => {
        stepHue(event.nativeEvent.actionName === 'increment' ? 10 : -10);
      }}
      style={styles.track}
      {...panResponder.panHandlers}
    >
      <LinearGradient
        colors={[...RAINBOW]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.gradient}
      />
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            left: thumbLeft,
            backgroundColor: customAccentHex(hue, SHADE_DEFAULT),
          },
        ]}
      />
    </View>
  );
}

interface ShadeSliderProps {
  /** Current hue so the gradient previews the chosen shade. */
  hue: number;
  /** Lightness percent inside [SHADE_MIN, SHADE_MAX]. */
  lightness: number;
  onChange: (lightness: number) => void;
  onSlidingComplete?: (lightness: number) => void;
  accessibilityLabel?: string;
}

/**
 * Dark-to-light shade slider: lets the user pick deep, muted tones as well as
 * bright ones for the custom accent color.
 */
export function ShadeSlider({
  hue,
  lightness,
  onChange,
  onSlidingComplete,
  accessibilityLabel = 'Насыщенность цвета',
}: ShadeSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);

  const panResponder = useMemo(() => {
    const usable = Math.max(1, trackWidth - THUMB_SIZE);

    const clampShade = (value: number) =>
      Math.round(
        SHADE_MIN + Math.min(1, Math.max(0, value)) * (SHADE_MAX - SHADE_MIN),
      );

    const shadeFromLocationX = (locationX: number): number => {
      const position = locationX - THUMB_SIZE / 2;
      return clampShade(position / usable);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        onChange(shadeFromLocationX(event.nativeEvent.locationX));
      },
      onPanResponderMove: (event) => {
        onChange(shadeFromLocationX(event.nativeEvent.locationX));
      },
      onPanResponderRelease: (event) => {
        const next = shadeFromLocationX(event.nativeEvent.locationX);
        onChange(next);
        onSlidingComplete?.(next);
      },
      onPanResponderTerminate: (event) => {
        const next = shadeFromLocationX(event.nativeEvent.locationX);
        onChange(next);
        onSlidingComplete?.(next);
      },
    });
  }, [trackWidth, onChange, onSlidingComplete]);

  function handleLayout(event: LayoutChangeEvent) {
    setTrackWidth(event.nativeEvent.layout.width);
  }

  function stepShade(delta: number) {
    const next = Math.min(
      SHADE_MAX,
      Math.max(SHADE_MIN, Math.round(lightness) + delta),
    );
    onChange(next);
    onSlidingComplete?.(next);
  }

  const usable = Math.max(0, trackWidth - THUMB_SIZE);
  const ratio = Math.min(
    1,
    Math.max(0, (lightness - SHADE_MIN) / (SHADE_MAX - SHADE_MIN)),
  );
  const thumbLeft = ratio * usable;
  const gradientColors: [string, string, string, string] = [
    customAccentHex(hue, SHADE_MIN),
    customAccentHex(hue, 44),
    customAccentHex(hue, 68),
    customAccentHex(hue, SHADE_MAX),
  ];

  return (
    <View
      onLayout={handleLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{
        min: SHADE_MIN,
        max: SHADE_MAX,
        now: Math.round(lightness),
      }}
      accessibilityActions={[
        { name: 'increment', label: 'Светлее' },
        { name: 'decrement', label: 'Темнее' },
      ]}
      onAccessibilityAction={(event) => {
        stepShade(event.nativeEvent.actionName === 'increment' ? 6 : -6);
      }}
      style={styles.track}
      {...panResponder.panHandlers}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.gradient}
      />
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            left: thumbLeft,
            backgroundColor: customAccentHex(hue, lightness),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: TRACK_HEIGHT,
    justifyContent: 'center',
  },
  gradient: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
  },
  thumb: {
    position: 'absolute',
    top: (TRACK_HEIGHT - THUMB_SIZE) / 2,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
