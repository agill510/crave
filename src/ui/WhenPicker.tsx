import { useState } from 'react';
import { View } from 'react-native';

import { addDays, dayKey, MON, niceDay, roughKey } from '../lib/dates';
import { Chip, Segment } from './kit';
import { MonthCalendar } from './MonthCalendar';
import { MonthYearPicker } from './MonthYearPicker';
import { S } from './theme';

type Pick = 'today' | 'yesterday' | 'other' | 'unsure';

/** Short label for a date key: "Today", "Mar 4", "Mar 2024", "2024", "Mar", or "Not sure". */
export const shortWhen = (k: string | null) =>
  !k ? 'Not sure' : k.length === 10 ? niceDay(k) : k.startsWith('--') ? MON[Number(k.slice(2)) - 1] : k.length === 4 ? k : `${MON[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`;

/**
 * When did you eat there? Today / Yesterday / Pick a date (exact day or month and year) / Not sure.
 * Calls onChange with a date key, or null for "not sure", every time the choice changes.
 */
export function WhenPicker({ onChange }: { onChange: (k: string | null) => void }) {
  const today = new Date();
  const [pick, setPick] = useState<Pick>('today');
  const [mode, setMode] = useState<'day' | 'rough'>('day');
  const [day, setDay] = useState(dayKey(addDays(today, -2)));
  const [rough, setRough] = useState<{ m: number | null; y: number | null }>({ m: today.getMonth(), y: today.getFullYear() });

  const emit = (p: Pick, md = mode, d = day, r = rough) =>
    onChange(p === 'today' ? dayKey(today) : p === 'yesterday' ? dayKey(addDays(today, -1)) : p === 'unsure' ? null : md === 'day' ? d : roughKey(r.m, r.y));

  const choose = (p: Pick) => {
    setPick(p);
    emit(p);
  };

  return (
    <View style={{ gap: S(4), alignSelf: 'stretch' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S(2) }}>
        <Chip label="Today" on={pick === 'today'} onPress={() => choose('today')} />
        <Chip label="Yesterday" on={pick === 'yesterday'} onPress={() => choose('yesterday')} />
        <Chip label="Pick a date" on={pick === 'other'} onPress={() => choose('other')} />
        <Chip label="Not sure" on={pick === 'unsure'} onPress={() => choose('unsure')} />
      </View>
      {pick === 'other' ? (
        <>
          <Segment
            value={mode}
            onChange={(m) => {
              setMode(m);
              emit('other', m);
            }}
            options={[
              { id: 'day', label: 'Exact day' },
              { id: 'rough', label: 'Month / year' },
            ]}
          />
          {mode === 'day' ? (
            <MonthCalendar
              value={day}
              onChange={(k) => {
                setDay(k);
                emit('other', 'day', k);
              }}
            />
          ) : (
            <MonthYearPicker
              month={rough.m}
              year={rough.y}
              onChange={(m, y) => {
                const r = { m, y };
                setRough(r);
                emit('other', 'rough', day, r);
              }}
            />
          )}
        </>
      ) : null}
    </View>
  );
}
