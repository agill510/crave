import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MON } from '../lib/dates';
import { useNav } from '../lib/nav';
import { activeYears, yearStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { Food, cuisineIcon } from '../ui/Food';
import { BigTabs, Btn, Card, Empty, InfoRow, Screen, T } from '../ui/kit';
import { Stars } from '../ui/Stars';
import { C, F, S, TINTS } from '../ui/theme';
import YearCard from './YearCard';

export default function Stats() {
  const { state } = useStore();
  const nav = useNav();
  const years = useMemo(() => activeYears(state), [state]);
  const [year, setYear] = useState(years[0]);
  const [card, setCard] = useState(false);
  const y = useMemo(() => yearStats(state, year), [state, year]);
  const maxMonth = Math.max(1, ...y.perMonth);
  const maxCuisine = Math.max(1, ...y.topCuisines.map((g) => g.count));
  const toTry = Object.values(state.places).filter((p) => p.status === 'want').length;
  const best = y.bestDish;
  const bestPlace = best ? state.places[best.placeId] : null;

  return (
    <Screen>
      <View style={{ gap: 2, marginTop: S(2) }}>
        <T v="label">Your year in food,</T>
        <T style={st.ask}>How have you been eating?</T>
      </View>
      <BigTabs value={String(year)} onChange={(v) => setYear(Number(v))} options={years.map((yr) => ({ id: String(yr), label: String(yr) }))} />

      {y.visits === 0 ? (
        <Empty icon="stats-chart-outline" title={`No meals in ${year} yet`} body="Log a visit and your stats build up here." action="Go to places" onAction={() => nav.go('places')} />
      ) : (
        <>
          <Card tint={TINTS[0]} style={{ paddingBottom: S(6) }}>
            <T v="label" style={{ color: C.text }}>Places eaten at</T>
            <T style={st.hero}>{y.places}</T>
            <View style={{ flexDirection: 'row', gap: S(6) }}>
              <Mini value={String(y.visits)} label={y.visits === 1 ? 'meal out' : 'meals out'} />
              <Mini value={String(y.newPlaces)} label="new spots" />
              <Mini value={y.avgRating != null ? y.avgRating.toFixed(1) : '–'} label="avg rating" />
            </View>
          </Card>

          <Card tint={TINTS[2]} style={{ gap: S(4) }}>
            <T v="title">By month</T>
            <View style={st.bars}>
              {y.perMonth.map((n, i) => (
                <View key={i} style={st.barCol}>
                  <T v="small" style={{ fontSize: 11, color: n ? C.text : 'transparent' }}>{n}</T>
                  <View style={[st.bar, { height: Math.max(4, (n / maxMonth) * 96), backgroundColor: n ? C.ink : 'rgba(26,23,20,0.1)' }]} />
                  <T v="small" style={{ fontSize: 11 }}>{MON[i][0]}</T>
                </View>
              ))}
            </View>
          </Card>

          {best && bestPlace ? (
            <Card tint={TINTS[1]} onPress={() => nav.openPlace(bestPlace.id)} style={st.fav}>
              <View style={{ flex: 1, gap: 4 }}>
                <T v="small">Best dish of {year}</T>
                <T v="h2" numberOfLines={2}>{best.name}</T>
                {best.rating ? <Stars value={best.rating} size={14} /> : null}
                <T v="small" numberOfLines={1}>{bestPlace.name}</T>
              </View>
              <Food photo={best.photo} size={130} icon={cuisineIcon(bestPlace.cuisine)} tilt={4} />
            </Card>
          ) : null}

          {y.topCuisines.length ? (
            <Card tint={TINTS[3]} style={{ gap: S(3) }}>
              <T v="title">Top cuisines</T>
              {y.topCuisines.map((g) => (
                <View key={g.name} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T style={{ fontFamily: F.bodyMed, fontSize: 15 }}>{g.name}</T>
                    <T v="small">{g.count} {g.count === 1 ? 'place' : 'places'}</T>
                  </View>
                  <View style={st.track}>
                    <View style={[st.fill, { width: `${(g.count / maxCuisine) * 100}%` }]} />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          {y.topPlaces.length ? (
            <View style={{ gap: S(2.5) }}>
              <T v="h2">Your regulars</T>
              {y.topPlaces.map((t) => (
                <InfoRow key={t.place.id} label={t.place.name} value={`${t.count} ${t.count === 1 ? 'visit' : 'visits'}`} onPress={() => nav.openPlace(t.place.id)} />
              ))}
              <InfoRow label="Dishes rated" value={String(y.dishes)} />
              {y.topArea ? <InfoRow label="Favourite area" value={y.topArea} /> : null}
              <InfoRow label="Still to try" value={String(toTry)} />
            </View>
          ) : null}

          <Btn label={`Your ${year} in food`} icon="sparkles-outline" onPress={() => setCard(true)} />
        </>
      )}
      <YearCard open={card} onClose={() => setCard(false)} stats={y} />
    </Screen>
  );
}

function Mini({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ gap: 0 }}>
      <T style={{ fontFamily: F.display, fontSize: 26, lineHeight: 32, color: C.text }}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

const st = StyleSheet.create({
  ask: { fontFamily: F.bodyMed, fontSize: 22, lineHeight: 28, color: C.text, letterSpacing: -0.3 },
  hero: { fontFamily: F.display, fontSize: 104, lineHeight: 112, color: C.text, letterSpacing: -4, marginBottom: S(2) },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 130 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6 },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(26,23,20,0.08)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: C.ink },
  fav: { flexDirection: 'row', alignItems: 'center', gap: S(2), overflow: 'hidden', paddingRight: S(2) },
});
