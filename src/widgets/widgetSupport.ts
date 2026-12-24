import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * True when home screen widgets can be registered in this runtime.
 *
 * `expo-widgets` is not bundled in Expo Go: importing it there throws
 * "Cannot find native module 'ExpoWidgets'". Expo Go reports
 * `appOwnership === 'expo'`; development and release builds report `null` or
 * `'standalone'`, so they keep syncing the widget.
 */
export function canUseHomeWidgets(): boolean {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
  if (Constants.appOwnership === 'expo') return false;
  return true;
}
