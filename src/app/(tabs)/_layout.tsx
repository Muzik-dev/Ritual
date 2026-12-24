import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { CustomTabBar, TAB_CONFIG } from '@/components/CustomTabBar';
import { useHabits } from '@/store/HabitContext';

const TAB_HREFS: Record<string, '/' | '/sleep' | '/insights' | '/profile'> = {
  today: '/',
  sleep: '/sleep',
  insights: '/insights',
  profile: '/profile',
};

export default function TabsLayout() {
  const { colors, settings } = useHabits();

  if (!settings.onboardingDone) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs>
      <View style={[styles.root, { backgroundColor: colors.bg }]}>
        <TabSlot style={styles.slot} />
        <CustomTabBar />
      </View>
      <TabList style={styles.hiddenList}>
        {TAB_CONFIG.map((tab) => (
          <TabTrigger
            key={tab.name}
            name={tab.name}
            href={TAB_HREFS[tab.name]}
          />
        ))}
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  slot: {
    flex: 1,
    minHeight: 0,
  },
  hiddenList: {
    display: 'none',
  },
});
