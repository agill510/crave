import type { GSnap, Price } from './types';

/** Google Places (New) place, as the edge function returns it. */
export type GPlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  addressComponents?: { longText: string; shortText: string; types: string[] }[];
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  priceLevel?: string;
  rating?: number;
  userRatingCount?: number;
  currentOpeningHours?: { openNow?: boolean };
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  googleMapsUri?: string;
  websiteUri?: string;
  nationalPhoneNumber?: string;
};
/** The parts of Google's details Crave saves with a place. */
export function snapOf(p: GPlace): GSnap {
  return { rating: p.rating, count: p.userRatingCount, hours: p.regularOpeningHours?.weekdayDescriptions, phone: p.nationalPhoneNumber, website: p.websiteUri, address: p.shortFormattedAddress ?? p.formattedAddress, at: Date.now() };
}

// ---- Mapping Google's data onto Crave's own fields (the user can edit them after) ----

export function cityOf(p: GPlace): string | undefined {
  const c = p.addressComponents ?? [];
  const find = (t: string) => c.find((x) => x.types.includes(t))?.longText;
  return find('locality') ?? find('postal_town') ?? find('sublocality') ?? find('administrative_area_level_2');
}

const TYPE_NAMES: Record<string, string> = { cafe: 'Café', coffee_shop: 'Coffee', bakery: 'Bakery', bar: 'Bar', pub: 'Bar', ice_cream_shop: 'Dessert', dessert_shop: 'Dessert', fast_food_restaurant: 'Fast food', meal_takeaway: 'Takeout', brunch_restaurant: 'Brunch', breakfast_restaurant: 'Breakfast', sandwich_shop: 'Sandwiches', pizza_restaurant: 'Pizza', hamburger_restaurant: 'Burgers', steak_house: 'Steakhouse', barbecue_restaurant: 'BBQ', sushi_restaurant: 'Sushi', ramen_restaurant: 'Ramen', seafood_restaurant: 'Seafood', vegan_restaurant: 'Vegan', vegetarian_restaurant: 'Vegetarian' };
export function cuisineOf(p: GPlace): string | undefined {
  const t = p.primaryType ?? '';
  if (TYPE_NAMES[t]) return TYPE_NAMES[t];
  const m = t.match(/^(.+)_restaurant$/);
  if (m) return m[1].split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  return undefined;
}

const PRICES: Record<string, Price> = { PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4 };
export const priceOf = (p: GPlace): Price | null => PRICES[p.priceLevel ?? ''] ?? null;

/** Today's line from Google's weekday hours ("Monday: 11 AM – 9 PM" → "11 AM – 9 PM"). */
export function todayHours(lines?: string[], now = new Date()): string | null {
  if (!lines?.length) return null;
  const idx = (now.getDay() + 6) % 7; // Google lists Monday first
  return lines[idx]?.replace(/^[^:]+:\s*/, '') ?? null;
}

