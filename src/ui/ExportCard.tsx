import { useState } from 'react';
import { View } from 'react-native';

import { pickTextFile, saveFile, stamp } from '../lib/backup';
import { importCsv, placesCsv } from '../lib/exportCsv';
import { useStore } from '../lib/store';
import { Btn, Card, T } from './kit';
import { C, S } from './theme';

/** Export every place, visit and dish as a CSV (Numbers, Excel, Google Sheets), or add places from one. */
export function ExportCard() {
  const { state, set } = useStore();
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const count = Object.keys(state.places).length;

  const exp = async () => {
    setMsg(null);
    try {
      if (await saveFile(`crave-places-${stamp()}.csv`, placesCsv(state), 'text/csv', 'public.comma-separated-values-text', 'Your Crave places')) {
        setMsg({ text: 'Exported. It opens in Numbers, Excel or Google Sheets.' });
      }
    } catch {
      setMsg({ text: 'Couldn’t export. Try again.', bad: true });
    }
  };

  const imp = async () => {
    setMsg(null);
    try {
      const text = await pickTextFile(['text/csv', 'text/comma-separated-values', 'public.comma-separated-values-text']);
      if (text == null) return;
      const r = importCsv(state, text);
      if (!r.added) {
        setMsg({ text: r.skipped ? 'No places found. Use a CSV exported from Crave.' : 'Those places are already here.', bad: !!r.skipped });
        return;
      }
      set((cur) => importCsv(cur, text).state);
      setMsg({ text: `Added ${r.added} ${r.added === 1 ? 'entry' : 'entries'}.` });
    } catch {
      setMsg({ text: 'Couldn’t read that file.', bad: true });
    }
  };

  return (
    <Card style={{ gap: S(3) }}>
      <T v="h3">Spreadsheet</T>
      <T v="label">Export a .csv of every place (ratings, visit dates, notes) and every dish, or import one to add places. Photos stay in the app.</T>
      <View style={{ flexDirection: 'row', gap: S(2) }}>
        <Btn label="Export .csv" icon="download-outline" small onPress={exp} disabled={count === 0} style={{ flex: 1 }} />
        <Btn label="Import .csv" icon="push-outline" kind="ghost" small onPress={imp} style={{ flex: 1 }} />
      </View>
      {msg ? <T v="small" color={msg.bad ? C.danger : C.good}>{msg.text}</T> : null}
    </Card>
  );
}
