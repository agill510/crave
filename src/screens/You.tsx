import { useState } from 'react';
import { View } from 'react-native';

import { APP_NAME } from '../lib/env';
import { useStore } from '../lib/store';
import { AccountCard } from '../ui/Account';
import { ExportCard } from '../ui/ExportCard';
import { Btn, Card, Confirm, Field, InfoRow, Input, Page, Screen, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { PhotoPicker } from '../ui/PhotoPicker';
import { AgePicker, BudgetPicker, CityPicker, CUISINE_OPTIONS, DIETS, MultiChips, OFTEN, OneChip, SPICE, tasteSummary } from '../ui/TastePickers';
import type { Taste } from '../lib/types';
import { S, TINTS } from '../ui/theme';
import { Legal } from '../ui/Legal';

export default function You() {
  const { state, set, reset, cloud } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [editTaste, setEditTaste] = useState(false);
  const ts = tasteSummary(state.taste);
  const patch = (p: Partial<Taste>) => set((s) => ({ ...s, taste: { ...s.taste, ...p } }));
  const places = Object.values(state.places);

  return (
    <Screen>
      <View style={{ gap: 2, marginTop: S(2) }}>
        <T v="label">{cloud.email ?? 'Your profile'}</T>
        <T v="h1">{state.name || 'You'}</T>
      </View>

      <PhotoPicker photo={state.photo} onChange={(photo) => set((s) => ({ ...s, photo }))} />

      <Field label="Your name">
        <Input value={state.name} onChangeText={(name) => set((s) => ({ ...s, name }))} placeholder="Add your name" />
      </Field>

      <View style={{ gap: S(2.5) }}>
        <InfoRow label="Places tried" value={String(places.filter((p) => p.status === 'been').length)} />
        <InfoRow label="Dishes rated" value={String(state.dishes.length)} />
        <InfoRow label="On your to-try list" value={String(places.filter((p) => p.status === 'want').length)} />
      </View>

      <View style={{ gap: S(2.5) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T v="h2">Your taste</T>
          <Btn label="Edit" icon="create-outline" kind="ghost" small onPress={() => setEditTaste(true)} />
        </View>
        <InfoRow label="Age" value={ts.age} />
        <InfoRow label="City" value={ts.city} />
        <InfoRow label="Diet" value={ts.diet} />
        <InfoRow label="Favourite cuisines" value={ts.cuisines} />
        <InfoRow label="Eats out" value={ts.often} />
        <InfoRow label="Usual spend" value={ts.budget} />
        <InfoRow label="Spice" value={ts.spice} />
      </View>

      <Page open={editTaste} onClose={() => setEditTaste(false)} title="Your taste">
        <Field label="Age">
          <AgePicker value={state.taste?.age} onChange={(age) => patch({ age })} />
        </Field>
        <Field label="City you eat out in most">
          <CityPicker value={state.taste?.city} onChange={(city) => patch({ city })} />
        </Field>
        <Field label="Anything you don’t eat?">
          <MultiChips options={DIETS} value={state.taste?.diet} onChange={(diet) => patch({ diet })} />
        </Field>
        <Field label="Favourite cuisines">
          <MultiChips options={CUISINE_OPTIONS} value={state.taste?.cuisines} onChange={(cuisines) => patch({ cuisines })} />
        </Field>
        <Field label="How often you eat out">
          <OneChip options={OFTEN} value={state.taste?.often} onChange={(often) => patch({ often })} />
        </Field>
        <Field label="Usual spend per person">
          <BudgetPicker value={state.taste?.budget} onChange={(budget) => patch({ budget })} />
        </Field>
        <Field label="Spice level">
          <OneChip options={SPICE} value={state.taste?.spice} onChange={(spice) => patch({ spice })} />
        </Field>
        <Btn label="Done" icon="checkmark" onPress={() => setEditTaste(false)} />
      </Page>

      <AccountCard cloud={cloud} appName={APP_NAME} />
      <Legal />

      <ExportCard />

      <Card tint={TINTS[4]} style={{ gap: S(2) }}>
        <T v="title">About</T>
        <T v="label">Everything here is saved to your account, so it follows you to any phone you sign in on. Restaurant search, photos and hours come from Google when you add a place.</T>
      </Card>

      <Btn label="Erase everything" kind="danger" icon="trash-outline" onPress={() => setConfirm(true)} />

      <View style={{ alignItems: 'center', gap: S(2), marginTop: S(4), opacity: 0.7 }}>
        <Logo size={44} />
        <T v="small">{APP_NAME} 1.0</T>
      </View>

      <Confirm open={confirm} title="Erase everything?" body="Your places, visits, dishes and photos will be deleted from this phone." yes="Erase" danger onYes={reset} onClose={() => setConfirm(false)} />
    </Screen>
  );
}
