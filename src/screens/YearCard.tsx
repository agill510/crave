import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { byDishRank, type YearStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { Icon, T, bottomInset } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/PhotoPicker';
import { FoodThumb } from '../ui/Food';
import { C, F, R, S } from '../ui/theme';

/** A shareable "year in food" card, sized to screenshot cleanly. */
export default function YearCard({ open, onClose, stats }: { open: boolean; onClose: () => void; stats: YearStats }) {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const dishes = state.dishes.filter((d) => new Date(d.at).getFullYear() === stats.year && state.places[d.placeId] && d.rating).sort(byDishRank).slice(0, 6);
  const who = state.name ? `${state.name}'s` : 'My';
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[st.scrim, { paddingTop: insets.top + S(4), paddingBottom: bottomInset(insets) + S(4) }]}>
        <View style={st.card}>
          <View style={st.head}>
            <Logo size={34} />
            <T v="small" style={{ letterSpacing: 1.5 }}>{stats.year} IN FOOD</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(3) }}>
            {state.photo ? <Avatar photo={state.photo} size={48} /> : null}
            <T style={[st.who, { flex: 1 }]}>{who} year of eating out</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S(3) }}>
            <T style={st.big}>{stats.places}</T>
            <T v="label" style={{ marginBottom: S(4), fontSize: 16 }}>{stats.places === 1 ? 'place' : 'places'}</T>
          </View>
          <View style={st.row}>
            <Fact k="Meals out" v={String(stats.visits)} />
            <Fact k="Top cuisine" v={stats.topCuisines[0]?.name ?? '–'} />
            <Fact k="New spots" v={String(stats.newPlaces)} />
          </View>
          {dishes.length ? (
            <View style={st.thumbs}>
              {dishes.map((d) => (
                <FoodThumb key={d.id} photo={d.photo} size={72} />
              ))}
            </View>
          ) : null}
          {stats.bestDish ? (
            <T v="small">
              Best bite: <T v="small" color={C.text}>{stats.bestDish.name}</T>
              {state.places[stats.bestDish.placeId] ? ` at ${state.places[stats.bestDish.placeId].name}` : ''}
            </T>
          ) : null}
        </View>
        <T v="small" style={{ textAlign: 'center', marginTop: S(4), color: C.white }}>{Platform.OS === 'web' ? 'Screenshot to share' : 'Take a screenshot to share it'}</T>
        <Pressable onPress={onClose} style={st.close} accessibilityRole="button">
          <Icon name="close" size={18} />
          <T style={{ fontFamily: F.bodyBold, fontSize: 15 }}>Close</T>
        </Pressable>
      </View>
    </Modal>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="small">{k}</T>
      <T style={{ fontFamily: F.bodyBold, fontSize: 16 }} numberOfLines={1}>{v}</T>
    </View>
  );
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(26,23,20,0.55)', justifyContent: 'center', paddingHorizontal: S(5) },
  card: { backgroundColor: '#F6E9BF', borderRadius: 32, padding: S(5), gap: S(4) },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  who: { fontFamily: F.display, fontSize: 28, lineHeight: 33, color: C.text },
  big: { fontFamily: F.display, fontSize: 112, lineHeight: 114, color: C.text, letterSpacing: -4 },
  row: { flexDirection: 'row', gap: S(3), paddingVertical: S(3), borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(26,23,20,0.12)' },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  close: { alignSelf: 'center', flexDirection: 'row', gap: S(2), alignItems: 'center', marginTop: S(4), height: 44, paddingHorizontal: S(5), borderRadius: R.pill, backgroundColor: C.bg },
});
