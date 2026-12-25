import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { useNav } from '../lib/nav';
import { cuisinesUsed, placeMeta, sortedPlaces, type PlaceSort } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Place } from '../lib/types';
import { Carousel } from '../ui/Carousel';
import { Food, cuisineIcon } from '../ui/Food';
import { BigTabs, Chip, Empty, Icon, IconBtn, Input, Screen, Sheet, T, type IconName } from '../ui/kit';
import { Avatar } from '../ui/PhotoPicker';
import { Stars } from '../ui/Stars';
import { C, F, PAD, R, S, tintAt } from '../ui/theme';

const SORTS: { id: PlaceSort; label: string; short: string; been?: boolean; icon: IconName }[] = [
  { id: 'recent', label: 'Recently visited', short: 'Recent', icon: 'time-outline' },
  { id: 'rating', label: 'Your rating', short: 'Top rated', been: true, icon: 'star-outline' },
  { id: 'google', label: 'Google rating', short: 'Google', icon: 'logo-google' },
  { id: 'visits', label: 'Most visited', short: 'Most visited', been: true, icon: 'repeat-outline' },
  { id: 'added', label: 'Recently added', short: 'New', icon: 'add-circle-outline' },
  { id: 'name', label: 'Name A–Z', short: 'A–Z', icon: 'text-outline' },
];

