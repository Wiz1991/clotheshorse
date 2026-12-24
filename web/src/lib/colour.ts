// Colours as people say them: a family for filtering, and a swatch for a typed colour name.
import { hsl } from '../../../shared/logic.ts';
export const FAMILIES = [
  ['Black', '#1b1c20'],
  ['Grey', '#8d9096'],
  ['White', '#f7f6f1'],
  ['Beige', '#d9c9a9'],
  ['Brown', '#6b4a34'],
  ['Navy', '#25315c'],
  ['Blue', '#5b8cc4'],
  ['Green', '#5f7350'],
  ['Yellow', '#e3b93c'],
  ['Orange', '#d9772f'],
  ['Red', '#a9252f'],
  ['Pink', '#e3a3b1'],
  ['Purple', '#75558f'],
] as const;
export type Family = (typeof FAMILIES)[number][0];
export function family(hex: string): Family {
  const { h, s, l } = hsl(hex);
  if (l < 0.1 || (l < 0.17 && s < 0.3)) {
    return 'Black';
  }
  if (l > 0.94 || (l > 0.88 && s < 0.35)) {
    return 'White';
  }
  if (s < 0.1) {
    return 'Grey';
  }
  if (h < 14 || h >= 342) {
    return l > 0.68 ? 'Pink' : s < 0.3 && l < 0.4 ? 'Brown' : 'Red';
  }
  if (h < 46) {
    return l < 0.42 ? 'Brown' : s > 0.6 && l < 0.68 ? (h < 40 ? 'Orange' : 'Yellow') : 'Beige';
  }
  if (h < 70) {
    return s > 0.45 ? 'Yellow' : l > 0.6 ? 'Beige' : 'Green';
  }
  if (h < 186) {
    return 'Green';
  }
  if (h < 256) {
    return l < 0.33 ? 'Navy' : s < 0.14 ? 'Grey' : 'Blue';
  }
  if (h < 318) {
    return 'Purple';
  }
  return l > 0.5 ? 'Pink' : 'Red';
}
const NAMES: Record<string, string> = {
  'off-white': '#f3f2ee',
  'off white': '#f3f2ee',
  white: '#fafafa',
  ecru: '#efede6',
  ivory: '#f4efe2',
  cream: '#f1e8d3',
  oatmeal: '#d6cbb6',
  beige: '#d9c9a9',
  sand: '#d3bf9c',
  stone: '#cbc4b4',
  taupe: '#a3937f',
  camel: '#c19a63',
  tan: '#c49a6c',
  khaki: '#a59a72',
  'light grey': '#c9cbce',
  'dark grey': '#4a4c52',
  'grey marl': '#a4a7ab',
  grey: '#8d9096',
  gray: '#8d9096',
  charcoal: '#3b3d42',
  anthracite: '#33353a',
  black: '#1b1c20',
  'light brown': '#a07a55',
  'dark brown': '#46301f',
  brown: '#6b4a34',
  chocolate: '#46301f',
  cognac: '#9a5a2b',
  rust: '#a6502a',
  navy: '#26304f',
  'light blue': '#a9c0dc',
  'sky blue': '#a9c0dc',
  'dark blue': '#26375e',
  indigo: '#2f3b63',
  denim: '#46618c',
  blue: '#3f6fae',
  teal: '#2f6b6b',
  turquoise: '#45a6a3',
  mint: '#b5d8c5',
  sage: '#a3ae95',
  olive: '#6a6b3f',
  moss: '#5b6247',
  'dark green': '#2a4634',
  'forest green': '#2a4634',
  green: '#3f7a52',
  yellow: '#e3b93c',
  mustard: '#c4922c',
  orange: '#d9772f',
  coral: '#e8806a',
  terracotta: '#b5603f',
  red: '#b3262f',
  burgundy: '#6d2430',
  wine: '#6d2430',
  bordeaux: '#6d2430',
  pink: '#e3a3b1',
  rose: '#cf8c98',
  fuchsia: '#c33a7e',
  lilac: '#bba6d0',
  lavender: '#bba6d0',
  purple: '#75558f',
  aubergine: '#43293f',
  silver: '#c0c2c6',
  gold: '#c8a24a',
};
const BY_LENGTH = Object.keys(NAMES).sort((a, b) => b.length - a.length);
/** The swatch for a typed colour: "Ecru and navy" gives ecru, because the main colour is said first. */
export function hexOf(name: string): string | null {
  const t = name.toLowerCase();
  let at = Infinity;
  let hit: string | null = null;
  for (const k of BY_LENGTH) {
    const x = t.search(new RegExp(`(^|[^a-z])${k}([^a-z]|$)`));
    if (x >= 0 && x < at) {
      at = x;
      hit = NAMES[k];
    }
  }
  return hit;
}
