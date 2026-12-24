import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

const WEB_IMAGE_SIZE = 256;

/**
 * Lets the user pick a square habit image and returns a URI that survives
 * reloads: a copied file in the app documents directory on native, or a small
 * JPEG data URI (for AsyncStorage persistence) on web.
 */
export async function pickHabitImage(): Promise<string | null> {
  return pickSquareImage('habit-image');
}

/** Same flow for the profile / onboarding avatar. */
export async function pickAvatarImage(): Promise<string | null> {
  return pickSquareImage('avatar');
}

async function pickSquareImage(prefix: string): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.6,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  if (Platform.OS === 'web') {
    return pickWebImage(asset);
  }

  const { File, Paths } = await import('expo-file-system');
  const source = new File(asset.uri);
  const extension = source.extension || '.jpg';
  const destination = new File(
    Paths.document,
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extension}`,
  );
  await source.copy(destination);
  return destination.uri;
}

async function pickWebImage(
  asset: ImagePicker.ImagePickerAsset,
): Promise<string> {
  if (typeof document === 'undefined') return asset.uri;

  const objectUrl = URL.createObjectURL(
    asset.file ?? (await (await fetch(asset.uri)).blob()),
  );
  try {
    const image = await loadImage(objectUrl);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    const side = Math.min(width, height);
    if (side <= 0) return asset.uri;

    const canvas = document.createElement('canvas');
    canvas.width = WEB_IMAGE_SIZE;
    canvas.height = WEB_IMAGE_SIZE;
    const context = canvas.getContext('2d');
    if (!context) return asset.uri;

    context.drawImage(
      image,
      (width - side) / 2,
      (height - side) / 2,
      side,
      side,
      0,
      0,
      WEB_IMAGE_SIZE,
      WEB_IMAGE_SIZE,
    );
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return asset.uri;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = document.createElement('img');
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Не удалось прочитать изображение'));
    image.src = uri;
  });
}
