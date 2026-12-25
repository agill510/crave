import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { autocomplete, details, newSession, type GDetails, type Suggestion } from '../lib/google';
import { Icon, Input, T } from './kit';
import { C, F, R, S } from './theme';

type Near = { lat: number; lng: number } | null;

/** Uses the browser's location only if it was already allowed (never prompts by itself). */
async function quietLocation(): Promise<Near> {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !navigator.geolocation || !navigator.permissions) return null;
  try {
    const p = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
    if (p.state !== 'granted') return null;
    return await askLocation();
  } catch {
    return null;
  }
}
function askLocation(): Promise<Near> {
  return new Promise((ok) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => ok(null),
      { maximumAge: 600000, timeout: 8000 },
    );
  });
}

/**
 * The Name field with Google search under it. Typing shows matching restaurants; picking one
 * fills the form (onPick). Typing a name and never picking still works: it's just a hand-made place.
 */
export function PlaceSearch({ value, onChangeText, picked, onPick, onUnpick }: { value: string; onChangeText: (s: string) => void; picked: boolean; onPick: (d: GDetails, s: Suggestion) => void; onUnpick: () => void }) {
  const [focus, setFocus] = useState(false);
  const [list, setList] = useState<Suggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | false>(false);
  const [near, setNear] = useState<Near>(null);
  const token = useRef(newSession());
  const seq = useRef(0);

  useEffect(() => {
    quietLocation().then(setNear);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (picked || q.length < 2) return;
    const n = ++seq.current;
    const t = setTimeout(() => {
      setBusy(true);
      autocomplete(q, token.current, near)
        .then((r) => n === seq.current && (setList(r), setFailed(false)))
        .catch((e) => n === seq.current && (setList([]), setFailed(e instanceof Error ? e.message : String(e))))
        .finally(() => n === seq.current && setBusy(false));
    }, 250);
    return () => clearTimeout(t);
  }, [value, picked, near]);

  const pick = async (s: Suggestion) => {
    setLoading(s.id);
    try {
      const d = await details(s.id, token.current, 10, true, true);
      token.current = newSession();
      setList([]);
      onPick(d, s);
    } catch (e) {
      setFailed(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(null);
    }
  };

  const show = !picked && (focus || list.length > 0) && value.trim().length >= 2;
  // Results for an older query can linger while the next one loads; that's fine (it's debounced).
  return (
    <View style={{ gap: S(2) }}>
      <View>
        <Input
          value={value}
          onChangeText={(t) => {
            if (picked) onUnpick();
            onChangeText(t);
          }}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 200)}
          placeholder="Search or type a name"
          autoCapitalize="words"
          autoCorrect={false}
          big
          returnKeyType="done"
          style={{ paddingRight: 48 }}
        />
        <View style={st.icon} pointerEvents="none">
          {busy ? <ActivityIndicator size="small" color={C.muted} /> : <Icon name={picked ? 'checkmark-circle' : 'search'} size={20} color={picked ? C.good : C.muted} />}
        </View>
      </View>

      {picked ? <T v="small">Filled in from Google. Edit anything below.</T> : null}

      {show ? (
        <View style={st.box}>
          {list.map((s, i) => (
            <Pressable key={s.id} onPress={() => pick(s)} style={({ pressed }) => [st.row, i > 0 && st.rule, pressed && { backgroundColor: C.surface2 }]} accessibilityRole="button" accessibilityLabel={`${s.main}, ${s.secondary}`}>
              <View style={st.pin}>
                {loading === s.id ? <ActivityIndicator size="small" color={C.text} /> : <Icon name="location-outline" size={17} color={C.text} />}
              </View>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.bodyMed, fontSize: 16 }} numberOfLines={1}>{s.main}</T>
                {s.secondary ? <T v="small" numberOfLines={1}>{s.secondary}</T> : null}
              </View>
            </Pressable>
          ))}
          {!busy && list.length === 0 ? (
            <View style={st.row}>
              <View style={st.pin}>
                <Icon name="create-outline" size={17} color={C.text} />
              </View>
              <T v="label" style={{ flex: 1 }}>{failed ? `Search isn’t working (${failed}). You can still type the name.` : 'No matches. Keep typing to add it yourself.'}</T>
            </View>
          ) : null}
          <View style={st.foot}>
            {near || Platform.OS !== 'web' ? <View /> : (
              <Pressable onPress={() => askLocation().then(setNear)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityRole="button">
                <Icon name="navigate-outline" size={13} color={C.text} />
                <T style={{ fontSize: 12, fontFamily: F.bodyMed }}>Search near me</T>
              </Pressable>
            )}
            <T style={{ fontSize: 11, color: C.muted }}>Powered by Google</T>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  icon: { position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' },
  box: { backgroundColor: C.surface, borderRadius: R.md + 4, overflow: 'hidden', shadowColor: '#5A3A10', shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: S(3), paddingHorizontal: S(4), paddingVertical: S(3) },
  rule: { borderTopWidth: 1, borderTopColor: C.line },
  pin: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S(4), paddingVertical: S(2.5), borderTopWidth: 1, borderTopColor: C.line },
});
