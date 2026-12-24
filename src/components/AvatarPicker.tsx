import React, { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, ChevronRight, ImagePlus } from 'lucide-react-native';
import { useHabits } from '@/store/HabitContext';
import { AVATAR_PRESETS, isPresetAvatar } from '@/theme/avatars';
import { text } from '@/theme/typography';
import { hapticSelect, hapticSuccess } from '@/utils/haptics';
import { pickAvatarImage } from '@/utils/habitImage';
import { UserAvatar } from './UserAvatar';

interface AvatarPickerProps {
  value: string | null;
  onChange: (value: string | null) => void;
  /** Tighter layout for short modal cards on small screens. */
  compact?: boolean;
}

/**
 * Avatar picker shared by onboarding and the profile: large preview, six
 * built-in presets and a gallery upload with square cropping.
 */
export function AvatarPicker({
  value,
  onChange,
  compact = false,
}: AvatarPickerProps) {
  const { colors, settings } = useHabits();
  const [picking, setPicking] = useState(false);
  const hasCustom = Boolean(value) && !isPresetAvatar(value);

  function choosePreset(id: string) {
    if (value !== id) {
      onChange(id);
      hapticSelect(settings.haptics);
    }
  }

  async function handleUpload() {
    if (picking) return;
    setPicking(true);
    try {
      const uri = await pickAvatarImage();
      if (uri) {
        onChange(uri);
        hapticSuccess(settings.haptics);
      }
    } catch {
      // The user closed the picker or denied access; keep the current avatar.
    } finally {
      setPicking(false);
    }
  }

  function clearAvatar() {
    onChange(null);
    hapticSelect(settings.haptics);
  }

  const previewSize = compact ? 80 : 104;
  const ringSize = compact ? 92 : 120;

  return (
    <View style={styles.root}>
      <View style={[styles.previewWrap, compact && styles.previewWrapCompact]}>
        <View
          style={[
            styles.previewRing,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            },
          ]}
        >
          <UserAvatar size={previewSize} avatar={value} />
        </View>
      </View>

      <View
        style={[styles.grid, compact && styles.gridCompact]}
        accessibilityRole="radiogroup"
      >
        {AVATAR_PRESETS.map((preset) => {
          const selected = value === preset.id;
          return (
            <Pressable
              key={preset.id}
              onPress={() => choosePreset(preset.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              aria-checked={selected}
              accessibilityLabel={preset.label}
              style={({ pressed }) => [
                styles.presetTile,
                compact && styles.presetTileCompact,
                {
                  borderColor: selected ? colors.ink : 'transparent',
                  backgroundColor: colors.surface,
                },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Image
                source={preset.source}
                style={[styles.presetImage, compact && styles.presetImageCompact]}
                resizeMode="cover"
              />
              {selected ? (
                <View
                  style={[
                    styles.checkBadge,
                    {
                      backgroundColor: colors.green,
                      borderColor: colors.bg,
                    },
                  ]}
                >
                  <Check color={colors.white} size={12} strokeWidth={3} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={handleUpload}
        disabled={picking}
        accessibilityRole="button"
        accessibilityLabel={
          hasCustom
            ? 'Заменить фото из галереи'
            : 'Загрузить своё фото из галереи'
        }
        style={({ pressed }) => [
          styles.uploadButton,
          compact && styles.uploadButtonCompact,
          {
            borderColor: colors.dashed,
            backgroundColor: colors.surface,
          },
          (pressed || picking) && { opacity: 0.7 },
        ]}
      >
        <View
          style={[
            styles.uploadIcon,
            compact && styles.uploadIconCompact,
            { backgroundColor: colors.orangeSoft },
          ]}
        >
          <ImagePlus color={colors.orange} size={20} strokeWidth={2.2} />
        </View>
        <View style={styles.uploadBody}>
          <Text style={[text.title, { color: colors.ink, fontSize: 15 }]}>
            {hasCustom ? 'Заменить фото' : 'Загрузить своё фото'}
          </Text>
          <Text style={[text.caption, { color: colors.inkMuted }]}>
            {picking ? 'Открываем галерею…' : 'Из галереи · квадратная обрезка'}
          </Text>
        </View>
        <ChevronRight color={colors.inkMuted} size={18} strokeWidth={2.2} />
      </Pressable>

      {value ? (
        <Pressable
          onPress={clearAvatar}
          accessibilityRole="button"
          accessibilityLabel="Убрать аватарку"
          hitSlop={8}
          style={({ pressed }) => [
            styles.clearButton,
            compact && styles.clearButtonCompact,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Text style={[text.small, { color: colors.inkMuted }]}>
            Убрать аватарку
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
  },
  previewWrap: {
    alignItems: 'center',
    marginBottom: 18,
  },
  previewWrapCompact: {
    marginBottom: 12,
  },
  previewRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    maxWidth: 300,
  },
  gridCompact: {
    gap: 10,
    maxWidth: 250,
  },
  presetTile: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetTileCompact: {
    width: 66,
    height: 66,
    borderRadius: 33,
  },
  presetImage: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  presetImageCompact: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  checkBadge: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadButton: {
    marginTop: 18,
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  uploadButtonCompact: {
    marginTop: 12,
    borderRadius: 18,
    paddingVertical: 9,
  },
  uploadIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIconCompact: {
    width: 34,
    height: 34,
    borderRadius: 12,
  },
  uploadBody: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  clearButton: {
    marginTop: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  clearButtonCompact: {
    marginTop: 6,
    paddingVertical: 3,
  },
});
