import { Platform } from 'react-native';
import SleepWidget from './SleepWidget';
import { toAndroidWidgetProps, type SleepWidgetProps } from './types';

/**
 * Pushes fresh sleep data to the native home screen widget. Safe to call in
 * Expo Go / previews where the native widget module is unavailable.
 */
export function syncSleepWidget(props: SleepWidgetProps): void {
  try {
    SleepWidget.updateSnapshot(
      Platform.OS === 'android' ? toAndroidWidgetProps(props) : props,
    );
  } catch {
    // Widgets only work in development / release builds, never in Expo Go.
  }
}
