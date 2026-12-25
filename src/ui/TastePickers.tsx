import { View } from 'react-native';

import { CUISINES } from '../lib/cuisines';
import type { Price, Taste } from '../lib/types';
import { Chip, IconBtn, Input, T } from './kit';
import { C, F, S } from './theme';

export const DIETS = ['Vegetarian', 'Vegan', 'Pescatarian', 'Halal', 'Kosher', 'Gluten-free', 'Dairy-free', 'Nut allergy', 'No beef', 'No pork'];
export const OFTEN = ['Rarely', 'About once a week', '2–3 times a week', 'Most days'];
export const SPICE = ['Mild', 'Medium', 'Hot', 'Bring it on'];

const toggle = (list: string[] | undefined, v: string) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v]);

function Wrap({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(2) }}>{children}</View>;
}

export function AgePicker({ value, onChange }: { value?: number | null; onChange: (n: number) => void }) {
  const n = value ?? 21;
  const step = (d: number) => onChange(Math.max(13, Math.min(99, n + d)));
  return (
    <View style={{ gap: S(5), alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(6) }}>
        <IconBtn icon="remove" label="Younger" size={60} onPress={() => step(-1)} />
        <T style={{ fontFamily: F.body, fontSize: 96, lineHeight: 104, minWidth: 130, textAlign: 'center', color: value == null ? C.faint : C.text }}>{n}</T>
        <IconBtn icon="add" label="Older" size={60} onPress={() => step(1)} />
      </View>
      <Wrap>
        {[18, 21, 25, 30, 40, 50].map((a) => (
          <Chip key={a} label={String(a)} on={value === a} onPress={() => onChange(a)} />
        ))}
      </Wrap>
    </View>
  );
}

export function CityPicker({ value, onChange }: { value?: string; onChange: (s: string) => void }) {
  return <Input value={value ?? ''} onChangeText={onChange} placeholder="e.g. Fremont, CA" autoCapitalize="words" big returnKeyType="done" />;
}

export function MultiChips({ options, value, onChange }: { options: string[]; value?: string[]; onChange: (v: string[]) => void }) {
  return (
    <Wrap>
      {options.map((o) => (
        <Chip key={o} label={o} on={value?.includes(o)} onPress={() => onChange(toggle(value, o))} />
      ))}
    </Wrap>
  );
}

export function OneChip({ options, value, onChange }: { options: string[]; value?: string | null; onChange: (v: string | null) => void }) {
  return (
    <Wrap>
      {options.map((o) => (
        <Chip key={o} label={o} on={value === o} onPress={() => onChange(value === o ? null : o)} />
      ))}
    </Wrap>
  );
}

export function BudgetPicker({ value, onChange }: { value?: Price | null; onChange: (v: Price | null) => void }) {
  return (
    <Wrap>
      {([1, 2, 3, 4] as Price[]).map((p) => (
        <Chip key={p} label={['$ · under $15', '$$ · $15–30', '$$$ · $30–60', '$$$$ · $60+'][p - 1]} on={value === p} onPress={() => onChange(value === p ? null : p)} />
      ))}
    </Wrap>
  );
}

export const CUISINE_OPTIONS = CUISINES.slice(0, 18);

/** One line per answer, for the You tab. */
export function tasteSummary(t: Taste | undefined) {
  return {
    age: t?.age ? String(t.age) : '–',
    city: t?.city || '–',
    diet: t?.diet?.length ? t.diet.join(', ') : 'No restrictions',
    cuisines: t?.cuisines?.length ? t.cuisines.join(', ') : '–',
    often: t?.often ?? '–',
    budget: t?.budget ? '$'.repeat(t.budget) : '–',
    spice: t?.spice ?? '–',
  };
}
