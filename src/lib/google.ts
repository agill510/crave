import { useEffect, useState } from 'react';

import { HAS_CLOUD, supabase } from './cloud';
import type { GPlace } from './gmap';

export { cityOf, cuisineOf, priceOf, snapOf, todayHours, type GPlace } from './gmap';

/**
 * Google Places (New), through the Supabase edge function "places" (supabase/functions/places).
 * The Google key never ships in the app. Everything is saved with the place when it's picked
 * (first photo, rating, hours, phone, website), so opening the app never calls Google.
 * EXPO_PUBLIC_PLACES_MOCK=1 swaps in fake results for offline testing.
 */
const MOCK = process.env.EXPO_PUBLIC_PLACES_MOCK === '1';
export const HAS_GOOGLE = MOCK || (HAS_CLOUD && process.env.EXPO_PUBLIC_PLACES !== '0');

export type Suggestion = { id: string; main: string; secondary: string };
export type GPhoto = { uri: string; by: string | null; byUri: string | null };
export type GDetails = { place: GPlace; photos: GPhoto[]; inline?: string | null; logo?: string | null };

async function call<T>(body: Record<string, unknown>): Promise<T> {
  if (MOCK) return mock(body) as T;
  if (!supabase) throw new Error('No cloud');
  const { data, error } = await supabase.functions.invoke('places', { body });
  if (error) {
    // Pull the function's own message out of the response ("Sign in first", Google's error...).
    const ctx = (error as { context?: Response }).context;
    let msg = error.message;
    try {
      if (ctx && typeof ctx.json === 'function') {
        const j = await ctx.clone().json();
        msg = `${ctx.status}: ${j?.error ?? j?.message ?? j?.msg ?? JSON.stringify(j)}`;
      } else if (ctx && 'status' in ctx) msg = `${ctx.status}: ${msg}`;
    } catch {
      if (ctx?.status) msg = `${ctx.status}: ${msg}`;
    }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export const newSession = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export async function autocomplete(input: string, sessionToken: string, near?: { lat: number; lng: number } | null) {
  const r = await call<{ suggestions: Suggestion[] }>({ action: 'autocomplete', input, sessionToken, ...(near ?? {}) });
  return r.suggestions;
}

// In-memory only (cleared when the app closes): saves repeat calls while browsing.
const detailCache = new Map<string, Promise<GDetails>>();
export function details(id: string, sessionToken?: string, photos = 4, inline = false, logo = false): Promise<GDetails> {
  if (inline || logo) return call<GDetails>({ action: 'details', id, sessionToken, photos, inline, logo });
  const hit = detailCache.get(id);
  if (hit) return hit;
  const p = call<GDetails>({ action: 'details', id, sessionToken, photos });
  detailCache.set(id, p);
  p.catch(() => detailCache.delete(id));
  return p;
}

/** Live Google details for a saved place (null while loading or without a Google id). */
export function useGoogleDetails(gid?: string | null) {
  const [r, setR] = useState<{ id: string; d: GDetails } | null>(null);
  useEffect(() => {
    if (!gid || !HAS_GOOGLE) return;
    let live = true;
    details(gid).then((d) => live && setR({ id: gid, d }), () => {});
    return () => {
      live = false;
    };
  }, [gid]);
  return gid && r?.id === gid ? r.d : null;
}

// Card covers: one request for every card that asks in the same moment.
const covers = new Map<string, GPhoto | null>();
const waiting = new Map<string, ((p: GPhoto | null) => void)[]>();
let timer: ReturnType<typeof setTimeout> | null = null;
function flush() {
  timer = null;
  const ids = [...waiting.keys()].filter((id) => !covers.has(id));
  const calls = new Map(waiting);
  waiting.clear();
  const done = (id: string, p: GPhoto | null) => {
    covers.set(id, p);
    calls.get(id)?.forEach((f) => f(p));
  };
  if (!ids.length) return;
  call<{ covers: Record<string, GPhoto | null> }>({ action: 'covers', ids })
    .then((r) => ids.forEach((id) => done(id, r.covers[id] ?? null)))
    .catch(() => ids.forEach((id) => calls.get(id)?.forEach((f) => f(null))));
}
export function useCover(gid?: string | null) {
  const [r, setR] = useState<{ id: string; p: GPhoto | null } | null>(null);
  useEffect(() => {
    if (!gid || !HAS_GOOGLE || covers.has(gid)) return;
    let live = true;
    waiting.set(gid, [...(waiting.get(gid) ?? []), (p) => live && setR({ id: gid, p })]);
    timer ??= setTimeout(flush, 60);
    return () => {
      live = false;
    };
  }, [gid]);
  if (!gid) return null;
  return covers.get(gid) ?? (r?.id === gid ? r.p : null);
}

// ---- Fake results for offline testing ----
const FAKE: GPlace[] = [
  { id: 'mock-kumo', displayName: { text: 'Kumo Ramen' }, shortFormattedAddress: '1234 Main St, Milpitas', addressComponents: [{ longText: 'Milpitas', shortText: 'Milpitas', types: ['locality'] }], primaryType: 'ramen_restaurant', priceLevel: 'PRICE_LEVEL_MODERATE', rating: 4.6, userRatingCount: 1287, currentOpeningHours: { openNow: true }, regularOpeningHours: { weekdayDescriptions: ['Monday: 11:00 AM – 9:00 PM', 'Tuesday: 11:00 AM – 9:00 PM', 'Wednesday: 11:00 AM – 9:00 PM', 'Thursday: 11:00 AM – 9:00 PM', 'Friday: 11:00 AM – 10:00 PM', 'Saturday: 11:00 AM – 10:00 PM', 'Sunday: 12:00 – 8:00 PM'] }, googleMapsUri: 'https://maps.google.com/?cid=1', websiteUri: 'https://example.com', nationalPhoneNumber: '(408) 555-0134' },
  { id: 'mock-taq', displayName: { text: 'Taqueria Sol' }, shortFormattedAddress: '88 Fremont Blvd, Fremont', addressComponents: [{ longText: 'Fremont', shortText: 'Fremont', types: ['locality'] }], primaryType: 'mexican_restaurant', priceLevel: 'PRICE_LEVEL_INEXPENSIVE', rating: 4.4, userRatingCount: 602 },
  { id: 'mock-saf', displayName: { text: 'Saffron Table' }, shortFormattedAddress: '5 Mowry Ave, Fremont', addressComponents: [{ longText: 'Fremont', shortText: 'Fremont', types: ['locality'] }], primaryType: 'indian_restaurant', priceLevel: 'PRICE_LEVEL_MODERATE', rating: 4.5, userRatingCount: 940 },
];
const FAKE_PHOTO: Record<string, string> = { 'mock-kumo': 'demo:ramen', 'mock-taq': 'demo:tacos', 'mock-saf': 'demo:biryani' };
const FAKE_GALLERY = ['demo:ramen', 'demo:dumplings', 'demo:galbi', 'demo:biryani', 'demo:tacos'];
function mock(b: Record<string, unknown>) {
  if (b.action === 'autocomplete') {
    const q = String(b.input).toLowerCase();
    return { suggestions: FAKE.filter((p) => p.displayName!.text.toLowerCase().includes(q) || q.length < 3).map((p) => ({ id: p.id, main: p.displayName!.text, secondary: p.shortFormattedAddress ?? '' })) };
  }
  const ph = (id: string): GPhoto => ({ uri: FAKE_PHOTO[id], by: 'A Google user', byUri: null });
  if (b.action === 'details') {
    const p = FAKE.find((x) => x.id === b.id)!;
    return { place: p, photos: FAKE_GALLERY.map((uri) => ({ uri, by: 'A Google user', byUri: null })), inline: b.inline ? FAKE_PHOTO[p.id] : null, logo: b.logo && p.id === 'mock-kumo' ? 'demo:dumplings' : null };
  }
  return { covers: Object.fromEntries((b.ids as string[]).map((id) => [id, FAKE_PHOTO[id] ? ph(id) : null])) };
}
