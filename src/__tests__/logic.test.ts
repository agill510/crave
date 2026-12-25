import { describe, expect, it } from '@jest/globals';

import { addDays, dayKey } from '../lib/dates';
import { demoState } from '../lib/demo';
import { importCsv, parseWhen, placesCsv } from '../lib/exportCsv';
import { activeYears, cuisinesUsed, lastVisit, placeMeta, sortedPlaces, yearStats } from '../lib/stats';
import type { State } from '../lib/types';

const base = (): State => ({
  onboarded: true,
  name: 'A',
  places: {
    a: { id: 'a', name: 'Saffron', cuisine: 'Indian', area: 'Fremont', price: 2, status: 'been', rating: 4.5, addedAt: 1 },
    b: { id: 'b', name: 'Noodle', cuisine: 'Chinese', area: 'Newark', status: 'been', rating: 3, addedAt: 2 },
    c: { id: 'c', name: 'Orchid', cuisine: 'Thai', status: 'want', notes: 'khao soi', addedAt: 3 },
  },
  visits: [
    { id: 'v1', placeId: 'a', date: '2026-01-05', at: 1 },
    { id: 'v2', placeId: 'a', date: '2026-03-02', at: 2 },
    { id: 'v3', placeId: 'b', date: '2025-12-31', at: 3 },
    { id: 'v4', placeId: 'b', date: '2026-03-10', at: 4 },
    { id: 'v5', placeId: 'a', date: null, at: 5 },
  ],
  dishes: [
    { id: 'd1', placeId: 'a', name: 'Biryani', rating: 5, again: true, at: new Date(2026, 0, 5).getTime() },
    { id: 'd2', placeId: 'b', name: 'Dan dan', rating: 4, at: new Date(2026, 2, 10).getTime() },
  ],
});

describe('year stats', () => {
  const y = yearStats(base(), 2026);
  it('counts visits, distinct places and new places for that year only', () => {
    expect([y.visits, y.places, y.newPlaces]).toEqual([3, 2, 1]);
  });
  it('splits visits by month', () => {
    expect(y.perMonth.slice(0, 3)).toEqual([1, 0, 2]);
  });
  it('ranks regulars, cuisines and the best dish', () => {
    expect(y.topPlaces.map((t) => [t.place.id, t.count])).toEqual([['a', 2], ['b', 1]]);
    expect(y.topCuisines.map((c) => c.name)).toEqual(['Chinese', 'Indian']);
    expect(y.bestDish?.name).toBe('Biryani');
    expect(y.avgRating).toBe(3.8);
  });
  it('lists years with visits, newest first', () => {
    expect(activeYears(base(), new Date(2026, 5, 1))).toEqual([2026, 2025]);
  });
});

describe('places list', () => {
  it('filters by status, search (dish names too) and cuisine, and sorts', () => {
    const s = base();
    expect(sortedPlaces(s, 'been', 'recent').map((p) => p.id)).toEqual(['b', 'a']);
    expect(sortedPlaces(s, 'been', 'rating').map((p) => p.id)).toEqual(['a', 'b']);
    expect(sortedPlaces(s, 'been', 'recent', 'biryani').map((p) => p.id)).toEqual(['a']);
    expect(sortedPlaces(s, 'want', 'recent').map((p) => p.id)).toEqual(['c']);
    expect(sortedPlaces(s, 'been', 'name', '', 'Chinese').map((p) => p.id)).toEqual(['b']);
  });
  it('finds the last dated visit and builds the meta line', () => {
    const s = base();
    expect(lastVisit(s.visits, 'a')).toBe('2026-03-02');
    expect(placeMeta(s.places.a)).toBe('Indian · Fremont · $$');
    expect(cuisinesUsed(Object.values(s.places))).toEqual(['Chinese', 'Indian', 'Thai']);
  });
});

describe('csv', () => {
  it('round-trips places, visits and dishes into an empty app', () => {
    const csv = placesCsv(base());
    const empty: State = { onboarded: true, name: '', places: {}, visits: [], dishes: [] };
    const r = importCsv(empty, csv);
    const places = Object.values(r.state.places);
    expect(places.map((p) => p.name).sort()).toEqual(['Noodle', 'Orchid', 'Saffron']);
    expect(places.find((p) => p.name === 'Orchid')?.status).toBe('want');
    expect(places.find((p) => p.name === 'Saffron')?.price).toBe(2);
    expect(r.state.visits.length).toBe(5);
    expect(r.state.dishes.find((d) => d.name === 'Biryani')).toMatchObject({ rating: 5, again: true });
  });
  it('does not duplicate what is already there', () => {
    const s = base();
    expect(importCsv(s, placesCsv(s)).added).toBe(0);
  });
  it('reads the export date wording back', () => {
    expect(parseWhen('Mar 2, 2026')).toBe('2026-03-02');
    expect(parseWhen('Date unknown')).toBeNull();
    expect(parseWhen('May 2024')).toBe('2024-05');
  });
});

describe('demo', () => {
  it('has been and to-try places with visits and dishes', () => {
    const d = demoState(new Date(2026, 11, 8));
    const ps = Object.values(d.places ?? {});
    expect(ps.filter((p) => p.status === 'been').length).toBe(10);
    expect(ps.filter((p) => p.status === 'want').length).toBe(5);
    expect(d.visits?.some((v) => v.date === dayKey(addDays(new Date(2026, 11, 8), -2)))).toBe(true);
  });
});
