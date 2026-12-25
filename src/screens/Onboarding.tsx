import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '../lib/store';
import type { Taste } from '../lib/types';
import { Btn, IconBtn, Input, Paper, T, bottomInset } from '../ui/kit';
import { Enter } from '../ui/Motion';
import { PhotoCircle } from '../ui/PhotoPicker';
import { AgePicker, BudgetPicker, CityPicker, CUISINE_OPTIONS, DIETS, MultiChips, OFTEN, OneChip, SPICE } from '../ui/TastePickers';
import { C, F, PAD, S } from '../ui/theme';

/** Sign-up questions after the account is made: you, then how you eat out. Everything after your name can be skipped. */
export default function Onboarding() {
  const { set } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStepRaw] = useState(0);
  const [dir, setDir] = useState(1);
  const setStep = (n: number) => {
    setDir(n >= step ? 1 : -1);
    setStepRaw(n);
  };
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [t, setT] = useState<Taste>({});
  const patch = (p: Partial<Taste>) => setT((x) => ({ ...x, ...p }));

  const steps: { kicker: string; title: string; body: ReactNode; ok?: boolean }[] = [
    {
      kicker: 'Almost there,',
      title: 'Let’s set up your table.',
      ok: name.trim().length > 0,
      body: (
        <View style={{ gap: S(6), alignItems: 'center' }}>
          <PhotoCircle photo={photo} onChange={setPhoto} size={170} />
          <View style={{ alignSelf: 'stretch', gap: S(2) }}>
            <T style={{ fontSize: 15, color: C.text }}>What should we call you?</T>
            <Input value={name} onChangeText={setName} placeholder="Your first name" autoCapitalize="words" big returnKeyType="next" onSubmitEditing={() => name.trim() && setStep(1)} />
          </View>
        </View>
      ),
    },
    { kicker: `Nice to meet you${name.trim() ? `, ${name.trim().split(' ')[0]}` : ''}.`, title: 'How old are you?', body: <AgePicker value={t.age} onChange={(age) => patch({ age })} /> },
    {
      kicker: 'Where you eat',
      title: 'Which city do you eat out in most?',
      body: (
        <View style={{ gap: S(3) }}>
          <CityPicker value={t.city} onChange={(city) => patch({ city })} />
          <T v="small">It’s filled in for you when you add a place.</T>
        </View>
      ),
    },
    { kicker: 'Your diet', title: 'Anything you don’t eat?', body: <MultiChips options={DIETS} value={t.diet} onChange={(diet) => patch({ diet })} /> },
    { kicker: 'Your favourites', title: 'Which cuisines do you love?', body: <MultiChips options={CUISINE_OPTIONS} value={t.cuisines} onChange={(cuisines) => patch({ cuisines })} /> },
    {
      kicker: 'Eating out',
      title: 'How do you like to eat out?',
      body: (
        <View style={{ gap: S(6) }}>
          <Q label="How often?">
            <OneChip options={OFTEN} value={t.often} onChange={(often) => patch({ often })} />
          </Q>
          <Q label="Usual spend per person">
            <BudgetPicker value={t.budget} onChange={(budget) => patch({ budget })} />
          </Q>
          <Q label="Spice level">
            <OneChip options={SPICE} value={t.spice} onChange={(spice) => patch({ spice })} />
          </Q>
        </View>
      ),
    },
  ];

  const last = step === steps.length - 1;
  const cur = steps[step];
  const finish = () => set((s) => ({ ...s, onboarded: true, name: name.trim(), photo, taste: { ...t, city: t.city?.trim() || undefined } }));
  const next = () => (last ? finish() : setStep(step + 1));

  return (
    <Paper to={C.bg2}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1, paddingTop: insets.top + S(4), paddingBottom: bottomInset(insets) + S(5) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(4), paddingHorizontal: PAD, height: 52 }}>
            {step > 0 ? <IconBtn icon="arrow-back" label="Back" size={48} onPress={() => setStep(step - 1)} /> : <View style={{ width: 48 }} />}
            <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
              {steps.map((_, i) => (
                <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? C.ink : 'rgba(26,23,20,0.12)' }} />
              ))}
            </View>
            {step > 0 && !last ? (
              <Pressable onPress={next} hitSlop={10} accessibilityRole="button" style={{ width: 48, alignItems: 'flex-end' }}>
                <T style={{ fontFamily: F.bodyMed, fontSize: 15, color: C.muted }}>Skip</T>
              </Pressable>
            ) : (
              <View style={{ width: 48 }} />
            )}
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: S(8), paddingBottom: S(6), gap: S(8) }} keyboardShouldPersistTaps="handled">
            <Enter key={step} dir={dir} style={{ gap: S(8) }}>
              <View style={{ gap: S(2) }}>
                <T v="label">{cur.kicker}</T>
                <T v="h1" style={{ fontSize: 34, lineHeight: 40 }}>{cur.title}</T>
              </View>
              {cur.body}
            </Enter>
          </ScrollView>

          <View style={{ paddingHorizontal: PAD }}>
            <Btn label={last ? 'Start eating' : 'Continue'} icon="arrow-forward" onPress={next} disabled={cur.ok === false} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Paper>
  );
}

function Q({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: S(3) }}>
      <T style={{ fontFamily: F.bodyMed, fontSize: 16, color: C.text }}>{label}</T>
      {children}
    </View>
  );
}
