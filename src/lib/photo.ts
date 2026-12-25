import * as DocumentPicker from 'expo-document-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'library' | 'camera' | 'files';

/**
 * Centre-crop to a square and shrink to a small JPEG data URI, so photos live inside the app's saved state
 * (on the phone, in browser storage, and in the account's cloud copy) without a separate file store.
 * Profile photos are 400px; food photos 480px at a lower quality, about 25-35 KB each.
 */
async function shrink(uri: string, size: number, quality: number, w?: number, h?: number) {
  const ctx = ImageManipulator.manipulate(uri, { maxWidth: 1600, maxHeight: 1600 });
  if (w && h && w !== h) {
    const s = Math.min(w, h);
    const scale = Math.min(1, 1600 / Math.max(w, h));
    ctx.crop({ originX: ((w - s) / 2) * scale, originY: ((h - s) / 2) * scale, width: s * scale, height: s * scale });
  }
  ctx.resize({ width: size, height: size });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
  return out.base64 ? `data:image/jpeg;base64,${out.base64}` : out.uri;
}

/** Pick a photo. Returns a data URI, or null if cancelled or refused. `kind` sets the size: profile or food. */
export async function pickPhoto(src: PhotoSource, kind: 'profile' | 'food' = 'profile'): Promise<string | null> {
  const [size, q] = kind === 'food' ? [480, 0.6] : [400, 0.75];
  if (src === 'files') {
    const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
    if (r.canceled || !r.assets?.[0]) return null;
    return shrink(r.assets[0].uri, size, q);
  }
  if (src === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 };
  const r = src === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  return shrink(a.uri, size, q, a.width, a.height);
}
