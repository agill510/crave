// Crave: Google Places (New) proxy. The Google key lives only here, as the secret GOOGLE_PLACES_KEY.
// Deploy in the Supabase dashboard: Edge Functions > Deploy a new function > Via editor, replace index.ts
// with this file, name it "places". The function checks sign-in itself (only signed-in users get answers),
// so the dashboard's "Verify JWT" setting can be on or off.
// Secret: Edge Functions > Secrets > GOOGLE_PLACES_KEY.
//
// Actions (POST JSON):
//   { action: "autocomplete", input, sessionToken, lat?, lng?, kind? }  -> { suggestions: [{ id, main, secondary }] }
//        kind "venue" (Lineup) searches any place (arenas, theatres, clubs, parks); default is food places (Crave).
//   { action: "details", id, sessionToken?, photos?, inline?, logo? }
//        -> { place: {...}, photos: [{ uri, by }] (up to 10), inline?: first photo as a data URI, logo?: website logo as a data URI }
//   { action: "covers", ids: string[] }                          -> { covers: { [id]: { uri, by } | null } }
// The first photo is saved with the place when it's picked (inline). Hours and ratings are fetched fresh.

const KEY = Deno.env.get('GOOGLE_PLACES_KEY') ?? '';
const API = 'https://places.googleapis.com/v1';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const FOOD_TYPES = ['restaurant', 'cafe', 'bakery', 'bar', 'meal_takeaway'];
const DETAIL_FIELDS = [
  'id', 'displayName', 'formattedAddress', 'shortFormattedAddress', 'addressComponents', 'location',
  'primaryType', 'primaryTypeDisplayName', 'priceLevel', 'rating', 'userRatingCount',
  'currentOpeningHours.openNow', 'regularOpeningHours.weekdayDescriptions',
  'googleMapsUri', 'websiteUri', 'nationalPhoneNumber', 'photos',
].join(',');

type Photo = { name: string; authorAttributions?: { displayName?: string; uri?: string }[] };

async function google(path: string, init: RequestInit & { fields?: string } = {}) {
  const headers: Record<string, string> = { 'X-Goog-Api-Key': KEY, 'Content-Type': 'application/json' };
  if (init.fields) headers['X-Goog-FieldMask'] = init.fields;
  const res = await fetch(`${API}/${path}`, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error?.message ?? `Google ${res.status}`);
  return body;
}

async function photoUri(p: Photo, width: number) {
  try {
    const r = await google(`${p.name}/media?maxWidthPx=${width}&skipHttpRedirect=true`, { method: 'GET' });
    const a = p.authorAttributions?.[0];
    return { uri: r.photoUri as string, by: a?.displayName ?? null, byUri: a?.uri ?? null };
  } catch {
    return null;
  }
}

// Only signed-in studio users: ask Supabase Auth who the caller's token belongs to.
async function signedIn(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const base = Deno.env.get('SUPABASE_URL');
  if (!auth.startsWith('Bearer ') || !base) return false;
  const r = await fetch(`${base}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
  return r.ok;
}

// The photo itself, as a small data URI the app saves with the place.
async function photoData(p: Photo, width: number) {
  try {
    const r = await fetch(`${API}/${p.name}/media?maxWidthPx=${width}&key=${KEY}`);
    if (!r.ok) return null;
    const bytes = new Uint8Array(await r.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:${r.headers.get('content-type') ?? 'image/jpeg'};base64,${btoa(bin)}`;
  } catch {
    return null;
  }
}

