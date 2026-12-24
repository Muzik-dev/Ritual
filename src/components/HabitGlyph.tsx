import { createElement } from 'react';
import { Image } from 'react-native';
import { HabitIconName } from '@/store/types';
import { habitIcon } from '@/theme/habits';

interface HabitGlyphProps {
  name: HabitIconName;
  /** When set, the custom image replaces the Lucide glyph. */
  imageUri?: string | null;
  color?: string;
  size?: number;
  strokeWidth?: number;
  /** Rendered size of a custom image. Defaults to 1.5× the glyph size. */
  imageSize?: number;
}

/**
 * Renders the Lucide icon (or the habit's own image) for a habit. Keeps the
 * icon lookup out of render so React Compiler's static-components rule stays
 * happy.
 */
export function HabitGlyph({
  name,
  imageUri,
  color,
  size = 24,
  strokeWidth = 2.3,
  imageSize,
}: HabitGlyphProps) {
  if (imageUri) {
    const box = imageSize ?? Math.round(size * 1.5);
    return (
      <Image
        source={{ uri: imageUri }}
        accessibilityIgnoresInvertColors
        resizeMode="cover"
        style={{
          width: box,
          height: box,
          borderRadius: Math.round(box * 0.3),
        }}
      />
    );
  }
  return createElement(habitIcon(name), { color, size, strokeWidth });
}
