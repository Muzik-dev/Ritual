import type { ReactElement } from 'react';
import { createWidget } from 'expo-widgets';
import { SLEEP_WIDGET_DEFAULT_PROPS, type SleepWidgetProps } from './types';

/**
 * Web / fallback registration. Native bundles resolve `SleepWidget.ios.tsx`
 * or `SleepWidget.android.tsx`; on web `expo-widgets` is a no-op module.
 */
function SleepWidgetLayout(_props: SleepWidgetProps): ReactElement {
  'widget';
  return null as unknown as ReactElement;
}

const SleepWidget = createWidget<SleepWidgetProps>(
  'SleepWidget',
  SleepWidgetLayout,
  SLEEP_WIDGET_DEFAULT_PROPS,
);

export default SleepWidget;
