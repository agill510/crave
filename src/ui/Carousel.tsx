import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Food, isCutout } from './Food';
import { T } from './kit';
import { C, F, R, S } from './theme';

/**
 * DoorDash-style photo header: a swipeable 21:9 carousel with the restaurant's logo in a round badge.
 * - Place page: the badge hangs off the bottom-left corner and dots sit under the photos.
 * - Auto-advances every 5 seconds.
 * - List cards (compact): the badge sits inside the bottom-left corner; tapping a photo opens the place.
 */
export function Carousel({ photos, width, logo, name, compact, onPress }: { photos: string[]; width: number; logo?: string | null; name: string; compact?: boolean; onPress?: () => void }) {
  const [slide, setSlide] = useState(0);
  const [broken, setBroken] = useState<string[]>([]);
  const list = photos.filter((u) => !broken.includes(u));
  const h = Math.round((width * 9) / 21);
  const at = Math.min(slide, Math.max(0, list.length - 1));
  const cur = useRef(0);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    cur.current = Math.round(e.nativeEvent.contentOffset.x / width);
    setSlide(cur.current);
  };
  const badge = compact ? 48 : 64;

  // Moves to the next photo every 5 seconds (back to the first after the last). Swiping by hand restarts the wait.
  const ref = useRef<ScrollViewInstance>(null);
  const [touched, setTouched] = useState(0);
  const n = list.length;
  useEffect(() => {
    if (n < 2) return;
    const id = setInterval(() => {
      const next = (Math.min(cur.current, n - 1) + 1) % n;
      ref.current?.scrollTo({ x: next * width, animated: true });
    }, 5000);
    return () => clearInterval(id);
  }, [n, width, touched]);
  return (
    <View style={compact ? null : { marginTop: -S(1), marginBottom: S(5) }}>
      <View style={{ width, height: h, borderRadius: compact ? 0 : R.lg, overflow: 'hidden', backgroundColor: C.surface2 }}>
        <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32} onScrollBeginDrag={() => setTouched((t) => t + 1)}>
          {list.map((u) => (
            <Pressable key={u} onPress={onPress} disabled={!onPress} style={{ width, height: h, alignItems: 'center', justifyContent: 'center' }}>
              {isCutout(u) ? (
                <Food photo={u} size={h * 0.95} />
              ) : (
                <Image source={{ uri: u }} style={{ width, height: h }} contentFit="cover" transition={200} onError={() => setBroken((b) => [...b, u])} />
              )}
            </Pressable>
          ))}
        </ScrollView>
        {list.length > 1 ? (
          <View style={st.count} pointerEvents="none">
            <T style={{ fontFamily: F.bodyMed, fontSize: 12, color: C.white }}>
              {at + 1} / {list.length}
            </T>
          </View>
        ) : null}
      </View>
      <View pointerEvents="none" style={[st.logo, { width: badge, height: badge, borderRadius: badge / 2, borderWidth: compact ? 3 : 4 }, compact ? { left: S(3), bottom: S(3) } : { left: S(4), bottom: -S(5) - 6 }, !!logo && { backgroundColor: C.white }]}>
        {logo ? (
          isCutout(logo) ? <Food photo={logo} size={badge - 6} /> : <Image source={{ uri: logo }} style={{ width: badge - 14, height: badge - 14, borderRadius: (badge - 14) / 2 }} contentFit="contain" />
        ) : (
          <T style={{ fontFamily: F.bodyBold, fontSize: badge * 0.4, color: C.inkText }}>{name.trim()[0]?.toUpperCase() ?? '?'}</T>
        )}
      </View>
      {!compact && list.length > 1 ? (
        <View style={st.dots}>
          {list.slice(0, 10).map((u, i) => (
            <View key={u} style={[st.dot, i === at && { backgroundColor: C.ink, width: 16 }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  count: { position: 'absolute', right: S(3), bottom: S(3), backgroundColor: 'rgba(26,23,20,0.6)', borderRadius: R.pill, paddingHorizontal: S(2.5), height: 24, justifyContent: 'center' },
  logo: { position: 'absolute', backgroundColor: C.ink, borderColor: C.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#5A3A10', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  dots: { position: 'absolute', right: 0, bottom: -S(4), flexDirection: 'row', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(26,23,20,0.18)' },
});
