import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { HabitForm } from '@/components/HabitForm';
import { Screen } from '@/components/Screen';
import { useHabits } from '@/store/HabitContext';
import { layout } from '@/theme/theme';
import { text } from '@/theme/typography';

export default function EditHabitRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { habits, colors } = useHabits();
  const insets = useSafeAreaInsets();
  const habit = habits.find((item) => item.id === id);

  if (!habit) {
    return (
      <Screen>
        <View
          style={[
            styles.notFound,
            { paddingTop: insets.top + 16 },
          ]}
        >
          <Pressable
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/habits');
            }}
            accessibilityRole="button"
            accessibilityLabel="Назад"
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: colors.surface },
              pressed && { opacity: 0.7 },
            ]}
          >
            <ArrowLeft color={colors.ink} size={21} strokeWidth={2.4} />
          </Pressable>
          <Text style={[text.h2, { color: colors.ink, marginTop: 24 }]}>
            Привычка не найдена
          </Text>
          <Text
            style={[
              text.body,
              { color: colors.inkSecondary, marginTop: 8 },
            ]}
          >
            Возможно, она была удалена. Вернись назад и попробуй ещё раз.
          </Text>
        </View>
      </Screen>
    );
  }

  return <HabitForm mode="edit" habit={habit} />;
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    paddingHorizontal: layout.gutter,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
