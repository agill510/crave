import { addDays, dayKey, uid } from './dates';
import type { Dish, Place, Price, State, Visit } from './types';

/**
 * Sample places for the preview. Invented names (not real restaurants). Signature dishes use the bundled cut-out photos ("demo:<name>").
 * Row: name, cuisine, area, price, rating (0 = none), visits (days ago), dishes [name, rating, again].
 */
type Row = [string, string, string, Price, number, number[], [string, number, boolean, string?][]];
const BEEN: Row[] = [
  ['Saffron Table', 'Indian', 'Fremont', 2, 4.5, [3, 24, 61, 140], [['Chicken biryani', 5, true, 'biryani'], ['Garlic naan', 4.5, true], ['Paneer tikka', 4, true], ['Mango lassi', 3.5, false]]],
  ['Noodle Lantern', 'Chinese', 'Newark', 1, 4, [9, 47], [['Pork soup dumplings', 4.5, true, 'dumplings'], ['Dan dan noodles', 4, true]]],
  ['Taqueria Sol', 'Mexican', 'Union City', 1, 4.5, [6, 33, 80, 150, 210], [['Al pastor tacos', 5, true, 'tacos'], ['Carne asada burrito', 4, true], ['Horchata', 4, false]]],
  ['Pho Ninety', 'Vietnamese', 'Fremont', 1, 3.5, [15], [['Rare beef pho', 3.5, false], ['Spring rolls', 4, true]]],
  ['Brick & Basil', 'Pizza', 'Newark', 2, 4, [20, 95], [['Margherita', 4.5, true, 'pizza'], ['Hot honey pepperoni', 4, true]]],
  ['Kumo Ramen', 'Japanese', 'Milpitas', 2, 5, [12, 70], [['Tonkotsu ramen', 5, true, 'ramen'], ['Karaage', 4.5, true], ['Gyoza', 3.5, false]]],
  ['Seoul Grill House', 'Korean', 'Santa Clara', 3, 4, [40], [['Galbi', 4.5, true, 'galbi'], ['Kimchi fried rice', 4, true]]],
  ['Mission Peak Coffee', 'Café', 'Fremont', 1, 3.5, [2, 5, 19, 44], [['Oat latte', 4, true], ['Almond croissant', 4.5, true, 'croissant']]],
  ['Olive & Thyme', 'Mediterranean', 'Fremont', 2, 3, [110], [['Lamb shawarma plate', 3, false]]],
  ['Bayside Burger Co.', 'Burgers', 'Newark', 1, 4, [28, 200], [['Double smash burger', 4.5, true, 'burger'], ['Garlic fries', 4, true]]],
];
const WANT: [string, string, string, Price, string][] = [
  ['Thai Orchid Kitchen', 'Thai', 'Fremont', 2, 'Everyone says the khao soi'],
  ['Little Lisbon Bakery', 'Bakery', 'San Jose', 1, 'Pastel de nata'],
  ['Ember Steakhouse', 'Steakhouse', 'San Jose', 4, 'Birthday dinner idea'],
  ['Dosa Corner', 'South Indian', 'Sunnyvale', 1, 'Rec from Priya'],
  ['Sakura Omakase', 'Sushi', 'Palo Alto', 4, ''],
];

export function demoState(now = new Date()): Partial<State> {
  const places: Record<string, Place> = {};
  const visits: Visit[] = [];
  const dishes: Dish[] = [];
  const t = now.getTime();
  BEEN.forEach(([name, cuisine, area, price, rating, days, ds], i) => {
    const id = `demo-${i}`;
    const cover = ds.find((d) => d[3])?.[3];
    places[id] = { id, name, cuisine, area, price, rating: rating || null, status: 'been', photo: cover ? `demo:${cover}` : null, addedAt: t - Math.max(...days) * 864e5 };
    days.forEach((d) => visits.push({ id: uid(), placeId: id, date: dayKey(addDays(now, -d)), at: t - d * 864e5 }));
    ds.forEach(([dn, r, again, ph], j) => dishes.push({ id: uid(), placeId: id, name: dn, rating: r, again, photo: ph ? `demo:${ph}` : null, at: t - days[days.length - 1 - Math.min(j, days.length - 1)] * 864e5 + j }));
  });
  WANT.forEach(([name, cuisine, area, price, notes], i) => {
    const id = `want-${i}`;
    places[id] = { id, name, cuisine, area, price, status: 'want', notes: notes || undefined, addedAt: t - i * 3 * 864e5 };
  });
  return { onboarded: true, name: 'Anmol', places, visits, dishes };
}
