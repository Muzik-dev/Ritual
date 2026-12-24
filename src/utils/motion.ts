import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
} from 'react-native';

/**
 * Transform / opacity animations run on the native thread on devices.
 * react-native-web has no native animated module and logs a warning when asked
 * for it, so web falls back to JS-driven animation.
 */
export const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export const EASE_OUT_CUBIC = Easing.out(Easing.cubic);
export const EASE_OUT_QUAD = Easing.out(Easing.quad);

/** Stable Animated.Value that never reads refs during render. */
export function useAnimatedValue(initial = 0): Animated.Value {
  const [value] = useState(() => new Animated.Value(initial));
  return value;
}

// --- System "reduce motion" preference (one shared subscription) -------------

let reducedMotion = false;
let reduceMotionInitialized = false;
const reduceMotionListeners = new Set<() => void>();

function emitReducedMotion(value: boolean) {
  if (reducedMotion === value) return;
  reducedMotion = value;
  reduceMotionListeners.forEach((listener) => listener());
}

function subscribeReducedMotion(listener: () => void): () => void {
  if (!reduceMotionInitialized) {
    reduceMotionInitialized = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(emitReducedMotion)
      .catch(() => {});
    AccessibilityInfo.addEventListener('reduceMotionChanged', emitReducedMotion);
  }
  reduceMotionListeners.add(listener);
  return () => {
    reduceMotionListeners.delete(listener);
  };
}

function getReducedMotion(): boolean {
  return reducedMotion;
}

/** True when the system asks apps to minimise motion. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getReducedMotion,
  );
}

// --- Small reusable motion primitives ----------------------------------------

/**
 * Bouncy entrance for a value that scales from `from` to 1. Call it after a
 * state flips: habit completed, tab activated, sleep cell updated…
 */
export function popIn(value: Animated.Value, from = 0.7): void {
  value.setValue(from);
  Animated.spring(value, {
    toValue: 1,
    friction: 4.5,
    tension: 220,
    useNativeDriver: USE_NATIVE_DRIVER,
  }).start();
}

/** Quick 1 → peak → 1 pulse for a number or icon that just changed. */
export function pulse(value: Animated.Value, peak = 1.1): void {
  Animated.sequence([
    Animated.timing(value, {
      toValue: peak,
      duration: 90,
      easing: EASE_OUT_QUAD,
      useNativeDriver: USE_NATIVE_DRIVER,
    }),
    Animated.spring(value, {
      toValue: 1,
      friction: 5,
      tension: 240,
      useNativeDriver: USE_NATIVE_DRIVER,
    }),
  ]).start();
}

/** Scale value that pulses whenever `trigger` changes (not on first render). */
export function usePulseOnChange(
  trigger: string | number | boolean | null,
): Animated.Value {
  const reduced = useReducedMotion();
  const scale = useAnimatedValue(1);
  const previous = useRef(trigger);

  useEffect(() => {
    const previousTrigger = previous.current;
    previous.current = trigger;
    if (reduced || previousTrigger === trigger) return;
    pulse(scale);
  }, [trigger, reduced, scale]);

  return scale;
}

/**
 * 0 → 1 progress for mount / entrance animations. Jumps straight to the end
 * when the user prefers reduced motion.
 */
export function useEntrance(
  duration: number,
  easing: (value: number) => number = EASE_OUT_CUBIC,
): Animated.Value {
  const reduced = useReducedMotion();
  const progress = useAnimatedValue(0);

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration,
      easing,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, duration, easing, reduced]);

  return progress;
}

/**
 * Smoothly animated 0..1 fraction for progress bars and rings. Always
 * JS-driven because width and SVG props cannot use the native driver.
 */
export function useAnimatedFraction(
  target: number,
  duration = 420,
): Animated.Value {
  const reduced = useReducedMotion();
  const value = useAnimatedValue(0);

  useEffect(() => {
    if (reduced) {
      value.setValue(target);
      return;
    }
    const animation = Animated.timing(value, {
      toValue: target,
      duration,
      easing: EASE_OUT_CUBIC,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [value, target, duration, reduced]);

  return value;
}
