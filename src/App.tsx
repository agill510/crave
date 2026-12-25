import { useState, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HAS_CLOUD, useGuest } from './lib/cloud';
import { NavCtx, type Nav, type Tab } from './lib/nav';
import { useStore } from './lib/store';
import type { Place } from './lib/types';
import Dishes from './screens/Dishes';
import Onboarding from './screens/Onboarding';
import PlaceForm from './screens/PlaceForm';
import Places from './screens/Places';
import PlaceSheet from './screens/PlaceSheet';
import Stats from './screens/Stats';
import You from './screens/You';
import { AuthScreen } from './ui/AuthScreen';
import { Icon, Paper, type IconName, bottomInset } from './ui/kit';
import { Enter } from './ui/Motion';
import { C, F, S } from './ui/theme';

const TABS: { id: Tab; label: string; icon: IconName; on: IconName }[] = [
  { id: 'places', label: 'Places', icon: 'restaurant-outline', on: 'restaurant-outline' },
  { id: 'dishes', label: 'Dishes', icon: 'heart-outline', on: 'heart-outline' },
  { id: 'stats', label: 'Stats', icon: 'stats-chart-outline', on: 'stats-chart-outline' },
  { id: 'you', label: 'You', icon: 'person-outline', on: 'person-outline' },
];

const SCREENS = { places: Places, dishes: Dishes, stats: Stats, you: You };

export default function App() {
  const { state, ready, cloud } = useStore();
  // Phone apps only: "Skip for now" on the first screen keeps the app usable without an account.
  const [guest, setGuest] = useGuest();
  useEffect(() => {
    if (cloud.session && guest) setGuest(false);
  }, [cloud.session, guest, setGuest]);
  const insets = useSafeAreaInsets();
  const [tab, setTabRaw] = useState<Tab>('places');
  const [dir, setDir] = useState(1);
  const setTab = (t: Tab) => {
    const order = TABS.map((x) => x.id);
    setDir(order.indexOf(t) >= order.indexOf(tab) ? 1 : -1);
    setTabRaw(t);
  };
  const [open, setOpen] = useState<{ id: string; start?: 'visit' } | null>(null);
  const [form, setForm] = useState<{ open: boolean; place: Place | null; status: Place['status'] }>({ open: false, place: null, status: 'been' });

  // After erasing everything, land back on Places.
  const [wasOnboarded, setWasOnboarded] = useState(state.onboarded);
  if (wasOnboarded !== state.onboarded) {
    setWasOnboarded(state.onboarded);
    if (!state.onboarded) setTabRaw('places');
  }

  const nav: Nav = {
    tab,
    go: setTab,
    openPlace: (id, start) => setOpen({ id, start }),
    addPlace: (status = 'been') => setForm({ open: true, place: null, status }),
  };

  const blank = <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!ready) return blank;
  if (HAS_CLOUD) {
    if (!cloud.checked || guest === null) return blank;
    if (!cloud.session && !guest) return <AuthScreen onSkip={() => setGuest(true)} />;
    if (!state.onboarded && cloud.session && !cloud.pulled) return blank;
  }
  if (!state.onboarded) return <Onboarding />;

  const Body = SCREENS[tab];

  return (
    <NavCtx.Provider value={nav}>
      <Paper>
        {/* Switching tabs: the new screen fades in and slides a little from the side you tapped toward. */}
        <Enter key={tab} dir={dir} distance={36} duration={300} style={{ flex: 1 }}>
          <Body />
        </Enter>
        {/* Floating nav like the reference: the current tab is a black pill with its name, the rest are round buttons. */}
        <View style={[st.nav, { bottom: Math.max(bottomInset(insets), S(3)) + S(2) }]} pointerEvents="box-none">
          {TABS.map((tb) => {
            const on = tb.id === tab;
            return (
              <Pressable key={tb.id} onPress={() => nav.go(tb.id)} accessibilityRole="tab" accessibilityLabel={tb.label} accessibilityState={{ selected: on }} style={({ pressed }) => [on ? st.pill : st.round, pressed && { opacity: 0.85 }]}>
                <Icon name={on ? tb.on : tb.icon} size={21} color={on ? C.inkText : C.text} />
                {on ? (
                  <Enter dir={1} distance={8} duration={240}>
                    <Text style={st.pillText}>{tb.label}</Text>
                  </Enter>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <PlaceSheet id={form.open ? null : open?.id ?? null} start={open?.start} onClose={() => setOpen(null)} onEdit={(p) => setForm({ open: true, place: p, status: p.status })} />
        <PlaceForm
          open={form.open}
          place={form.place}
          status={form.status}
          onClose={() => setForm((f) => ({ ...f, open: false }))}
          onAdded={(id, status) => {
            if (status === 'been') setOpen({ id });
          }}
        />
      </Paper>
    </NavCtx.Provider>
  );
}

const shadow = { shadowColor: '#5A3A10', shadowOpacity: 0.16, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 };
const st = StyleSheet.create({
  nav: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: S(2) },
  pill: { height: 62, borderRadius: 31, paddingHorizontal: S(5.5), backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: S(2), ...shadow },
  pillText: { fontFamily: F.bodyMed, fontSize: 17, color: C.inkText },
  round: { width: 62, height: 62, borderRadius: 31, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', ...shadow },
});