/** Home: greeting, big Been / To try tabs, and a stack of tinted place cards with the food sticker peeking out. */
export default function Places() {
  const { state } = useStore();
  const nav = useNav();
  const [view, setView] = useState<Place['status']>('been');
  const [sort, setSort] = useState<PlaceSort>('recent');
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [sortOpen, setSortOpen] = useState(false);

  const all = Object.values(state.places);
  const counts = { been: all.filter((p) => p.status === 'been').length, want: all.filter((p) => p.status === 'want').length };
  const cuisines = useMemo(() => cuisinesUsed(Object.values(state.places).filter((p) => p.status === view)), [state.places, view]);
  const sorts = SORTS.filter((x) => view === 'been' || !x.been);
  const activeSort = sorts.find((x) => x.id === sort) ?? sorts[0];
  const list = sortedPlaces(state, view, activeSort.id, q, cuisine);
  const first = state.name.trim().split(' ')[0];

  return (
    <Screen>
      <View style={st.top}>
        <Pressable onPress={() => nav.go('you')} accessibilityLabel="Your profile">
          <Avatar photo={state.photo} name={state.name} size={56} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: S(2.5) }}>
          <IconBtn icon={searching ? 'close' : 'search-outline'} label={searching ? 'Close search' : 'Search'} onPress={() => { setSearching((x) => !x); setQ(''); setCuisine(null); }} />
          <IconBtn icon="add" label="Add a place" onPress={() => nav.addPlace(view)} dot={counts.been + counts.want === 0} />
        </View>
      </View>

      <View style={{ gap: 2 }}>
        <T v="label">Hello{first ? ` ${first}` : ''},</T>
        <T style={st.ask}>Where are we eating today?</T>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(3) }}>
        <View style={{ flex: 1 }}>
          <BigTabs
            value={view}
            onChange={(v) => { setView(v); setCuisine(null); }}
            options={[
              { id: 'been', label: 'Been', count: counts.been },
              { id: 'want', label: 'To try', count: counts.want },
            ]}
          />
        </View>
        {counts[view] > 1 ? (
          <Pressable onPress={() => setSortOpen(true)} style={({ pressed }) => [st.sortBtn, (cuisine || activeSort.id !== 'recent') && { backgroundColor: C.ink }, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel={`Sort and filter, sorted by ${activeSort.label}`}>
            <Icon name="swap-vertical" size={16} color={cuisine || activeSort.id !== 'recent' ? C.inkText : C.text} />
            <T style={{ fontFamily: F.bodyMed, fontSize: 14, color: cuisine || activeSort.id !== 'recent' ? C.inkText : C.text }} numberOfLines={1}>{cuisine ?? activeSort.short}</T>
          </Pressable>
        ) : null}
      </View>

      <Sheet open={sortOpen} onClose={() => setSortOpen(false)}>
        <View style={{ gap: S(4), paddingBottom: S(2) }}>
          <T v="h2">Sort by</T>
          <View style={{ gap: S(1) }}>
            {sorts.map((x) => (
              <Pressable key={x.id} onPress={() => { setSort(x.id); setSortOpen(false); }} style={({ pressed }) => [st.sortRow, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityState={{ selected: x.id === activeSort.id }}>
                <Icon name={x.icon} size={19} color={C.text} />
                <T style={{ flex: 1, fontSize: 17, fontFamily: x.id === activeSort.id ? F.bodyMed : F.body }}>{x.label}</T>
                {x.id === activeSort.id ? <Icon name="checkmark" size={20} color={C.text} /> : null}
              </Pressable>
            ))}
          </View>
          {cuisines.length ? (
            <View style={{ gap: S(3) }}>
              <T v="title">Cuisine</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(2) }}>
                <Chip label="All" on={!cuisine} onPress={() => setCuisine(null)} />
                {cuisines.map((c) => (
                  <Chip key={c} label={c} on={cuisine === c} onPress={() => setCuisine(cuisine === c ? null : c)} />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </Sheet>

      {searching ? (
        <View style={{ gap: S(3), marginTop: -S(1) }}>
          <Input value={q} onChangeText={setQ} placeholder="Search places, dishes, areas" autoFocus autoCorrect={false} returnKeyType="search" />
        </View>
      ) : null}

      {counts[view] === 0 ? (
        view === 'been' ? (
          <Empty icon="restaurant-outline" title="No places yet" body="Add somewhere you’ve eaten, rate it, and keep the dishes worth ordering again." action="Add a place" onAction={() => nav.addPlace('been')} />
        ) : (
          <Empty icon="bookmark-outline" title="Nothing to try yet" body="Save spots friends recommend. Mark them as been once you go." action="Add a place to try" onAction={() => nav.addPlace('want')} />
        )
      ) : list.length === 0 ? (
        <Empty icon="search-outline" title="No matches" body="Try another search or clear the filter." />
      ) : (
        <View style={{ gap: S(4) }}>
          {list.map((p, i) => (
            <PlaceCard key={p.id} place={p} i={i} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function PlaceCard({ place: p, i }: { place: Place; i: number }) {
  const { state } = useStore();
  const nav = useNav();
  const visits = state.visits.filter((v) => v.placeId === p.id).length;
  const cover = p.photo ?? state.dishes.find((d) => d.placeId === p.id && d.photo)?.photo ?? null;
  const tint = tintAt(i);
  const { width } = useWindowDimensions();
  const cardW = Math.min(width, 520) - PAD * 2;
  const sub = p.status === 'been' ? [placeMeta(p), visits ? (visits === 1 ? '1 visit' : `${visits} visits`) : null].filter(Boolean).join(' · ') : placeMeta(p);

  const gallery = p.g?.photos?.length ? p.g.photos : null;
  if (gallery) {
    // Picked from Google: DoorDash-style card with the photo carousel and the restaurant's logo.
    return (
      <View style={[st.gcard, { backgroundColor: tint }]}>
        <Carousel photos={gallery} width={cardW} logo={p.g?.logo} name={p.name} compact onPress={() => nav.openPlace(p.id)} />
        <Pressable onPress={() => nav.openPlace(p.id)} style={({ pressed }) => [st.gbody, pressed && { opacity: 0.8 }]} accessibilityLabel={`${p.name}${p.rating ? `, ${p.rating} stars` : ''}`}>
          <View style={{ flex: 1, gap: 3 }}>
            <T v="title" numberOfLines={1}>{p.name}</T>
            {p.status === 'been' && p.rating ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <T style={st.rate}>{p.rating.toFixed(1)}</T>
                <Stars value={p.rating} size={13} />
              </View>
            ) : null}
            {sub ? <T v="small" numberOfLines={1} style={{ fontSize: 14 }}>{sub}</T> : null}
            {p.status === 'want' && p.notes ? <T v="small" numberOfLines={1} style={{ fontSize: 14, color: C.text }}>“{p.notes}”</T> : null}
          </View>
          <IconBtn icon={p.status === 'want' ? 'checkmark' : 'add'} label={p.status === 'want' ? 'I’ve been here' : 'Log a visit'} size={40} onPress={() => nav.openPlace(p.id, 'visit')} style={{ backgroundColor: 'rgba(255,248,238,0.75)' }} />
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable onPress={() => nav.openPlace(p.id)} style={({ pressed }) => [st.card, { backgroundColor: tint }, pressed && { transform: [{ scale: 0.985 }] }]} accessibilityLabel={`${p.name}${p.rating ? `, ${p.rating} stars` : ''}`}>
      <View style={st.cardHead}>
        <View style={{ flex: 1, gap: 3 }}>
          <T v="title" numberOfLines={1}>{p.name}</T>
          {p.status === 'been' && p.rating ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <T style={st.rate}>{p.rating.toFixed(1)}</T>
              <Stars value={p.rating} size={13} />
            </View>
          ) : null}
          {sub ? <T v="small" numberOfLines={1} style={{ fontSize: 14 }}>{sub}</T> : null}
          {p.status === 'want' && p.notes ? <T v="small" numberOfLines={1} style={{ fontSize: 14, color: C.text }}>“{p.notes}”</T> : null}
        </View>
        <IconBtn icon={p.status === 'want' ? 'checkmark' : 'add'} label={p.status === 'want' ? 'I’ve been here' : 'Log a visit'} size={40} onPress={() => nav.openPlace(p.id, 'visit')} style={{ backgroundColor: 'rgba(255,248,238,0.75)' }} />
      </View>
      <View style={st.stickerWrap} pointerEvents="none">
        <Food photo={cover} size={210} icon={cuisineIcon(p.cuisine)} tint={C.surface} tilt={i % 2 ? 4 : -4} />
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ask: { fontFamily: F.bodyMed, fontSize: 22, lineHeight: 28, color: C.text, letterSpacing: -0.3 },
  card: { height: 236, borderRadius: R.lg, overflow: 'hidden', padding: S(4.5) },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: S(3), zIndex: 2 },
  rate: { fontFamily: F.body, fontSize: 18, color: C.muted },
  gcard: { borderRadius: R.lg, overflow: 'hidden' },
  gbody: { flexDirection: 'row', alignItems: 'center', gap: S(3), padding: S(4.5), paddingTop: S(3.5) },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: S(3.5), borderRadius: 20, backgroundColor: C.surface2, maxWidth: 150 },
  sortRow: { flexDirection: 'row', alignItems: 'center', gap: S(3), height: 52, paddingHorizontal: S(1) },
  stickerWrap: { position: 'absolute', left: 0, right: 0, bottom: -64, alignItems: 'center' },
});
