// What people call a colour of cloth.
import { deltaE, hexLab, type Lab } from './colour-space.ts';

// Words people use for clothes. Greys, whites and blacks are decided by rule below, the rest by the nearest of these.
const NAMES: Record<string, string> = {
  cream: '#f1e4c4',
  oatmeal: '#d6c8b0',
  beige: '#cdb591',
  sand: '#c9ad82',
  stone: '#b5aa97',
  taupe: '#8b7b6c',
  camel: '#b98850',
  tan: '#c08a5a',
  khaki: '#978b64',
  brown: '#6d4a33',
  'dark brown': '#3e2a20',
  rust: '#a4482a',
  terracotta: '#bb6248',
  navy: '#1f2a48',
  'dark navy': '#161c2e',
  'royal blue': '#2348a8',
  blue: '#2f64b4',
  'mid blue': '#5a7ea9',
  'light blue': '#a9c4e0',
  'sky blue': '#7fb4e0',
  indigo: '#32406a',
  'slate blue': '#5b6c86',
  'grey blue': '#8797a8',
  petrol: '#1d4b5a',
  teal: '#1f7f80',
  turquoise: '#3dbcc0',
  'dark green': '#1e3a2b',
  green: '#2f8a4c',
  'bright green': '#3fc45c',
  'emerald green': '#0f9268',
  sage: '#9caa8c',
  mint: '#a9dcc3',
  olive: '#6d6a3b',
  'dark olive': '#43432b',
  lime: '#b4d03c',
  yellow: '#f2d23a',
  'pale yellow': '#f1e59b',
  mustard: '#c7962c',
  orange: '#e9762b',
  peach: '#f3bd9b',
  coral: '#ee7a66',
  red: '#c5252d',
  'bright red': '#e6332f',
  'dark red': '#8a1f26',
  burgundy: '#5c1a28',
  pink: '#ea86a8',
  'light pink': '#f2c6cf',
  'dusty pink': '#c9969a',
  'hot pink': '#e0317f',
  purple: '#6b3f91',
  'dark purple': '#3d2550',
  lilac: '#c3aedb',
  lavender: '#a9a0d2',
  plum: '#6a2f55',
};
const ANCHORS = Object.entries(NAMES).map(([name, hex]) => ({ name, lab: hexLab(hex) }));

export function colourName(colour: string | Lab): string {
  const lab = typeof colour === 'string' ? hexLab(colour) : colour;
  return neutralName(lab) ?? nearestName(lab);
}

/** Black, white or a grey, or nothing when the colour has a hue that people would name. */
function neutralName([L, a, b]: Lab): string | undefined {
  const chroma = Math.hypot(a, b);
  const isWarm = b > 0 && a > -4;
  // the darker a cloth is, the less its slight tint matters; near white the smallest tint is visible
  if (L < 20 && chroma < 5 + L * 0.12) {
    return 'black';
  }
  if (L < 13 && chroma < 9) {
    return 'black';
  }
  if (L >= 86 && chroma < 3.6) {
    return 'white';
  }
  if (L >= 82 && isWarm && chroma < 10) {
    return 'off-white';
  }
  return chroma < greyLimit(L, b) ? greyName(L) : undefined;
}
/** The chroma up to which a colour still counts as grey. */
function greyLimit(L: number, b: number) {
  if (L > 60) {
    return 4.6;
  }
  return L < 32 && b < 2 ? 8 : 5.6;
}
function greyName(L: number) {
  if (L < 38) {
    return 'charcoal';
  }
  if (L < 52) {
    return 'dark grey';
  }
  if (L < 70) {
    return 'grey';
  }
  return L < 86 ? 'light grey' : 'white';
}

function nearestName(lab: Lab) {
  let nearest = ANCHORS[0];
  let nearestDistance = Infinity;
  for (const anchor of ANCHORS) {
    const distance = deltaE(lab, anchor.lab);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = anchor;
    }
  }
  return nearest.name;
}
