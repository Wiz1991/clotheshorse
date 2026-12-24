// The stylist: does this piece suit this person? Colour, build, age and what they really wear. Pure functions, no I/O.
//
// What the rules rest on, strongest first:
// 1. What the person says ("never", "love") and which colours they preferred next to their own face.
// 2. What they own and wear.
// 3. Eye colour, then skin. People match warmer, darker, stronger colours to dark eyes and blues to light eyes and fair skin
//    (Perrett and Sprengelmeyer 2021; Perrett 2023). "Seasonal colour types" have no such support, so they are not used.
// 4. Proportions, as menswear and womenswear stylists broadly agree on them. Conventions, not laws, so they weigh little.

import { hsl, kindOf, type Outfit, slot, TYPES } from './logic.ts';
import type { Build, Cut, Item, Look, Occasion, Settings, Slot, StyleRule, Tone } from './types.ts';

/* ---------- colour ---------- */
export const TONES: Record<Tone, { name: string; hex: string; warm: -1 | 0 | 1 }> = {
  white: { name: 'White', hex: '#f7f7f5', warm: 0 },
  cream: { name: 'Cream', hex: '#e9e2d0', warm: 1 },
  beige: { name: 'Beige', hex: '#bfa67f', warm: 1 },
  brown: { name: 'Brown', hex: '#54382a', warm: 1 },
  grey: { name: 'Grey', hex: '#8b8f96', warm: -1 },
  charcoal: { name: 'Charcoal', hex: '#3a3c42', warm: 0 },
  black: { name: 'Black', hex: '#1b1b1d', warm: 0 },
  navy: { name: 'Navy', hex: '#232d4b', warm: -1 },
  blue: { name: 'Blue', hex: '#2f5597', warm: -1 },
  sky: { name: 'Light blue', hex: '#a9c0dc', warm: -1 },
  teal: { name: 'Teal', hex: '#1f5a5c', warm: -1 },
  green: { name: 'Green', hex: '#2f4f3c', warm: 0 },
  olive: { name: 'Olive', hex: '#585b3b', warm: 1 },
  yellow: { name: 'Yellow', hex: '#d9b03a', warm: 1 },
  orange: { name: 'Rust', hex: '#a9502a', warm: 1 },
  red: { name: 'Red', hex: '#b3302b', warm: 1 },
  burgundy: { name: 'Burgundy', hex: '#642331', warm: 0 },
  pink: { name: 'Pink', hex: '#dba7ac', warm: 0 },
  purple: { name: 'Purple', hex: '#553a68', warm: -1 },
};
export function toneOf(hex: string): Tone {
  const { h, s, l } = hsl(hex);
  if (l < 0.15 || (l < 0.2 && s < 0.15)) {
    return 'black';
  }
  if (l > 0.93 || (l > 0.88 && s < 0.12)) {
    return 'white';
  }
  if (s < 0.1 || (h > 190 && h < 260 && s < 0.16)) {
    return l < 0.33 ? 'charcoal' : l > 0.9 ? 'white' : 'grey';
  }
  if (h >= 200 && h < 262) {
    return l < 0.32 ? 'navy' : l > 0.66 ? 'sky' : 'blue';
  }
  if (h >= 262 && h < 318) {
    return l > 0.72 ? 'pink' : 'purple';
  }
  if (h >= 150 && h < 200) {
    return l > 0.7 ? 'sky' : h < 165 ? 'green' : 'teal';
  }
  if (h >= 95) {
    return h < 150 ? 'green' : l < 0.34 ? 'burgundy' : l > 0.62 || h < 345 ? 'pink' : 'red';
  }
  if (h >= 50) {
    return l > 0.76 ? 'cream' : s > 0.5 && l > 0.45 ? 'yellow' : l < 0.5 ? 'olive' : 'beige';
  }
  if (h >= 14) {
    return l > 0.76
      ? 'cream'
      : l < 0.33
        ? 'brown'
        : s > 0.52 && h >= 38
          ? 'yellow'
          : s > 0.52
            ? 'orange'
            : l < 0.42
              ? 'brown'
              : 'beige';
  }
  return l < 0.32 ? (s < 0.35 ? 'brown' : 'burgundy') : l > 0.7 ? 'pink' : 'red';
}
type Lab = [number, number, number];
export function lab(hex: string): Lab {
  const n = parseInt((/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#888888').slice(1), 16);
  const c = (v: number) => {
    v /= 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  };
  const r = c(n >> 16);
  const g = c((n >> 8) & 255);
  const b = c(n & 255);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const apart = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The same colour to somebody looking into a wardrobe: navy is not burgundy, off-white is white. */
export const sameColour = (a: string, b: string) => apart(lab(a), lab(b)) < 10;
/** To pick from without a photo. Skin: the ten steps of the open Monk Skin Tone scale. */
export const SKINS = [
  '#f6ede4',
  '#f3e7db',
  '#f7ead0',
  '#eadaba',
  '#d7bd96',
  '#a07e56',
  '#825c43',
  '#604134',
  '#3a312a',
  '#292420',
];
export const HAIRS: [string, string][] = [
  ['Black', '#1d1a19'],
  ['Dark brown', '#3a2a22'],
  ['Brown', '#5c4231'],
  ['Light brown', '#8a6a4c'],
  ['Blond', '#c9a873'],
  ['Red', '#8e4526'],
  ['Grey', '#8f8f8f'],
  ['White', '#dcdad6'],
];
export const EYES: [string, string][] = [
  ['Dark brown', '#3b2418'],
  ['Brown', '#6a4326'],
  ['Hazel', '#7d6a3a'],
  ['Green', '#66794f'],
  ['Blue', '#5f83a6'],
  ['Grey', '#7f8a92'],
];
export const nearest = <T>(hex: string, all: T[], of: (x: T) => string): T => {
  const c = lab(hex);
  return [...all].sort((a, b) => apart(lab(of(a)), c) - apart(lab(of(b)), c))[0];
};
/** Fair, medium or deep. Angle of lightness against yellow, the usual measure; three steps, because a phone photo is no better than that. */
export const depthOf = (skin: string): 'fair' | 'medium' | 'deep' => {
  const [L, , b] = lab(skin);
  const ita = (Math.atan2(L - 50, b) * 180) / Math.PI;
  return ita > 55 ? 'fair' : ita > 5 ? 'medium' : 'deep';
};
export const eyesOf = (eyes: string): 'dark' | 'light' => (lab(eyes)[0] < 38 ? 'dark' : 'light');
/** How strongly hair and skin differ in lightness. */
export const contrastOf = (l: Look): 'low' | 'medium' | 'high' | undefined => {
  if (!l.skin || !l.hair || l.bald) {
    return;
  }
  const d = Math.abs(lab(l.skin)[0] - lab(l.hair)[0]);
  return d < 24 ? 'low' : d < 48 ? 'medium' : 'high';
};

/* ---------- build ---------- */
export interface Shape {
  tall?: 'short' | 'average' | 'tall';
  build?: Build;
  legs?: 'short' | 'average' | 'long';
  line?: 'v' | 'straight' | 'hourglass' | 'hips';
}
/** Only what the numbers clearly say. Anything near the middle is called average. */
export function shapeOf(s: Pick<Settings, 'body' | 'look' | 'dept'>): Shape {
  const b = s.body ?? {};
  const H = b.height;
  const out: Shape = {};
  const [lo, hi] = s.dept === 'women' ? [160, 173] : s.dept === 'men' ? [171, 186] : [165, 181];
  if (H) {
    out.tall = H < lo ? 'short' : H > hi ? 'tall' : 'average';
  }
  if (H && b.inseam) {
    const r = b.inseam / H;
    out.legs = r < 0.435 ? 'short' : r > 0.487 ? 'long' : 'average';
  }
  if (H && b.waist) {
    const w = b.waist / H;
    const drop = b.chest ? b.chest - b.waist : 0;
    out.build =
      w > 0.57
        ? 'full'
        : w > 0.505
          ? 'broad'
          : drop >= 20 && b.chest! / H > 0.545
            ? 'athletic'
            : w < 0.435
              ? 'slim'
              : 'average';
  }
  if (b.chest && b.waist && b.hip) {
    const v = b.chest - b.hip;
    const w = Math.min(b.chest, b.hip) - b.waist;
    out.line =
      w >= 20 && Math.abs(v) < 8
        ? 'hourglass'
        : v >= 4 && b.chest - b.waist >= 16
          ? 'v'
          : v <= -8
            ? 'hips'
            : 'straight';
  }
  // measurements say more than a photo, and the person more than both
  if (s.look?.build && !(out.build && s.look.src?.build === 'photo')) {
    out.build = s.look.build;
  }
  return out;
}

/* ---------- the person ---------- */
export interface Person {
  look: Look;
  shape: Shape;
  dept: Settings['dept'];
  age?: number;
  near: Map<Tone, number>;
  low: Map<Tone, number>;
  kinds: Map<string, number>;
  own: number;
  bottoms: number;
  tops: number;
  loud: number;
}
const nearFace = (i: Pick<Item, 'type'>) =>
  ['top', 'mid', 'outer', 'full'].includes(slot(i)) || i.type === 'scarf';
const people = new WeakMap<Item[], WeakMap<Settings, Person>>();
/** Everything the rules need, worked out once per state. */
export function person(items: Item[], s: Settings, year = new Date().getFullYear()): Person {
  const had = people.get(items)?.get(s);
  if (had) {
    return had;
  }
  const look = s.look ?? {};
  const own = items.filter(i => !i.home && !i.sport && slot(i) !== 'base');
  const near = new Map<Tone, number>();
  const low = new Map<Tone, number>();
  const kinds = new Map<string, number>();
  const add = <K>(m: Map<K, number>, k: K, n: number) => m.set(k, (m.get(k) ?? 0) + n);
  for (const i of own) {
    const n = 1 + Math.min(40, i.total || 0) / 10;
    const t = toneOf(i.hex);
    add(kinds, i.type, n);
    if (nearFace(i)) {
      add(near, t, n);
    }
    if (slot(i) === 'bottom') {
      add(low, t, n);
    }
  }
  const p: Person = {
    look,
    shape: look.derived?.shape ?? shapeOf(s),
    dept: s.dept,
    ...(look.derived
      ? look.derived.age && { age: look.derived.age }
      : look.born && { age: year - look.born }),
    near,
    low,
    kinds,
    own: own.length,
    bottoms: own.filter(i => slot(i) === 'bottom').length,
    tops: own.filter(nearFace).length,
    loud: own.length
      ? own.filter(i => LOUD.has(toneOf(i.hex)) && nearFace(i)).length / own.length
      : 0,
  };
  if (!people.has(items)) {
    people.set(items, new WeakMap());
  }
  people.get(items)!.set(s, p);
  return p;
}
const LOUD = new Set<Tone>(['yellow', 'orange', 'red', 'pink', 'purple']);
const PALE = new Set<Tone>(['white', 'cream', 'yellow', 'pink', 'sky']);
/** How much is known, for saying what would help most. */
export const missing = (p: Person) =>
  [
    !p.look.eyes || !p.look.skin ? ('colouring' as const) : null,
    !p.shape.build ? ('build' as const) : null,
    !p.look.born ? ('age' as const) : null,
  ].filter(x => !!x);

/* ---------- judging a piece ---------- */
export interface Note {
  k: 'you' | 'colour' | 'build' | 'age' | 'habit';
  v: number;
  text: string;
}
export interface Verdict {
  v: number;
  notes: Note[];
  no?: string;
} // v: about -2 to 2; no: why it must not be suggested
export const cutOf = (i: Item): Cut | undefined =>
  /\bskinny\b/i.test(i.name)
    ? 'slim'
    : (i.art?.cut ??
      (/\b(slim|tapered)\b/i.test(i.name)
        ? 'slim'
        : /\b(wide|relaxed|baggy|loose|barrel)\b/i.test(i.name)
          ? 'wide'
          : /\bstraight\b/i.test(i.name)
            ? 'straight'
            : undefined));
export const matches = (r: StyleRule, i: Item) =>
  (!r.slot || r.slot === slot(i)) &&
  (!r.type || r.type === i.type) &&
  (!r.tone || r.tone === toneOf(i.hex)) &&
  (!r.cut || r.cut === cutOf(i)) &&
  (!r.pattern || r.pattern === i.pattern) &&
  !!(r.slot || r.type || r.tone || r.cut || r.pattern);
const SAY: Partial<Record<Slot, string>> = {
  bottom: 'trousers',
  top: 'tops',
  mid: 'jumpers',
  outer: 'coats',
  shoes: 'shoes',
  full: 'dresses',
  extra: 'accessories',
};
const CUTS: Record<Cut, string> = { slim: 'slim', straight: 'straight', wide: 'wide' };
/** "White trousers", "Slim jeans", "Hoodies". */
export function ruleName(r: Omit<StyleRule, 'id' | 'at' | 'say'>): string {
  const PLURAL = /(s|ops)$/i;
  const noun = r.type
    ? TYPES[r.type].label.toLowerCase().replace(/^t-shirt/, 'T-shirt')
    : r.slot
      ? (SAY[r.slot] ?? '')
      : '';
  const many = !noun || PLURAL.test(noun) ? noun : noun + 's';
  const t = [
    r.tone && TONES[r.tone].name.toLowerCase(),
    r.cut && CUTS[r.cut],
    r.pattern &&
      {
        plain: 'plain',
        stripe: 'striped',
        check: 'checked',
        print: 'printed',
        colourblock: 'colour-block',
      }[r.pattern],
    many,
  ]
    .filter(Boolean)
    .join(' ');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}
/** Colours next to the face, or anywhere if the person has an opinion about them. */
function colour(i: Item, p: Person): Note[] {
  const t = toneOf(i.hex);
  const T = TONES[t];
  const name = T.name;
  const out: Note[] = [];
  const said = p.look.tones?.[t];
  if (!nearFace(i)) {
    return out;
  }
  if (said !== undefined && Math.abs(said) > 0.15) {
    return [
      {
        k: 'colour',
        v: said * 1.1,
        text: said > 0 ? `You like ${name.toLowerCase()}` : `You don’t like ${name.toLowerCase()}`,
      },
    ];
  }
  const { eyes, skin } = p.look;
  const { s, l } = hsl(i.hex);
  const strong = s > 0.25 && l > 0.12 && l < 0.85;
  if (eyes) {
    const dark = eyesOf(eyes) === 'dark';
    const fit = dark
      ? (T.warm === 1 && t !== 'cream' ? 0.3 : 0) + (l < 0.4 ? 0.15 : l > 0.8 ? -0.1 : 0)
      : ['navy', 'blue', 'sky', 'teal'].includes(t)
        ? 0.45
        : T.warm === 1 && strong
          ? -0.25
          : 0;
    if (fit) {
      out.push({
        k: 'colour',
        v: fit,
        text:
          fit > 0
            ? `${name} works with ${dark ? 'dark' : 'light'} eyes`
            : `${name} works less with ${dark ? 'dark' : 'light'} eyes`,
      });
    }
  }
  if (skin) {
    const d = depthOf(skin);
    const near = apart(lab(i.hex), lab(skin));
    if (near < 17) {
      out.push({ k: 'colour', v: -0.7, text: `${name} is too close to your skin colour` });
    } else if (d === 'fair' && ['navy', 'blue', 'sky'].includes(t)) {
      out.push({ k: 'colour', v: 0.2, text: `${name} works with fair skin` });
    } else if (d !== 'fair' && ['orange', 'red', 'burgundy', 'brown'].includes(t)) {
      out.push({ k: 'colour', v: 0.25, text: `${name} works with your skin colour` });
    } else if (d === 'deep' && ['white', 'cream', 'sky', 'yellow'].includes(t)) {
      out.push({ k: 'colour', v: 0.25, text: `${name} stands out on your skin colour` });
    }
  }
  if (
    contrastOf(p.look) === 'low' &&
    (t === 'black' || t === 'white') &&
    ['top', 'mid'].includes(slot(i))
  ) {
    out.push({ k: 'colour', v: -0.2, text: `${name} is strong next to your soft colouring` });
  }
  return out;
}
const CLINGY = new Set(['rib', 'satin']);
const THICK = new Set(['cable', 'waffle', 'cord', 'melange', 'fleece', 'denim', 'twill', 'knit']);
function build(i: Item, p: Person): Note[] {
  const { tall, build: b, legs } = p.shape;
  const k = slot(i);
  const cut = cutOf(i);
  const out: Note[] = [];
  const n = (v: number, text: string) => {
    out.push({ k: 'build', v, text });
  };
  if (k === 'bottom' && cut && !['shorts', 'skirt', 'leggings'].includes(i.type)) {
    if (b === 'slim') {
      n(
        cut === 'slim' ? -0.35 : 0.3,
        cut === 'slim'
          ? 'Slim legs make a slim build look thinner'
          : `${cut === 'wide' ? 'A wide' : 'A straight'} leg adds shape to a slim build`,
      );
    } else if (b === 'athletic' || b === 'broad' || p.shape.line === 'v') {
      n(
        cut === 'slim' ? -0.3 : 0.3,
        cut === 'slim'
          ? 'Slim legs look top-heavy with broad shoulders'
          : `${cut === 'wide' ? 'A wide' : 'A straight'} leg balances your shoulders`,
      );
    } else if (b === 'full') {
      n(
        cut === 'straight' ? 0.35 : -0.3,
        cut === 'straight'
          ? 'A straight leg gives a clean line'
          : cut === 'slim'
            ? 'Slim legs cling'
            : 'Wide legs add bulk',
      );
    }
    if (tall === 'short' && cut === 'wide') {
      n(-0.35, 'Wide legs shorten you');
    } else if (tall === 'tall' && cut === 'wide') {
      n(0.15, 'You have the height for a wide leg');
    } else if ((tall === 'short' || legs === 'short') && cut !== 'wide' && hsl(i.hex).l < 0.35) {
      n(0.15, 'Dark, narrow legs look longer');
    }
  }
  if (k === 'outer' || i.type === 'blazer') {
    const long = i.type === 'coat' || /\b(long|thigh|trench|overcoat|parka)\b/i.test(i.name);
    const short =
      /\b(short|cropped|bomber|trucker|harrington)\b/i.test(i.name) || i.type === 'jacket';
    if (long && (tall === 'short' || legs === 'short')) {
      n(-0.35, 'A long coat shortens your legs');
    } else if (short && (tall === 'short' || legs === 'short')) {
      n(0.3, 'A short jacket makes your legs look longer');
    } else if (long && tall === 'tall') {
      n(0.25, 'You have the height for a long coat');
    }
  }
  if (['top', 'mid', 'full'].includes(k)) {
    if (b === 'slim' && THICK.has(i.texture) && k === 'mid') {
      n(0.3, 'Thicker cloth adds shape to a slim build');
    }
    if ((b === 'full' || b === 'broad') && CLINGY.has(i.texture)) {
      n(-0.35, 'Clingy cloth shows every line');
    }
    if (b === 'full' && i.type === 'overshirt') {
      n(0.3, 'An open layer makes a long line');
    }
    if (b === 'athletic' && ['tee', 'knit', 'polo', 'roll'].includes(i.type)) {
      n(0.15, 'Simple tops show your shape');
    }
    if (b === 'slim' && i.type === 'roll' && tall === 'tall') {
      n(-0.1, 'A tight roll neck makes you look longer');
    }
  }
  return out;
}
/** How old a piece reads: -1 teenage, 1 middle-aged. A convention of its time, so mild, and never applied to smart occasions. */
const REGISTER: Partial<Record<Item['type'], number>> = {
  hoodie: -0.45,
  sweats: -0.6,
  cap: -0.35,
  tee: -0.15,
  jeans: -0.1,
  sneaker: -0.15,
  polo: 0.2,
  cardigan: 0.3,
  blazer: 0.5,
  gilet: 0.65,
  loafer: 0.3,
  chinos: 0.25,
  trousers: 0.15,
  coat: 0.15,
  heel: 0.1,
};
export function registerOf(i: Item) {
  const t = toneOf(i.hex);
  return Math.max(
    -1,
    Math.min(
      1,
      (REGISTER[i.type] ?? 0) +
        (i.pattern === 'print' ? -0.45 : i.pattern === 'check' ? 0.15 : 0) +
        (['chinos', 'coat'].includes(i.type) && (t === 'beige' || t === 'cream') ? 0.3 : 0) +
        (cutOf(i) === 'wide' ? -0.2 : 0) +
        (/\b(tweed|quilted|boat|deck|trench|waxed)\b/i.test(i.name) ? 0.3 : 0) +
        (/\b(graphic|logo|cargo|varsity)\b/i.test(i.name) ? -0.3 : 0),
    ),
  );
}
/** The age to dress for: the real one, moved a little by how the person comes across. */
export const dressAge = (p: Person) =>
  p.age === undefined
    ? undefined
    : p.look.seems === 'younger'
      ? p.age - Math.min(5, p.age * 0.15)
      : p.look.seems === 'older'
        ? p.age + 4
        : p.age;
function age(i: Item, p: Person): Note[] {
  const a = dressAge(p);
  const r = registerOf(i);
  if (a === undefined) {
    return [];
  }
  if (a < 33 && r > 0.4) {
    return [
      {
        k: 'age',
        v: -Math.min(0.9, (r - 0.4) * (a < 27 ? 2.4 : 1.6) + 0.2),
        text: 'Looks older than you',
      },
    ];
  }
  if (a >= 21 && r < -0.55) {
    return [
      {
        k: 'age',
        v: a > 30 ? -0.6 : p.look.seems === 'younger' ? -0.45 : -0.2,
        text:
          p.look.seems === 'younger' ? 'Makes you look younger still' : 'Looks younger than you',
      },
    ];
  }
  return [];
}
/** What the wardrobe says. Only once there is enough of it to say anything. */
function habit(i: Item, p: Person): Note[] {
  const k = slot(i);
  const t = toneOf(i.hex);
  const name = TONES[t].name.toLowerCase();
  const notes: Note[] = [];
  if (k === 'bottom' && p.bottoms >= 3) {
    const sum = [...p.low.values()].reduce((a, x) => a + x, 0);
    const have = (p.low.get(t) ?? 0) / sum;
    if (!have && (PALE.has(t) || LOUD.has(t))) {
      notes.push({ k: 'habit', v: -0.9, text: `You own no ${name} ${SAY.bottom}` });
    } else {
      notes.push(
        have > 0.2
          ? { k: 'habit', v: 0.25, text: `You wear ${name} ${SAY.bottom} a lot` }
          : {
              k: 'habit',
              v: have ? 0.1 : -0.2,
              text: have ? `You wear ${name} ${SAY.bottom}` : `You own no ${name} ${SAY.bottom}`,
            },
      );
    }
  }
  if (nearFace(i) && p.tops >= 5) {
    const sum = [...p.near.values()].reduce((a, x) => a + x, 0);
    const have = (p.near.get(t) ?? 0) / sum;
    if (!have && LOUD.has(t) && p.loud < 0.06) {
      notes.push({ k: 'habit', v: -0.6, text: `You own nothing in ${name}` });
    } else if (have > 0.15) {
      notes.push({ k: 'habit', v: 0.25, text: `You wear ${name} a lot` });
    } else if (!have) {
      notes.push({ k: 'habit', v: -0.1, text: `You own nothing in ${name}` });
    }
  }
  if (p.own >= 12) {
    const n = p.kinds.get(i.type) ?? 0;
    if (
      !n &&
      [
        'blazer',
        'gilet',
        'cardigan',
        'roll',
        'heel',
        'skirt',
        'dress',
        'jumpsuit',
        'cap',
        'sandal',
      ].includes(i.type)
    ) {
      notes.push({ k: 'habit', v: -0.35, text: `You own no ${kindOf(i)}` });
    }
  }
  if (i.pattern === 'print' && p.own >= 10) {
    notes.push({ k: 'habit', v: -0.3, text: 'You wear almost no prints' });
  }
  return notes;
}
/** Judge one piece for one person. `owned`: a piece they already have is never refused for being unusual, only ranked. */
export function judge(i: Item, p: Person, o: { owned?: boolean; smart?: boolean } = {}): Verdict {
  const rules = (p.look.rules ?? []).filter(r => matches(r, i));
  const never = rules.find(r => r.say === 'never');
  const love = rules.find(r => r.say === 'love');
  const notes: Note[] = [];
  if (never && !(love && narrow(love) > narrow(never))) {
    return {
      v: -2,
      notes: [{ k: 'you', v: -2, text: `You said no to ${ruleName(never).toLowerCase()}` }],
      no: `You said no to ${ruleName(never).toLowerCase()}`,
    };
  }
  if (love) {
    notes.push({ k: 'you', v: 0.8, text: `You like ${ruleName(love).toLowerCase()}` });
  }
  notes.push(...colour(i, p), ...build(i, p), ...(o.smart ? [] : age(i, p)));
  if (!o.owned) {
    notes.push(...habit(i, p).filter(n => !love || n.v > 0));
  }
  const v = Math.max(
    -2,
    Math.min(
      2,
      notes.reduce((a, n) => a + n.v, 0),
    ),
  );
  const no = !o.owned && v <= WORSE ? [...notes].sort((a, b) => a.v - b.v)[0].text : undefined; // on balance it does not suit, so it is not suggested
  return { v, notes: notes.sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), ...(no && { no }) };
}
const WORSE = -0.3;
const narrow = (r: StyleRule) => +!!r.slot + +!!r.type * 2 + +!!r.tone + +!!r.cut + +!!r.pattern;
/** The reasons worth showing for something that was picked: the best ones, each about something else. That it is like what they already wear is no reason to buy it. */
export const whyNotes = (v: Verdict, n = 2) =>
  v.notes
    .filter(
      (x, k, a) => x.v > 0 && x.k !== 'habit' && a.findIndex(y => y.k === x.k && y.v > 0) === k,
    )
    .slice(0, n)
    .map(x => x.text);

/* ---------- judging an outfit ---------- */
const suits = new WeakMap<Person, WeakMap<Item, number>>();
/** What the person adds to the value of an owned piece in an outfit. Small next to weather and occasion. */
export function suit(i: Item, p: Person): number {
  let m = suits.get(p);
  if (!m) {
    suits.set(p, (m = new WeakMap()));
  }
  let v = m.get(i);
  if (v === undefined) {
    m.set(i, (v = judge(i, p, { owned: true, smart: true }).v * 0.5));
  }
  return v;
}
/** The whole look: does it read too old or too young, and does it cut a short person in half? */
export function together(o: Outfit, p: Person, occ: Occasion): number {
  let v = 0;
  const a = dressAge(p);
  const all = [o.outer, o.mid, o.top, o.full, o.bottom, o.shoes].filter((x): x is Item => !!x);
  if (a !== undefined && occ !== 'smart' && occ !== 'sporty' && all.length) {
    const r = all.reduce((x, i) => x + registerOf(i), 0) / all.length;
    if (a < 33 && r > 0.2) {
      v -= Math.min(1, (r - 0.2) * 3.5);
    }
    if (a >= 21 && r < -0.3) {
      v -= Math.min(0.8, (-0.3 - r) * (p.look.seems === 'younger' ? 4 : 2));
    }
  }
  // the colour next to the face says more than all the others: one to avoid is only worn when little else is clean
  const face = o.mid ?? o.full ?? o.top;
  if (face) {
    const c = colour(face, p).reduce((x, n) => x + n.v, 0);
    v += c < 0 ? c * 1.6 : c * 0.4;
  }
  const u = o.mid ?? o.top;
  if (u && o.bottom && (p.shape.tall === 'short' || p.shape.legs === 'short')) {
    const d = Math.abs(hsl(u.hex).l - hsl(o.bottom.hex).l);
    if (d > 0.55) {
      v -= 0.25;
    } else if (d < 0.3 && d > 0.07) {
      v += 0.15;
    }
  }
  return v;
}

/* ---------- ideas in this person's colours and cut ---------- */
const PALETTE: Partial<Record<Slot, Tone[]>> = {
  top: ['white', 'navy', 'black', 'charcoal', 'sky', 'cream', 'olive', 'burgundy', 'brown'],
  mid: [
    'navy',
    'charcoal',
    'grey',
    'green',
    'burgundy',
    'cream',
    'brown',
    'olive',
    'black',
    'teal',
    'blue',
    'orange',
  ],
  outer: ['navy', 'black', 'charcoal', 'olive', 'brown', 'beige'],
  bottom: ['navy', 'black', 'charcoal', 'olive', 'brown', 'grey', 'beige'],
  shoes: ['black', 'brown', 'white'],
};
const NAMED: Partial<Record<Tone, string>> = { orange: 'Rust', green: 'Forest', sky: 'Pale blue' };
/** The same idea, in the colour and cut that suit best. Kept as it is unless something is clearly better. */
export function tailored(i: Item, p: Person): Item {
  if (
    ['jeans', 'dress', 'skirt', 'jumpsuit', 'sneaker'].includes(i.type) ||
    i.texture === 'linen' ||
    i.texture === 'satin'
  ) {
    return recut(i, p);
  }
  const own = recut(i, p);
  const at = toneOf(own.hex);
  const list = (PALETTE[slot(i)] ?? []).filter(
    t => t !== at && !(i.texture === 'oxford' && !['white', 'sky'].includes(t)),
  );
  const as = (t: Tone): Item => ({
    ...own,
    hex: TONES[t].hex,
    colour: NAMED[t] ?? TONES[t].name,
    ...(own.art && { art: { ...own.art, color: TONES[t].hex } }),
  });
  let best = own;
  let v = judge(own, p);
  for (const t of list) {
    const x = as(t);
    const w = judge(x, p);
    if (!w.no && (v.no ? true : w.v > v.v + 0.3)) {
      best = x;
      v = w;
    }
  }
  return best;
}
function recut(i: Item, p: Person): Item {
  const cut = cutOf(i);
  if (slot(i) !== 'bottom' || !cut || !i.art) {
    return i;
  }
  const as = (c: Cut): Item => ({
    ...i,
    name: /\b(tapered|slim|straight|wide|pleated)\b/i.test(i.name)
      ? i.name.replace(
          /\b(tapered|slim|straight|wide)\b/i,
          c === 'slim' ? 'Tapered' : c === 'wide' ? 'Wide' : 'Straight',
        )
      : i.name,
    art: { ...i.art!, cut: c },
  });
  let best = i;
  let v = judge(i, p).v;
  for (const c of ['straight', 'slim', 'wide'] as Cut[]) {
    if (c !== cut) {
      const x = as(c);
      const w = judge(x, p).v;
      if (w > v + 0.3) {
        best = x;
        v = w;
      }
    }
  }
  return best;
}
/** What to look for and what to leave, in a few words each. For the profile, so a wrong conclusion can be seen and corrected. */
export function guide(p: Person): { yes: string[]; no: string[]; best: Tone[]; worst: Tone[] } {
  const { tall, build: b, legs, line } = p.shape;
  const yes: string[] = [];
  const no: string[] = [];
  const a = dressAge(p);
  const shortish = tall === 'short' || legs === 'short';
  if (b === 'slim') {
    yes.push('Straight or wide trousers', 'Thick knits, layers');
    no.push('Skinny jeans');
  } else if (b === 'athletic' || b === 'broad' || line === 'v') {
    yes.push('Straight trousers', 'Room in the thigh');
    no.push('Skinny jeans');
    if (b === 'broad') {
      no.push('Clingy tops');
    }
  } else if (b === 'full') {
    yes.push('Straight trousers', 'Open layers');
    no.push('Clingy tops', 'Wide trousers');
  }
  if (shortish) {
    yes.push('Short jackets', 'Top and trousers close in colour');
    no.push('Long coats', 'Turn-ups');
  } else if (tall === 'tall') {
    yes.push('Long coats');
  }
  if (a !== undefined && a < 33) {
    yes.push('Simple, current shapes');
    no.push('Padded gilets', 'Blazer with chinos');
    if (p.look.seems === 'younger') {
      no.push('Hoodie with sweatpants', 'Loud prints');
    }
  }
  const rank = (Object.keys(TONES) as Tone[])
    .map(t => ({
      t,
      v:
        colour({ type: 'knit', hex: TONES[t].hex, name: '', texture: 'knit' } as Item, p).reduce(
          (x, n) => x + n.v,
          0,
        ) +
        ((p.look.rules ?? []).some(r => r.say === 'never' && r.tone === t && !r.slot && !r.type)
          ? -2
          : 0),
    }))
    .sort((x, y) => y.v - x.v);
  const uniq = (x: string[]) => [...new Set(x)].slice(0, 5);
  return {
    yes: uniq(yes),
    no: uniq(no.filter(x => !yes.includes(x))),
    best: rank
      .filter(x => x.v > 0.2)
      .slice(0, 6)
      .map(x => x.t),
    worst: rank
      .filter(x => x.v < -0.22)
      .slice(-5)
      .map(x => x.t),
  };
}
