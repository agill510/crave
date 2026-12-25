import { createContext, useContext } from 'react';

export type Tab = 'places' | 'dishes' | 'stats' | 'you';

export type Nav = {
  tab: Tab;
  go: (t: Tab) => void;
  /** Open a place's sheet over whatever tab is showing. */
  openPlace: (id: string, start?: 'visit') => void;
  /** Open the add-a-place form. */
  addPlace: (status?: 'been' | 'want') => void;
};

export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside NavCtx');
  return n;
};
