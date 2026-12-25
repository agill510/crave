import { MON, MONTHS, niceDay, sortKey, uid } from './dates';
import type { Place, Price, State } from './types';

const cell = (v: string | number | boolean | undefined | null) => {
  const t = v == null ? '' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v);
  return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/** "Nov 30, 2026" for exact days; otherwise the app's own wording ("May 2026", "Date unknown"). */
const when = (k: string | null) => (k && k.length === 10 ? `${MON[Number(k.slice(5, 7)) - 1]} ${Number(k.slice(8))}, ${k.slice(0, 4)}` : niceDay(k));

const HEAD = ['Type', 'Place', 'Cuisine', 'Area', 'Price', 'Status', 'Rating', 'Dates visited', 'Dish', 'Order again', 'Notes'];

/** One row per place (with every visit date), then one row per dish, as a spreadsheet-friendly CSV. */
export function placesCsv(s: State): string {
  const places = Object.values(s.places).sort((a, b) => a.status.localeCompare(b.status) || a.name.localeCompare(b.name));
  const rows: (string | number | boolean | undefined | null)[][] = [HEAD];
  for (const p of places) {
    const dates = s.visits
      .filter((v) => v.placeId === p.id)
      .sort((a, b) => sortKey(b.date).localeCompare(sortKey(a.date)) || b.at - a.at)
      .map((v) => when(v.date))
      .join('; ');
    rows.push(['Place', p.name, p.cuisine, p.area, p.price ? '$'.repeat(p.price) : '', p.status === 'been' ? 'Been' : 'To try', p.rating, dates, '', '', p.notes]);
  }
  for (const p of places)
    for (const d of s.dishes.filter((x) => x.placeId === p.id).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)))
      rows.push(['Dish', p.name, p.cuisine, p.area, '', '', d.rating, '', d.name, d.again, d.note]);
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Split CSV text into rows of cells (handles quotes, doubled quotes, CRLF and a BOM). */
export function parseRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const monthIdx = (name: string) => MONTHS.findIndex((m) => m.toLowerCase().startsWith(name.slice(0, 3).toLowerCase()));
const p2 = (n: number) => String(n).padStart(2, '0');

/** Turn the export's wording back into the app's date keys. Also takes YYYY-MM-DD as typed. */
export function parseWhen(raw: string): string | null {
  const s = raw.trim();
  if (!s || (/unknown$/i.test(s) && !/,\s*year unknown/i.test(s))) return null;
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(s) || /^\d{4}$/.test(s)) return s;
  let m = s.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (m && monthIdx(m[1]) >= 0) return `${m[3]}-${p2(monthIdx(m[1]) + 1)}-${p2(Number(m[2]))}`;
  m = s.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (m && monthIdx(m[1]) >= 0) return `${m[2]}-${p2(monthIdx(m[1]) + 1)}`;
  m = s.match(/^Sometime in (\d{4})$/i);
  if (m) return m[1];
  m = s.match(/^([A-Za-z]+),\s*year unknown$/i);
  if (m && monthIdx(m[1]) >= 0) return `--${p2(monthIdx(m[1]) + 1)}`;
  return null;
}

const keyOf = (name: string, area?: string) => `${name.trim().toLowerCase()}|${(area ?? '').trim().toLowerCase()}`;
const rate = (v: string) => {
  const n = Number(v);
  return n >= 0.5 && n <= 5 ? Math.round(n * 2) / 2 : null;
};

/** Add the places, visits and dishes in an exported CSV (nothing is removed; places match on name and area). */
export function importCsv(s: State, text: string, now = Date.now()): { state: State; added: number; skipped: number } {
  const rows = parseRows(text);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const [cType, cPlace, cCuisine, cArea, cPrice, cStatus, cRate, cDates, cDish, cAgain, cNotes] = HEAD.map((h) => head.indexOf(h.toLowerCase()));
  const next: State = { ...s, places: { ...s.places }, visits: [...s.visits], dishes: [...s.dishes] };
  const byKey = new Map(Object.values(next.places).map((p) => [keyOf(p.name, p.area), p.id]));
  let added = 0;
  let skipped = 0;
  let at = now;
  const get = (r: string[], c: number) => (c >= 0 ? (r[c] ?? '').trim() : '');

  const ensure = (r: string[], status: Place['status']): string | null => {
    const name = get(r, cPlace);
    if (!name) return null;
    const area = get(r, cArea) || undefined;
    const k = keyOf(name, area);
    let id = byKey.get(k);
    if (!id) {
      id = uid();
      const price = get(r, cPrice).length;
      const p: Place = { id, name, area, cuisine: get(r, cCuisine) || undefined, price: price >= 1 && price <= 4 ? (price as Price) : null, status, addedAt: at-- };
      next.places[id] = p;
      byKey.set(k, id);
      added++;
    }
    return id;
  };

  for (const r of rows) {
    const type = get(r, cType).toLowerCase();
    const rowStatus: Place['status'] = type !== 'dish' && get(r, cStatus).toLowerCase().startsWith('to') ? 'want' : 'been';
    const id = ensure(r, rowStatus);
    if (!id) { skipped++; continue; }
    const p = next.places[id];
    if (type === 'dish') {
      const name = get(r, cDish);
      if (!name) { skipped++; continue; }
      if (next.dishes.some((d) => d.placeId === id && d.name.toLowerCase() === name.toLowerCase())) continue;
      const again = get(r, cAgain).toLowerCase();
      next.dishes.push({ id: uid(), placeId: id, name, rating: rate(get(r, cRate)), again: again === 'yes' ? true : again === 'no' ? false : undefined, note: get(r, cNotes) || undefined, at: at-- });
      if (p.status !== 'been') next.places[id] = { ...p, status: 'been' };
      added++;
    } else {
      next.places[id] = { ...p, status: p.status === 'been' || rowStatus === 'been' ? 'been' : 'want', rating: p.rating ?? rate(get(r, cRate)), notes: p.notes ?? (get(r, cNotes) || undefined) };
      for (const raw of get(r, cDates).split(';').map((x) => x.trim()).filter(Boolean)) {
        const date = parseWhen(raw);
        if (next.visits.some((v) => v.placeId === id && v.date === date)) continue;
        next.visits.push({ id: uid(), placeId: id, date, at: at-- });
        added++;
      }
    }
  }
  return { state: next, added, skipped };
}
