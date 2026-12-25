/** What Crave keeps from Google for a place. */
export type GSnap = {
  rating?: number;
  count?: number;
  hours?: string[];
  phone?: string;
  website?: string;
  address?: string;
  /** Google photo links for the place page's carousel (up to 10). */
  photos?: string[];
  /** The restaurant's own logo from its website, as a small data URI. */
  logo?: string | null;
  /** True when the place's cover photo came from Google (so the carousel doesn't show it twice). */
  cover?: boolean;
  at: number;
};

/** $ to $$$$. */
export type Price = 1 | 2 | 3 | 4;

/** A restaurant, café, food truck... anywhere you eat. Picked from Google search or typed by hand. */
export type Place = {
  id: string;
  name: string;
  cuisine?: string;
  /** Neighbourhood or city, e.g. "Fremont". Also used for the maps search. */
  area?: string;
  price?: Price | null;
  /** Small JPEG data URI. */
  photo?: string | null;
  /** Google place id, when picked from search. */
  gid?: string | null;
  /** Google details saved when the place was picked (or last refreshed), so opening the app makes no Google calls. */
  g?: GSnap | null;
  /** 'been' once you've eaten there; 'want' while it's on your to-try list. */
  status: 'been' | 'want';
  /** Your overall rating, 0.5 to 5 in half steps. */
  rating?: number | null;
  /** Your notes, or for a to-try place, why it's on the list ("Priya swears by the biryani"). */
  notes?: string;
  addedAt: number;
};

/** One meal there. A place you've been to three times has three visits. */
export type Visit = {
  id: string;
  placeId: string;
  /** YYYY-MM-DD, YYYY-MM, YYYY, --MM, or null when you don't remember. */
  date: string | null;
  at: number;
};

/** One dish at one place. */
export type Dish = {
  id: string;
  placeId: string;
  name: string;
  rating?: number | null;
  photo?: string | null;
  note?: string;
  /** Would you order it again? */
  again?: boolean;
  at: number;
};

/** What you told Crave about how you eat, at sign-up (editable in You). */
export type Taste = {
  age?: number | null;
  /** Where you eat out most, e.g. "Fremont". */
  city?: string;
  diet?: string[];
  cuisines?: string[];
  often?: string | null;
  budget?: Price | null;
  spice?: string | null;
};

export type State = {
  onboarded: boolean;
  name: string;
  /** Profile photo as a small JPEG data URI. */
  photo?: string | null;
  taste?: Taste;
  places: Record<string, Place>;
  visits: Visit[];
  dishes: Dish[];
};
