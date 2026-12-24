import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { usePathname } from 'expo-router';
import { TabTrigger } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChartColumn,
  House,
  LucideIcon,
  Moon,
  UserRound,
} from 'lucide-react-native';
import { useHabits } from '@/store/HabitContext';
import { hapticSelect } from '@/utils/haptics';
import { popIn, useAnimatedValue, useReducedMotion } from '@/utils/motion';
import { Colors, fonts } from '@/theme/theme';

interface TabConfig {
  name: string;
  label: string;
  Icon: LucideIcon;
  matches: (pathname: string) => boolean;
  solidWhenActive?: boolean;
}

export const TAB_CONFIG: TabConfig[] = [
  {
    name: 'today',
    label: 'Сегодня',
    Icon: House,
    matches: (pathname) => pathname === '/' || pathname === '/index',
    solidWhenActive: true,
  },
  {
    name: 'sleep',
    label: 'Сон',
    Icon: Moon,
    matches: (pathname) => pathname.startsWith('/sleep'),
    solidWhenActive: true,
  },
  {
    name: 'insights',
    label: 'Обзор',
    Icon: ChartColumn,
    matches: (pathname) => pathname.startsWith('/insights'),
  },
  {
    name: 'profile',
    label: 'Профиль',
    Icon: UserRound,
    matches: (pathname) => pathname.startsWith('/profile'),
  },
];

interface TabItemProps {
  tab: TabConfig;
  active: boolean;
  colors: Colors;
  haptics: boolean;
}

function TabItem({ tab, active, colors, haptics }: TabItemProps) {
  const reduced = useReducedMotion();
  const bounce = useAnimatedValue(1);
  const previousActive = useRef(active);
  const Icon = tab.Icon;
  const color = active ? colors.ink : colors.inkMuted;

  useEffect(() => {
    const wasActive = previousActive.current;
    previousActive.current = active;
    if (reduced || wasActive === active) return;
    if (active) popIn(bounce, 0.82);
  }, [active, reduced, bounce]);

  return (
    <TabTrigger
      name={tab.name}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: active }}
      onPress={() => hapticSelect(haptics)}
      style={({ pressed }) => [styles.tab, pressed && { opacity: 0.62 }]}
    >
      <Animated.View style={{ transform: [{ scale: bounce }] }}>
        <Icon
          size={24}
          color={color}
          strokeWidth={active ? 2.5 : 2}
          fill={active && tab.solidWhenActive ? colors.ink : 'none'}
        />
      </Animated.View>
      <Text
        style={[
          styles.label,
          {
            color,
            fontFamily: active ? fonts.bold : fonts.semibold,
          },
        ]}
      >
        {tab.label}
      </Text>
    </TabTrigger>
  );
}

export function CustomTabBar() {
  const { colors, settings } = useHabits();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 10) + 2,
        },
      ]}
    >
      {TAB_CONFIG.map((tab) => (
        <TabItem
          key={tab.name}
          tab={tab}
          active={tab.matches(pathname)}
          colors={colors}
          haptics={settings.haptics}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 9,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 3,
    minHeight: 50,
  },
  label: {
    fontSize: 11.5,
    lineHeight: 15,
    letterSpacing: -0.05,
  },
});
