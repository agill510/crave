import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useNav } from '../lib/nav';
import { byDishRank } from '../lib/stats';
import { useStore } from '../lib/store';
import { Food, cuisineIcon } from '../ui/Food';
import { BigTabs, Empty, Icon, Screen, T } from '../ui/kit';
import { Stars } from '../ui/Stars';
import { C, F, R, S, tintAt } from '../ui/theme';
import { useGrid } from '../ui/useGrid';

type View_ = 'best' | 'again' | 'recent';

/** Every dish you've rated, across all places: the "what was that great thing I had?" list. */
export default function Dishes() {
  const { state } = useStore();
  const nav = useNav();
  const [view, setView] = useState<View_>('best');
  const w = useGrid(2, S(3), 18);
  const all = state.dishes.filter((d) => state.places[d.placeId]);
  const list = useMemo(() => {
    if (view === 'again') return all.filter((d) => d.again).sort(byDishRank);
    if (view === 'recent') return [...all].sort((a, b) => b.at - a.at);
    return [...all].sort(byDishRank);
  }, [all, view]);

  return (
    <Screen>
      <View style={{ gap: 2, marginTop: S(2) }}>
        <T v="label">Your best bites,</T>
        <T style={st.ask}>What was that dish again?</T>
      </View>
      <BigTabs
        value={view}
        onChange={setView}
        options={[
          { id: 'best', label: 'Top rated', count: all.filter((d) => d.rating).length },
          { id: 'again', label: 'Order again', count: all.filter((d) => d.again).length },
          { id: 'recent', label: 'Recent' },
        ]}
      />
      {all.length === 0 ? (
        <Empty icon="restaurant-outline" title="No dishes yet" body="Open a place and add what you ordered. Your best bites collect here." action="Go to places" onAction={() => nav.go('places')} />
      ) : list.length === 0 ? (
        <Empty icon="repeat" title="Nothing marked yet" body="When you add a dish, say whether you’d order it again." />
      ) : (
        <View style={st.grid}>
          {list.map((d, i) => {
            const p = state.places[d.placeId];
            return (
              <Pressable key={d.id} onPress={() => nav.openPlace(p.id)} style={({ pressed }) => [st.card, { width: w, height: w * 1.32, backgroundColor: tintAt(i + 1) }, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityLabel={`${d.name} at ${p.name}`}>
                <View style={{ gap: 2, zIndex: 2 }}>
                  <T style={st.name} numberOfLines={2}>{d.name}</T>
                  <T v="small" numberOfLines={1}>{p.name}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    {d.rating ? <Stars value={d.rating} size={12} /> : <T v="small">Not rated</T>}
                    {d.again ? <Icon name="repeat" size={13} color={C.good} /> : null}
                  </View>
                </View>
                {view === 'best' && i < 3 && d.rating ? (
                  <View style={st.rank}>
                    <T style={st.rankText}>{i + 1}</T>
                  </View>
                ) : null}
                <View style={[st.sticker, { bottom: -w * 0.2 }]} pointerEvents="none">
                  <Food photo={d.photo} size={w * 0.92} icon={cuisineIcon(p.cuisine)} tilt={i % 2 ? 5 : -5} />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  ask: { fontFamily: F.bodyMed, fontSize: 22, lineHeight: 28, color: C.text, letterSpacing: -0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S(3) },
  card: { borderRadius: R.lg, overflow: 'hidden', padding: S(4) },
  name: { fontFamily: F.body, fontSize: 18, lineHeight: 22, color: C.text, letterSpacing: -0.2, paddingRight: 26 },
  rank: { position: 'absolute', right: S(3), top: S(3), width: 28, height: 28, borderRadius: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', zIndex: 3 },
  rankText: { fontFamily: F.bodyMed, fontSize: 13, color: C.inkText },
  sticker: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
