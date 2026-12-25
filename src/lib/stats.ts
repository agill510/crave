import { sortKey } from './dates';
import type { Dish, Place, State, Visit } from './types';

/** True for any date in that year, including year-only and month-and-year dates. */
export const inYearKey = (k: string | null, year: number) => !!k && (k === String(year) || k.startsWith(`${year}-`));

const newestFirst = (a: Visit, b: Visit) => sortKey(b.date).localeCompare(sortKey(a.date)) || b.at - a.at;

/** A place's visits, newest first. */
export const visitsOf = (visits: Visit[], placeId: string) => visits.filter((v) => v.placeId === placeId).sort(newestFirst);

/** The date of the most recent visit with a known date, or null. */
export const lastVisit = (visits: Visit[], placeId: string) => visitsOf(visits, placeId).find((v) => v.date && !v.date.startsWith('--'))?.date ?? null;

/** Dishes at a place, best first (unrated last). */
export const dishesOf = (dishes: Dish[], placeId: string) => dishes.filter((d) => d.placeId === placeId).sort(byDishRank);

export const byDishRank = (a: Dish, b: Dish) => (b.rating ?? 0) - (a.rating ?? 0) || b.at - a.at;

export type PlaceSort = 'recent' | 'rating' | 'google' | 'visits' | 'added' | 'name';

/** Places with a status, sorted for the Places tab. Recent = last visit (been) or when added (to try). */
export function sortedPlaces(s: State, status: Place['status'], sort: PlaceSort, q = '', cuisine: string | null = null) {
  const needle = q.trim().toLowerCase();
  const list = Object.values(s.places).filter(
    (p) =>
      p.status === status &&
      (!cuisine || p.cuisine === cuisine) &&
      (!needle || [p.name, p.cuisine, p.area, p.notes, ...s.dishes.filter((d) => d.placeId === p.id).map((d) => d.name)].some((x) => x?.toLowerCase().includes(needle)))
  );
  const last = new Map(list.map((p) => [p.id, sortKey(lastVisit(s.visits, p.id))]));
  const visits = new Map<string, number>();
  for (const v of s.visits) visits.set(v.placeId, (visits.get(v.placeId) ?? 0) + 1);
  return list.sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name);
    if (sort === 'google') return (b.g?.rating ?? 0) - (a.g?.rating ?? 0) || a.name.localeCompare(b.name);
    if (sort === 'visits') return (visits.get(b.id) ?? 0) - (visits.get(a.id) ?? 0) || a.name.localeCompare(b.name);
    if (sort === 'added') return b.addedAt - a.addedAt;
    return (last.get(b.id) ?? '').localeCompare(last.get(a.id) ?? '') || b.addedAt - a.addedAt;
  });
}

/** Cuisines in use, most places first. */
export function cuisinesUsed(places: Place[]) {
  const m = new Map<string, number>();
  for (const p of places) if (p.cuisine) m.set(p.cuisine, (m.get(p.cuisine) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
}

/** Years with any dated visit (or any dish rated), newest first. Always includes this year. */
export function activeYears(s: State, now = new Date()) {
  const ys = new Set<number>([now.getFullYear()]);
  for (const v of s.visits) if (v.date && !v.date.startsWith('--')) ys.add(Number(v.date.slice(0, 4)));
  return [...ys].sort((a, b) => b - a);
}

export type YearStats = {
  year: number;
  visits: number;
  /** Distinct places eaten at that year. */
  places: number;
  /** Places whose first known visit was that year. */
  newPlaces: number;
  dishes: number;
  avgRating: number | null;
  perMonth: number[];
  topCuisines: { name: string; count: number }[];
  topPlaces: { place: Place; count: number }[];
  bestDish: Dish | null;
  topArea: string | null;
};

const top = (m: Map<string, number>, n: number) =>
  [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));

export function yearStats(s: State, year: number): YearStats {
  const vs = s.visits.filter((v) => inYearKey(v.date, year) && s.places[v.placeId]);
  const perMonth = Array(12).fill(0);
  const count = new Map<string, number>();
  for (const v of vs) {
    if (v.date && v.date.length >= 7) perMonth[Number(v.date.slice(5, 7)) - 1]++;
    count.set(v.placeId, (count.get(v.placeId) ?? 0) + 1);
  }
  const ids = [...count.keys()];
  const places = ids.map((id) => s.places[id]);

  const firstYear = (id: string) => {
    const ks = s.visits.filter((v) => v.placeId === id && v.date && !v.date.startsWith('--')).map((v) => v.date!.slice(0, 4));
    return ks.length ? Math.min(...ks.map(Number)) : null;
  };

  const cuisines = new Map<string, number>();
  const areas = new Map<string, number>();
  for (const p of places) {
    if (p.cuisine) cuisines.set(p.cuisine, (cuisines.get(p.cuisine) ?? 0) + 1);
    if (p.area) areas.set(p.area, (areas.get(p.area) ?? 0) + (count.get(p.id) ?? 0));
  }

  const rated = places.filter((p) => p.rating);
  const yearDishes = s.dishes.filter((d) => new Date(d.at).getFullYear() === year && s.places[d.placeId]);
  const bestDish = [...yearDishes].filter((d) => d.rating).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.photo ? 1 : 0) - (a.photo ? 1 : 0) || b.at - a.at)[0] ?? null;

  return {
    year,
    visits: vs.length,
    places: ids.length,
    newPlaces: ids.filter((id) => firstYear(id) === year).length,
    dishes: yearDishes.length,
    avgRating: rated.length ? Math.round((rated.reduce((a, p) => a + (p.rating ?? 0), 0) / rated.length) * 10) / 10 : null,
    perMonth,
    topCuisines: top(cuisines, 5),
    topPlaces: [...count.entries()]
      .sort((a, b) => b[1] - a[1] || s.places[a[0]].name.localeCompare(s.places[b[0]].name))
      .slice(0, 5)
      .map(([id, c]) => ({ place: s.places[id], count: c })),
    bestDish,
    topArea: top(areas, 1)[0]?.name ?? null,
  };
}

export const priceLabel = (p?: number | null) => (p ? '$'.repeat(p) : null);

/** "Thai · Fremont · $$" */
export const placeMeta = (p: Place) => [p.cuisine, p.area, priceLabel(p.price)].filter(Boolean).join(' · ');
