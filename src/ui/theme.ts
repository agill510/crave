/**
 * Crave visual system: "Bakery window".
 * Warm cream paper, near-black ink, pastel tinted cards, black pill buttons, white-outlined "sticker" food photos.
 * Google Sans throughout: regular for titles (big, not bold), medium for labels and buttons.
 */
export const C = {
  bg: '#FCF2E2',
  /** Bottom of the detail screens' gradient (butter). */
  bg2: '#FBE3B2',
  surface: '#FFF8EE',
  /** Round icon buttons and quiet fields. */
  surface2: '#F6E6CB',
  line: 'rgba(40,28,10,0.08)',
  text: '#1A1714',
  muted: '#6F665C',
  faint: '#ADA192',
  /** Primary action: black pill with cream text. */
  ink: '#1A1714',
  inkText: '#FFF8EE',
  /** Brand accent (stars, dots). */
  volt: '#F0543A',
  voltInk: '#FFF8EE',
  danger: '#C8402C',
  good: '#3E7D4E',
  white: '#FFFFFF',
};

export const F = {
  display: 'GoogleSans_400Regular',
  displayItalic: 'GoogleSans_400Regular_Italic',
  displayMed: 'GoogleSans_500Medium',
  body: 'GoogleSans_400Regular',
  bodyMed: 'GoogleSans_500Medium',
  bodyBold: 'GoogleSans_600SemiBold',
  heavy: 'GoogleSans_700Bold',
};

export const R = { sm: 12, md: 16, lg: 24, pill: 999 };
export const S = (n: number) => n * 4;
/** Side padding of every screen. */
export const PAD = 18;

/** Pastel card tints, cycled through lists (peach, pink, blue, sage, lilac, butter). */
export const TINTS = ['#F5E3C8', '#F6DCD5', '#DCE4F1', '#DFE7D2', '#E7DEEE', '#F6E9BF'];
export const tintAt = (i: number) => TINTS[i % TINTS.length];
export const tintFor = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
};

/** Tag chips: soft fill with a darker text of the same hue. */
export const TAGS = [
  { bg: '#F9D2D7', fg: '#A8414F' },
  { bg: '#F8D9BE', fg: '#9A5428' },
  { bg: '#CFDFF6', fg: '#355D99' },
  { bg: '#D6E8CF', fg: '#3E6B33' },
];
