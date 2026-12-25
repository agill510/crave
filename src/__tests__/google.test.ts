import { expect, test } from '@jest/globals';

import { cityOf, cuisineOf, priceOf, todayHours, type GPlace } from '../lib/gmap';

const p: GPlace = {
  id: 'x',
  addressComponents: [
    { longText: 'Alameda County', shortText: 'Alameda County', types: ['administrative_area_level_2'] },
    { longText: 'Fremont', shortText: 'Fremont', types: ['locality', 'political'] },
  ],
  primaryType: 'indian_restaurant',
  priceLevel: 'PRICE_LEVEL_EXPENSIVE',
  regularOpeningHours: { weekdayDescriptions: ['Monday: 11 AM – 9 PM', 'Tuesday: Closed', 'Wednesday: 1', 'Thursday: 2', 'Friday: 3', 'Saturday: 4', 'Sunday: 12 – 8 PM'] },
};

test('maps Google fields onto Crave fields', () => {
  expect(cityOf(p)).toBe('Fremont');
  expect(cuisineOf(p)).toBe('Indian');
  expect(cuisineOf({ id: 'y', primaryType: 'coffee_shop' })).toBe('Coffee');
  expect(cuisineOf({ id: 'y', primaryType: 'south_indian_restaurant' })).toBe('South Indian');
  expect(cuisineOf({ id: 'y', primaryType: 'restaurant' })).toBeUndefined();
  expect(priceOf(p)).toBe(3);
  expect(priceOf({ id: 'y' })).toBeNull();
});

test('today’s hours line, Monday first', () => {
  expect(todayHours(p.regularOpeningHours?.weekdayDescriptions, new Date(2026, 11, 7))).toBe('11 AM – 9 PM'); // a Monday
  expect(todayHours(p.regularOpeningHours?.weekdayDescriptions, new Date(2026, 11, 13))).toBe('12 – 8 PM'); // a Sunday
  expect(todayHours(undefined)).toBeNull();
});
