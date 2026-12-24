import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

function canVibrate(enabled: boolean): boolean {
  return enabled && Platform.OS !== 'web';
}

export function hapticSelect(enabled: boolean): void {
  if (!canVibrate(enabled)) return;
  Haptics.selectionAsync().catch(() => {});
}

export function hapticImpact(enabled: boolean): void {
  if (!canVibrate(enabled)) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function hapticSuccess(enabled: boolean): void {
  if (!canVibrate(enabled)) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {},
  );
}

export function hapticWarning(enabled: boolean): void {
  if (!canVibrate(enabled)) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
    () => {},
  );
}
