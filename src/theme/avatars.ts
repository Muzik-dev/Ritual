import type { ImageSourcePropType } from 'react-native';
import preset1 from '../../assets/avatars/preset-1.jpg';
import preset2 from '../../assets/avatars/preset-2.jpg';
import preset3 from '../../assets/avatars/preset-3.jpg';
import preset4 from '../../assets/avatars/preset-4.jpg';
import preset5 from '../../assets/avatars/preset-5.jpg';
import preset6 from '../../assets/avatars/preset-6.jpg';

export interface AvatarPreset {
  id: string;
  label: string;
  source: ImageSourcePropType;
}

/** Six built-in avatars offered during onboarding and in the profile. */
export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'preset:1', label: 'Аватар 1', source: preset1 },
  { id: 'preset:2', label: 'Аватар 2', source: preset2 },
  { id: 'preset:3', label: 'Аватар 3', source: preset3 },
  { id: 'preset:4', label: 'Аватар 4', source: preset4 },
  { id: 'preset:5', label: 'Аватар 5', source: preset5 },
  { id: 'preset:6', label: 'Аватар 6', source: preset6 },
];

/**
 * Resolves a stored avatar value: a preset id, a local file URI / data URI
 * uploaded by the user, or null (the profile falls back to the name initial).
 */
export function avatarSource(
  avatar: string | null | undefined,
): ImageSourcePropType | null {
  if (!avatar) return null;
  if (avatar.startsWith('preset:')) {
    return AVATAR_PRESETS.find((preset) => preset.id === avatar)?.source ?? null;
  }
  return { uri: avatar };
}

export function isPresetAvatar(avatar: string | null | undefined): boolean {
  if (!avatar) return false;
  return AVATAR_PRESETS.some((preset) => preset.id === avatar);
}
