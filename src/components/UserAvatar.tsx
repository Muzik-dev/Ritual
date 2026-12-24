import React from 'react';
import {
  Image,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { UserRound } from 'lucide-react-native';
import { useHabits } from '@/store/HabitContext';
import { avatarSource } from '@/theme/avatars';

interface UserAvatarProps {
  size?: number;
  /** Overrides `settings.avatar` (used for live previews before saving). */
  avatar?: string | null;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Renders the user's avatar: a preset or uploaded photo, or a neutral person
 * icon in a soft purple circle when nothing is chosen yet.
 */
export function UserAvatar({
  size = 44,
  avatar,
  style,
  accessibilityLabel = 'Аватарка',
}: UserAvatarProps) {
  const { colors, settings } = useHabits();
  const value = avatar === undefined ? settings.avatar : avatar;
  const source = avatarSource(value);
  const radius = size / 2;

  if (source) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.root,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: colors.surfaceStrong,
          },
          style,
        ]}
      >
        <Image
          source={source}
          resizeMode="cover"
          style={{ width: size, height: size }}
        />
      </View>
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.root,
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: colors.purpleSoft,
        },
        style,
      ]}
    >
      <UserRound
        color={colors.purple}
        size={Math.round(size * 0.52)}
        strokeWidth={2.2}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