// The restaurant's own logo, from its website (apple-touch-icon / icon links), as a small data URI.
const PLATFORMS = /(toasttab|toast\.site|square\.site|squareup|clover|menu11|doordash|ubereats|grubhub|yelp|facebook|instagram|linktr\.ee|google|wix|godaddysites|business\.site|order\.online|chownow|popmenu|menufy|beyondmenu|seamless)/i;
async function asDataUri(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CraveLogo/1.0)' } });
    const type = r.headers.get('content-type') ?? '';
    if (!r.ok || !type.startsWith('image/')) return null;
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (bytes.length < 200 || bytes.length > 150_000) return null;
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:${type.split(';')[0]};base64,${btoa(bin)}`;
  } catch {
    return null;
  }
}
async function logoOf(site?: string) {
  if (!site) return null;
  let origin: URL;
  try {
    origin = new URL(site);
  } catch {
    return null;
  }
  if (PLATFORMS.test(origin.hostname)) return null;
  const found: { href: string; score: number }[] = [];
  try {
    const r = await fetch(origin.origin, { signal: AbortSignal.timeout(4000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CraveLogo/1.0)' } });
    const html = (await r.text()).slice(0, 300_000);
    for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
      const rel = /rel=["']?([^"'>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? '';
      const href = /href=["']?([^"'\s>]+)/i.exec(tag)?.[1];
      if (!href || !rel.includes('icon')) continue;
      const size = Number(/sizes=["']?(\d+)/i.exec(tag)?.[1] ?? 0);
      const score = (rel.includes('apple-touch') ? 1000 : 0) + (href.endsWith('.svg') ? 600 : 0) + size;
      found.push({ href: new URL(href, r.url || origin.origin).toString(), score });
    }
  } catch {
    // Site didn't answer: try the usual spots below.
  }
  const tries = [...found.sort((a, b) => b.score - a.score).map((f) => f.href).slice(0, 3), `${origin.origin}/apple-touch-icon.png`, `https://www.google.com/s2/favicons?domain=${origin.hostname}&sz=128`];
  for (const u of [...new Set(tries)]) {
    const d = await asDataUri(u);
    if (d) return d;
  }
  return null;
}

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.slice(0, max) : '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!KEY) {
    console.error('places: GOOGLE_PLACES_KEY secret is missing');
    return json({ error: 'GOOGLE_PLACES_KEY is not set' }, 500);
  }
  if (!(await signedIn(req))) {
    console.error('places: caller is not signed in');
    return json({ error: 'Sign in first' }, 401);
  }
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return json({ error: 'Bad JSON' }, 400);
  }
  try {
    if (b.action === 'autocomplete') {
      const input = clean(b.input, 120).trim();
      if (input.length < 2) return json({ suggestions: [] });
      const body: Record<string, unknown> = {
        input,
        includedPrimaryTypes: b.kind === 'venue' ? undefined : FOOD_TYPES,
        sessionToken: clean(b.sessionToken, 64) || undefined,
      };
      if (typeof b.lat === 'number' && typeof b.lng === 'number')
        body.locationBias = { circle: { center: { latitude: b.lat, longitude: b.lng }, radius: 50000 } };
      const r = await google('places:autocomplete', { method: 'POST', body: JSON.stringify(body) });
      const suggestions = (r.suggestions ?? [])
        .map((s: any) => s.placePrediction)
        .filter(Boolean)
        .slice(0, 6)
        .map((p: any) => ({ id: p.placeId, main: p.structuredFormat?.mainText?.text ?? p.text?.text ?? '', secondary: p.structuredFormat?.secondaryText?.text ?? '' }));
      return json({ suggestions });
    }

    if (b.action === 'details') {
      const id = clean(b.id, 300);
      if (!/^[\w-]+$/.test(id)) return json({ error: 'Bad id' }, 400);
      const token = clean(b.sessionToken, 64);
      const place = await google(`places/${id}${token ? `?sessionToken=${encodeURIComponent(token)}` : ''}`, { method: 'GET', fields: DETAIL_FIELDS });
      const n = Math.max(0, Math.min(10, Number(b.photos ?? 4) || 0));
      const list = (place.photos ?? []) as Photo[];
      const [photos, inline] = await Promise.all([
        Promise.all(list.slice(0, n).map((p) => photoUri(p, 1200))).then((x) => x.filter(Boolean)),
        b.inline && list[0] ? photoData(list[0], 480) : null,
      ]);
      const logo = b.logo ? await logoOf(place.websiteUri) : null;
      delete place.photos;
      return json({ place, photos, inline, logo });
    }

    if (b.action === 'covers') {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map((x) => clean(x, 300)).filter((x) => /^[\w-]+$/.test(x)).slice(0, 40);
      const out: Record<string, unknown> = {};
      await Promise.all(
        ids.map(async (id) => {
          try {
            const p = await google(`places/${id}`, { method: 'GET', fields: 'photos' });
            const first = (p.photos ?? [])[0] as Photo | undefined;
            out[id] = first ? await photoUri(first, 600) : null;
          } catch {
            out[id] = null;
          }
        }),
      );
      return json({ covers: out });
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    console.error('places error:', e instanceof Error ? e.message : e);
    return json({ error: e instanceof Error ? e.message : 'Google error' }, 502);
  }
});
