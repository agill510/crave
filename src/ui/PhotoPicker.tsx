import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { pickPhoto, type PhotoSource } from '../lib/photo';
import { Food, isCutout } from './Food';
import { Btn, Icon, Sheet, T } from './kit';
import { C, F, R, S } from './theme';

/** Round profile photo, or the first initial in the accent colour when there's none. */
export function Avatar({ photo, name, size = 64 }: { photo?: string | null; name?: string; size?: number }) {
  if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" accessibilityLabel="Profile photo" />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
      {name?.trim() ? <T style={{ fontSize: size * 0.42, lineHeight: size * 0.5, color: C.ink }}>{name.trim()[0].toUpperCase()}</T> : <Icon name="person" size={size * 0.45} color={C.faint} />}
    </View>
  );
}

/** Shared picking logic: on the web a single file input (the phone offers Photos / camera / Files); natively a three-option sheet. */
export function usePicker(photo: string | null | undefined, onChange: (p: string | null) => void, kind: 'profile' | 'food' = 'profile') {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (src: PhotoSource) => {
    setOpen(false);
    setBusy(true);
    try {
      const p = await pickPhoto(src, kind);
      if (p) onChange(p);
    } catch {
      // Picker closed or the image couldn't be read: keep what was there.
    } finally {
      setBusy(false);
    }
  };

  // On the web one file input already offers Photo Library / Take Photo / Choose File on a phone.
  const onPress = () => (Platform.OS === 'web' ? run('library') : setOpen(true));

  const sheet = (
    <Sheet open={open} onClose={() => setOpen(false)}>
      <View style={{ gap: S(2), paddingBottom: S(2) }}>
        <T v="h2" style={{ marginBottom: S(2) }}>{kind === 'food' ? 'Photo' : 'Profile photo'}</T>
        <Btn label="Choose from Photos" icon="images-outline" kind="ghost" onPress={() => run('library')} />
        <Btn label="Take a photo" icon="camera-outline" kind="ghost" onPress={() => run('camera')} />
        <Btn label="Choose from Files" icon="folder-outline" kind="ghost" onPress={() => run('files')} />
        {photo ? <Btn label="Remove photo" icon="trash-outline" kind="danger" onPress={() => { setOpen(false); onChange(null); }} /> : null}
      </View>
    </Sheet>
  );
  return { busy, onPress, sheet };
}

/** Big empty circle for signup: tap to add a profile picture. */
export function PhotoCircle({ photo, onChange, size }: { photo: string | null | undefined; onChange: (p: string | null) => void; size: number }) {
  const { busy, onPress, sheet } = usePicker(photo, onChange);
  return (
    <View style={{ width: size, height: size }}>
      <Pressable onPress={onPress} style={({ pressed }) => [st.ring, { width: size, height: size, borderRadius: size / 2 }, photo && { borderStyle: 'solid', borderColor: C.ink }, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel={photo ? 'Change profile photo' : 'Add a profile photo'}>
        {busy ? (
          <ActivityIndicator color={C.ink} />
        ) : photo ? (
          <Image source={{ uri: photo }} style={{ width: size - 8, height: size - 8, borderRadius: (size - 8) / 2 }} contentFit="cover" />
        ) : (
          <>
            <Icon name="images-outline" size={Math.round(size * 0.24)} color={C.ink} />
            <T v="label" style={{ marginTop: S(2), color: C.text }}>Add a pfp</T>
          </>
        )}
      </Pressable>
      {photo && !busy ? (
        <Pressable onPress={() => onChange(null)} style={[st.remove, { right: size * 0.06, top: size * 0.06 }]} hitSlop={8} accessibilityLabel="Remove photo">
          <Icon name="close" size={16} />
        </Pressable>
      ) : null}
      {sheet}
    </View>
  );
}

/** The profile photo row on the You tab. */
export function PhotoPicker({ photo, onChange }: { photo: string | null | undefined; onChange: (p: string | null) => void }) {
  const { busy, onPress, sheet } = usePicker(photo, onChange);
  return (
    <>
      <Pressable onPress={onPress} style={({ pressed }) => [st.box, photo && st.boxSet, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel={photo ? 'Change profile photo' : 'Add a profile photo'}>
        <View style={st.circle}>
          {busy ? <ActivityIndicator color={C.ink} /> : photo ? <Avatar photo={photo} size={64} /> : <Icon name="camera-outline" size={26} color={C.ink} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T style={st.title}>{photo ? 'Profile photo' : 'Add a pfp'}</T>
          <T v="small">{photo ? 'Tap to change it' : 'Photos, Files or camera'}</T>
        </View>
        {photo ? (
          <Pressable onPress={() => onChange(null)} hitSlop={10} accessibilityLabel="Remove photo">
            <Icon name="close-circle" size={22} color={C.faint} />
          </Pressable>
        ) : (
          <Icon name="add" size={22} color={C.muted} />
        )}
      </Pressable>

      {sheet}
    </>
  );
}

const st = StyleSheet.create({
  caption: { position: 'absolute', left: S(2), bottom: S(2), maxWidth: '90%', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(26,23,20,0.72)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  box: { flexDirection: 'row', alignItems: 'center', gap: S(4), padding: S(4), borderRadius: R.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(26,23,20,0.2)', backgroundColor: C.surface },
  boxSet: { borderStyle: 'solid' },
  circle: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ring: { borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(26,23,20,0.2)', backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  remove: { position: 'absolute', width: 30, height: 30, borderRadius: 15, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.bodyBold, fontSize: 16 },
  food: { borderRadius: R.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(26,23,20,0.2)', backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});

/** Food photo slot in the place and dish forms: a wide dashed box, or the photo with a remove button. */
/** fallback: a photo shown (not saved) until you add your own, e.g. from Google. */
export function FoodPhoto({ photo, onChange, height = 150, fallback }: { photo: string | null | undefined; onChange: (p: string | null) => void; height?: number; fallback?: { uri: string; caption: string } | null }) {
  const { busy, onPress, sheet } = usePicker(photo, onChange, 'food');
  return (
    <View>
      <Pressable onPress={onPress} style={({ pressed }) => [st.food, { height }, photo && { borderStyle: 'solid', borderColor: C.line }, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel={photo ? 'Change photo' : 'Add a photo'}>
        {busy ? (
          <ActivityIndicator color={C.ink} />
        ) : photo ? (
          isCutout(photo) ? (
            <Food photo={photo} size={height * 0.92} />
          ) : (
            <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          )
        ) : fallback ? (
          <>
            {isCutout(fallback.uri) ? <Food photo={fallback.uri} size={height * 0.92} /> : <Image source={{ uri: fallback.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />}
            <View style={st.caption}>
              <Icon name="camera-outline" size={13} color={C.inkText} />
              <T style={{ fontSize: 12, color: C.inkText }} numberOfLines={1}>{fallback.caption}</T>
            </View>
          </>
        ) : (
          <>
            <Icon name="camera-outline" size={26} color={C.ink} />
            <T v="label" style={{ marginTop: S(1), color: C.text }}>Add a photo</T>
            <T v="small">Optional</T>
          </>
        )}
      </Pressable>
      {photo && !busy ? (
        <Pressable onPress={() => onChange(null)} style={[st.remove, { right: S(2), top: S(2) }]} hitSlop={8} accessibilityLabel="Remove photo">
          <Icon name="close" size={16} />
        </Pressable>
      ) : null}
      {sheet}
    </View>
  );
}
