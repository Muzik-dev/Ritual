import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useHabits } from '@/store/HabitContext';
import { fonts } from '@/theme/theme';
import { MascotTile } from './Mascot';

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  const { colors } = useHabits();
  const mark = compact ? 26 : 34;
  const wordSize = compact ? 21 : 28;

  return (
    <View style={styles.row} accessibilityRole="header">
      <MascotTile size={mark} radius={compact ? 8 : 10} />
      <Text
        style={[
          styles.wordmark,
          {
            color: colors.ink,
            fontSize: wordSize,
            lineHeight: wordSize + 6,
            letterSpacing: compact ? -0.7 : -1,
          },
        ]}
      >
        Ritual.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    fontFamily: fonts.extrabold,
    marginLeft: 8,
  },
});
