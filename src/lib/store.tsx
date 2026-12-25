import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { uid } from './dates';
import { demoState } from './demo';
import { DEMO } from './env';
import { useCloudSync, type Cloud } from './sync';
import type { Dish, Place, State } from './types';

const KEY = 'crave:v1';

const initial: State = { onboarded: false, name: '', places: {}, visits: [], dishes: [] };

export type NewPlace = Omit<Place, 'id' | 'addedAt'>;
export type DishInput = Omit<Dish, 'id' | 'at'> & { id?: string };

type Ctx = {
  state: State;
  ready: boolean;
  set: (fn: (s: State) => State) => void;
  /** Add a place. For a 'been' place, `visit` logs the first meal (a date key, or null for "not sure"). Returns its id. */
  addPlace: (p: NewPlace, visit?: string | null) => string;
  updatePlace: (id: string, patch: Partial<Place>) => void;
  /** Deletes the place with its visits and dishes. */
  removePlace: (id: string) => void;
  /** Log a meal. A to-try place becomes a been place. */
  logVisit: (placeId: string, date: string | null) => void;
  removeVisit: (id: string) => void;
  /** Add a dish, or update it when `id` is given. Adding a dish also marks the place as been. */
  saveDish: (d: DishInput) => void;
  removeDish: (id: string) => void;
  reset: () => void;
  /** Account and cloud sync (Supabase). */
  cloud: Cloud<State>;
};

const StoreCtx = createContext<Ctx | null>(null);

/** Nothing worth keeping yet (fresh install or just past signup): an account's data can replace it without asking. */
const isEmpty = (s: State) => Object.keys(s.places).length === 0;

const markBeen = (s: State, placeId: string): State => {
  const p = s.places[placeId];
  return p && p.status !== 'been' ? { ...s, places: { ...s.places, [placeId]: { ...p, status: 'been' } } } : s;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      let loaded: State | null = null;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) loaded = { ...initial, ...JSON.parse(raw) };
      } catch {}
      if (!loaded && DEMO) loaded = { ...initial, ...demoState() };
      if (loaded) setState(loaded);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 300);
  }, [state, ready]);

  const set = useCallback((fn: (s: State) => State) => setState(fn), []);

  const addPlace = useCallback((p: NewPlace, visit?: string | null) => {
    const id = uid();
    const now = Date.now();
    setState((s) => ({
      ...s,
      places: { ...s.places, [id]: { ...p, name: p.name.trim(), id, addedAt: now } },
      visits: p.status === 'been' && visit !== undefined ? [...s.visits, { id: uid(), placeId: id, date: visit, at: now }] : s.visits,
    }));
    return id;
  }, []);

  const updatePlace = useCallback((id: string, patch: Partial<Place>) => {
    setState((s) => (s.places[id] ? { ...s, places: { ...s.places, [id]: { ...s.places[id], ...patch, id } } } : s));
  }, []);

  const removePlace = useCallback((id: string) => {
    setState((s) => {
      const places = { ...s.places };
      delete places[id];
      return { ...s, places, visits: s.visits.filter((v) => v.placeId !== id), dishes: s.dishes.filter((d) => d.placeId !== id) };
    });
  }, []);

  const logVisit = useCallback((placeId: string, date: string | null) => {
    setState((s) => {
      const s2 = markBeen(s, placeId);
      return { ...s2, visits: [...s2.visits, { id: uid(), placeId, date, at: Date.now() }] };
    });
  }, []);

  const removeVisit = useCallback((id: string) => setState((s) => ({ ...s, visits: s.visits.filter((v) => v.id !== id) })), []);

  const saveDish = useCallback((d: DishInput) => {
    setState((s) => {
      const s2 = markBeen(s, d.placeId);
      const clean = { ...d, name: d.name.trim() };
      if (d.id && s2.dishes.some((x) => x.id === d.id)) return { ...s2, dishes: s2.dishes.map((x) => (x.id === d.id ? { ...x, ...clean, id: x.id } : x)) };
      return { ...s2, dishes: [...s2.dishes, { ...clean, id: uid(), at: Date.now() }] };
    });
  }, []);

  const removeDish = useCallback((id: string) => setState((s) => ({ ...s, dishes: s.dishes.filter((d) => d.id !== id) })), []);

  const reset = useCallback(() => setState(DEMO ? { ...initial, ...demoState() } : initial), []);

  useEffect(() => {
    // Web preview: the page around the phone can ask the app to start over.
    if (!DEMO || typeof window === 'undefined') return;
    const onMsg = (e: MessageEvent) => {
      if (e.data === 'crave:reset') reset();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [reset]);

  const replace = useCallback((s: State) => setState({ ...initial, ...s }), []);
  const cloud = useCloudSync({ app: 'crave', state, ready, replace, isEmpty, onSignOut: reset });

  return (
    <StoreCtx.Provider value={{ state, ready, set, addPlace, updatePlace, removePlace, logVisit, removeVisit, saveDish, removeDish, reset, cloud }}>
      {children}
    </StoreCtx.Provider>
  );
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
};
