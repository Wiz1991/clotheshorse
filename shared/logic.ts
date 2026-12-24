// Wardrobe rules: laundry, outfits, trips, gaps, fit. Pure functions, no I/O, used by both server and web.

import { labelSaysDyeRuns } from './care-rules.ts';
import { clash, visibleColours } from './colour-harmony.ts';
import {
  judge,
  type Person,
  person,
  sameColour,
  suit,
  tailored,
  together,
  whyNotes,
} from './stylist.ts';
import type {
  After,
  Body,
  Care,
  GarmentFit,
  GarmentType,
  Item,
  Occasion,
  Outing,
  Plan,
  Rates,
  Settings,
  Slot,
  State,
  Trip,
  TripSky,
  Wearing,
  WearLog,
  Weather,
} from './types.ts';
import { heatOf, tumbles } from './washing.ts';
export const HOUR = 36e5,
  DAY = 864e5;
type TypeInfo = { slot: Slot; label: string; after: After; clo: number; dry: number; f: number };
// Wears before a wash, warmth (clo), hours to dry on an indoor rack, dressiness 1-5.
// Wear limits sit between cleaning-industry advice and what UK adults report doing (WRAP 2022). Drying times are cautious estimates.
export const TYPES: Record<GarmentType, TypeInfo> = {
  tee: { slot: 'top', label: 'T-shirt', after: 'laundry', clo: 0.09, dry: 12, f: 2 },
  shirt: { slot: 'top', label: 'Shirt', after: 'laundry', clo: 0.22, dry: 20, f: 3.6 },
  polo: { slot: 'top', label: 'Polo', after: 'laundry', clo: 0.14, dry: 14, f: 2.8 },
  roll: { slot: 'top', label: 'Roll neck', after: 'worn', clo: 0.26, dry: 24, f: 3.6 },
  knit: { slot: 'mid', label: 'Jumper', after: 'worn', clo: 0.32, dry: 30, f: 3 },
  cardigan: { slot: 'mid', label: 'Cardigan', after: 'worn', clo: 0.3, dry: 30, f: 3 },
  hoodie: { slot: 'mid', label: 'Hoodie', after: 'worn', clo: 0.34, dry: 36, f: 1.6 },
  overshirt: { slot: 'mid', label: 'Overshirt', after: 'worn', clo: 0.3, dry: 24, f: 2.8 },
  blazer: { slot: 'mid', label: 'Blazer', after: 'wardrobe', clo: 0.36, dry: 24, f: 4.2 },
  gilet: { slot: 'mid', label: 'Gilet', after: 'wardrobe', clo: 0.24, dry: 24, f: 2.4 },
  coat: { slot: 'outer', label: 'Coat', after: 'wardrobe', clo: 0.62, dry: 48, f: 3.8 },
  jacket: { slot: 'outer', label: 'Jacket', after: 'wardrobe', clo: 0.42, dry: 36, f: 2.6 },
  shell: { slot: 'outer', label: 'Rain jacket', after: 'wardrobe', clo: 0.34, dry: 12, f: 2.2 },
  jeans: { slot: 'bottom', label: 'Jeans', after: 'worn', clo: 0.24, dry: 36, f: 2.6 },
  chinos: { slot: 'bottom', label: 'Chinos', after: 'worn', clo: 0.22, dry: 24, f: 3 },
  trousers: { slot: 'bottom', label: 'Trousers', after: 'worn', clo: 0.26, dry: 24, f: 4 },
  sweats: { slot: 'bottom', label: 'Sweatpants', after: 'worn', clo: 0.28, dry: 24, f: 1 },
  leggings: { slot: 'bottom', label: 'Leggings', after: 'laundry', clo: 0.16, dry: 10, f: 1.4 },
  shorts: { slot: 'bottom', label: 'Shorts', after: 'worn', clo: 0.08, dry: 10, f: 1.6 },
  skirt: { slot: 'bottom', label: 'Skirt', after: 'worn', clo: 0.18, dry: 18, f: 3.2 },
  dress: { slot: 'full', label: 'Dress', after: 'worn', clo: 0.3, dry: 20, f: 3.6 },
  jumpsuit: { slot: 'full', label: 'Jumpsuit', after: 'worn', clo: 0.4, dry: 24, f: 3.2 },
  sneaker: { slot: 'shoes', label: 'Trainers', after: 'wardrobe', clo: 0.03, dry: 0, f: 2.2 },
  boot: { slot: 'shoes', label: 'Boots', after: 'wardrobe', clo: 0.1, dry: 0, f: 3.4 },
  loafer: { slot: 'shoes', label: 'Shoes', after: 'wardrobe', clo: 0.03, dry: 0, f: 4 },
  sandal: { slot: 'shoes', label: 'Sandals', after: 'wardrobe', clo: 0.01, dry: 0, f: 1.8 },
  heel: { slot: 'shoes', label: 'Heels', after: 'wardrobe', clo: 0.02, dry: 0, f: 4.2 },
  beanie: { slot: 'extra', label: 'Beanie', after: 'wardrobe', clo: 0.05, dry: 12, f: 2 },
  cap: { slot: 'extra', label: 'Cap', after: 'wardrobe', clo: 0.02, dry: 12, f: 1.8 },
  scarf: { slot: 'extra', label: 'Scarf', after: 'wardrobe', clo: 0.06, dry: 20, f: 3.2 },
  gloves: { slot: 'extra', label: 'Gloves', after: 'wardrobe', clo: 0.04, dry: 20, f: 3 },
  belt: { slot: 'extra', label: 'Belt', after: 'wardrobe', clo: 0, dry: 0, f: 3.4 },
  bag: { slot: 'extra', label: 'Bag', after: 'wardrobe', clo: 0, dry: 0, f: 3 },
  sleepwear: { slot: 'base', label: 'Pyjamas', after: 'worn', clo: 0.4, dry: 20, f: 1 },
  swimwear: { slot: 'base', label: 'Swimwear', after: 'laundry', clo: 0.02, dry: 8, f: 1.4 },
};
/** Two kinds there once were. People wash and count their own socks and underwear, so they are not kept here: what is in the database from before stays there and is never read. Only a packing list says how many to take. */
export const UNKEPT = ['socks', 'underwear'],
  NOT_KEPT = 'Socks and underwear are not kept here.';
export const isKept = (i?: { type?: string | null }) => !UNKEPT.includes(i?.type ?? '');
/** Slots drawn in an outfit, outermost first. */
export const SLOTS: Slot[] = ['outer', 'mid', 'top', 'full', 'bottom', 'shoes', 'extra'];
export const SLOT_NAMES: Record<Slot, string> = {
  outer: 'Coats and jackets',
  mid: 'Jumpers and layers',
  top: 'Tops',
  full: 'Dresses',
  bottom: 'Bottoms',
  shoes: 'Shoes',
  extra: 'Accessories',
  base: 'Sleep and swim',
};
/** What people say they are going to do. Nobody picks one of these, but each asks for a style, so "dinner on Friday" goes on working. */
export type Event = 'sport' | 'formal' | 'date' | 'evening' | 'work' | 'day';
export const EVENTS: [Event, Occasion, RegExp][] = [
  [
    'sport',
    'sporty',
    /\b(gym|run|running|sport|hike|hiking|climb|training|workout|football|tennis|padel|yoga|cycling|swim|ski)/i,
  ],
  [
    'formal',
    'smart',
    /\b(wedding|smart(?![\s-]?casual)|formal|funeral|ceremony|gala|black tie|graduation)/i,
  ],
  ['date', 'smartcasual', /\b(date|girlfriend|boyfriend|anniversar|valentine|wife|husband)/i],
  [
    'evening',
    'smartcasual',
    /\b(dinner|restaurant|theatre|theater|gallery|party|drinks|birthday|opera|bar\b)/i,
  ],
  [
    'work',
    'smartcasual',
    /\b(work|office|meeting|client|interview|present|conference|standup|onsite)/i,
  ],
  [
    'day',
    'casual',
    /\b(every|casual|errand|coffee|walk|shopping|nothing|relax|pub|cinema|friends?|brunch|lunch|market|park|travel|flight|train to)/i,
  ],
];
const NAMED: [Occasion, RegExp][] = [
  ['smartcasual', /\b(smart|business)[\s-]?casual\b/i],
  ['street', /\b(street(?:wear| style)?|skat(?:e|ing)|hip.?hop|festival|gig|concert|rave)\b/i],
  ['sporty', /\bsporty\b/i],
];
export const eventIn = (text: string): Event | null =>
  EVENTS.find(e => e[2].test(text))?.[0] ?? null;
/** The style that words ask for: its own name first, then what somebody is going to. */
export const styleIn = (text: string): Occasion | null =>
  NAMED.find(n => n[1].test(text))?.[0] ?? EVENTS.find(e => e[2].test(text))?.[1] ?? null;
const said = (o: Occasion) =>
  new RegExp(
    [
      ...NAMED.filter(n => n[0] === o).map(n => n[1].source),
      ...EVENTS.filter(e => e[1] === o).map(e => e[2].source),
    ].join('|'),
    'i',
  );
export const OCC: Record<Occasion, { label: string; f: number; tol: number; words: RegExp }> = {
  casual: { label: 'Casual', f: 2.5, tol: 0.8, words: said('casual') },
  street: { label: 'Street', f: 2, tol: 0.9, words: said('street') },
  smartcasual: { label: 'Smart casual', f: 3.4, tol: 0.6, words: said('smartcasual') },
  smart: { label: 'Smart', f: 4.2, tol: 0.5, words: said('smart') },
  sporty: { label: 'Sporty', f: 1.1, tol: 0.6, words: said('sporty') },
};
const WAS: Record<string, Occasion> = {
  everyday: 'casual',
  work: 'smartcasual',
  date: 'smartcasual',
  dinner: 'smartcasual',
  active: 'sporty',
};
/** A style from data that may be from the time of occasions. */
export const asStyle = (v: unknown): Occasion =>
  typeof v !== 'string'
    ? 'casual'
    : Object.hasOwn(WAS, v)
      ? WAS[v]
      : Object.hasOwn(OCC, v)
        ? (v as Occasion)
        : 'casual';
export const OCCASIONS = Object.keys(OCC) as Occasion[];

export const info = (i: Pick<Item, 'type'>) => TYPES[i.type] ?? TYPES.tee;
export const slot = (i: Pick<Item, 'type'>) => info(i).slot;
export const dressy = (i: Item) => i.f ?? info(i).f;
// asked a hundred thousand times per plan, so remembered per garment (a changed garment is a new object)
const warmths = new WeakMap<Item, number>();
export const warmth = (i: Item) => {
  let w = warmths.get(i);
  if (w === undefined) {
    warmths.set(i, (w = warmthOf(i)));
  }
  return w;
};
const warmthOf = (i: Item) =>
  i.warm ??
  info(i).clo *
    (isWool(i) && slot(i) === 'mid'
      ? 1.1
      : i.texture === 'fleece'
        ? 1.2
        : i.texture === 'linen'
          ? 0.8
          : 1);
const has = (i: Pick<Item, 'comp'>, re: RegExp) =>
  (i.comp ?? []).some(c => re.test(c.fibre) && c.pct >= 40);
export const isWool = (i: Pick<Item, 'comp'>) =>
  has(i, /wool|cashmere|merino|alpaca|mohair|laine|lana|wolle/i);
/** Cloth that tears, felts or loses its shape in a normal wash. */
const SILK = /silk|seide|soie|seda|seta/i;
const FINE = /viscose|rayon|modal|lyocell|tencel|cupro|acetate|lace/i;
export const isSilk = (i: Pick<Item, 'comp'>) =>
  (i.comp ?? []).some(c => SILK.test(c.fibre) && c.pct >= 15);
export const isFine = (i: Pick<Item, 'comp'>) => isSilk(i) || has(i, FINE);
export const isSynth = (i: Pick<Item, 'comp'>) => has(i, /polyester|nylon|polyamid|acrylic/i);
export const isShoe = (i: Item) => slot(i) === 'shoes';
export const isLeather = (i: Item) =>
  i.texture === 'leather' || has(i, /leather|suede|nubuck|leder|cuir|cuero|pelle/i);
/** What happens to a piece after wearing: straight to the laundry, on the pile of things to wear again, or back in the wardrobe. No counting: when something from the pile is washed is up to the person. */
export const after = (i: Item): After =>
  i.after ??
  (slot(i) === 'outer' || isShoe(i) || isLeather(i) || info(i).after === 'wardrobe'
    ? 'wardrobe'
    : i.sport
      ? 'laundry'
      : info(i).after === 'laundry' &&
          ((i.home && slot(i) !== 'base') || (i.type === 'tee' && isWool(i)))
        ? 'worn'
        : info(i).after);
/** Shoes, belts and bags are cleaned by hand, when somebody says so. */
export const wipes = (i: Item) => isShoe(i) || i.type === 'belt' || i.type === 'bag';

/* ---------- laundry ---------- */
const hsls = new Map<string, { h: number; s: number; l: number }>();
export const hsl = (hex: string) => {
  let c = hsls.get(hex);
  if (!c) {
    if (hsls.size > 5000) {
      hsls.clear();
    }
    hsls.set(hex, (c = toHsl(hex)));
  }
  return c;
};
const toHsl = (hex: string) => {
  const n = parseInt((/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#888888').slice(1), 16);
  const r = (n >> 16) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d) {
    return { h: 0, s: 0, l };
  }
  return {
    h: (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60,
    s: d / (1 - Math.abs(2 * l - 1)),
    l,
  };
};
/** Plain cotton things that low heat in a dryer does no harm. What stretches, is printed, or is made of anything else or of something unknown hangs. */
const sturdy = (i: Item) =>
  ['tee', 'sweats', 'hoodie', 'sleepwear'].includes(i.type) &&
  !i.sport &&
  i.pattern !== 'print' &&
  !isSynth(i) &&
  has(i, /cotton|baumwoll|coton|algod|katoen/i) &&
  i.comp.every(
    c =>
      /cotton|baumwoll|coton|algod|katoen|polyester|polyamid|nylon/i.test(c.fibre) ||
      (/elast|spandex|lycra/i.test(c.fibre) && c.pct <= 3),
  );
/** What the label says. Without one, and for whatever was not read from it, the cloth decides, on the careful side. */
export function care(i: Item): Care {
  if (i.care) {
    return i.care.tumble === undefined && i.care.wash === 'machine'
      ? { ...i.care, tumble: sturdy(i) }
      : i.care;
  }
  if (wipes(i)) {
    return { wash: 'wipe', iron: 0, bleach: false, tumble: false };
  }
  if (
    (['coat', 'trousers', 'blazer'].includes(i.type) && isWool(i)) ||
    i.type === 'blazer' ||
    isLeather(i) ||
    (has(i, /silk|viscose/i) && i.type === 'dress')
  ) {
    return { wash: 'dryclean', iron: 1, bleach: false, tumble: false };
  }
  if (isWool(i)) {
    return { wash: 'wool', temp: 30, iron: 1, bleach: false, tumble: false };
  }
  if (isFine(i)) {
    return { wash: 'machine', temp: 30, mild: true, iron: 1, bleach: false, tumble: false };
  }
  return {
    wash: 'machine',
    temp: hsl(i.hex).l > 0.85 && !isSynth(i) ? 40 : 30,
    iron: isSynth(i) ? 1 : 2,
    bleach: false,
    tumble: sturdy(i),
  };
}
export const dryClean = (i: Item) => care(i).wash === 'dryclean';
/** Whether there is a dryer to use, and its programmes when they are on file. */
export type Dry = Pick<Settings, 'dryer' | 'dries'>;
const WASH = 2 * HOUR;
const CLEANER = 4 * DAY;
/** When the machine is done: after the time its manual gives, else two hours. */
export const washEnd = (i: Item, now = Date.now()) =>
  (i.washAt ?? now) +
  (dryClean(i) ? CLEANER : typeof i.washMin === 'number' ? i.washMin * 6e4 : WASH);
/** Hours until it is dry. In the dryer as long as its programme runs, with half an hour to move it over and let it cool; else on a rack. */
export function dryHours(i: Item, s?: Dry) {
  if (wipes(i)) {
    return 12;
  }
  const p = s?.dryer && heatOf(i) ? tumbles(i, s) : null;
  return p
    ? p === true || !p.minutes
      ? 2
      : p.minutes / 60 + 0.5
    : Math.round(info(i).dry * (isSynth(i) ? 0.6 : 1));
}
/** Wash, dry and iron. The cleaner takes days. */
export const turnaround = (i: Item, s?: Dry) =>
  dryClean(i) ? CLEANER : WASH + dryHours(i, s) * HOUR + HOUR;
/** Nobody starts a wash at 05:00: pull night deadlines back to 21:00 the evening before. */
export function civil(t: number) {
  const d = new Date(t);
  const h = d.getHours();
  if (h < 8) {
    d.setDate(d.getDate() - 1);
    d.setHours(21, 0, 0, 0);
  } else if (h >= 22) {
    d.setHours(21, 0, 0, 0);
  } else {
    d.setMinutes(0, 0, 0);
  }
  return d.getTime();
}

/** When to do a wash that has to start by `by`: at nine on the last wash day that is early enough, and at once when there is none. Undefined while no days are chosen: then any day before is as good. */
export function washOn(by: number, now: number, days: number[] = []): number | undefined {
  if (!days.length) {
    return;
  }
  const d = new Date(by);
  d.setHours(9, 0, 0, 0);
  for (; d.getTime() > now; d.setDate(d.getDate() - 1)) {
    if (days.includes(d.getDay()) && d.getTime() + 3 * HOUR <= by && inDays(d.getTime(), now) > 0) {
      return d.getTime(); // a deadline in the morning is too early for that day
    }
  }
  return now;
}

export interface Where {
  k: 'ready' | 'washing' | 'drying' | 'basket' | 'away';
  until?: number;
  ready?: number;
  fresh?: boolean;
}
/** Where an item is right now. Washing and drying advance by the clock; nobody has to tick them off. */
export function where(i: Item, now = Date.now(), s?: Dry): Where {
  if (i.status === 'washing') {
    const end = washEnd(i, now);
    const dry = dryClean(i) ? end : end + dryHours(i, s) * HOUR;
    return now < end
      ? { k: 'washing', until: end, ready: dry }
      : now < dry
        ? { k: 'drying', until: dry, ready: dry }
        : { k: 'ready', fresh: true };
  }
  if (i.status === 'basket') {
    return { k: 'basket' };
  }
  if (i.status === 'away' || i.status === 'repair' || i.status === 'packed') {
    return { k: 'away' };
  }
  return { k: 'ready' };
}
const inDays = (t: number, now: number) =>
  Math.round((new Date(t).setHours(12, 0, 0, 0) - new Date(now).setHours(12, 0, 0, 0)) / DAY);
export const dayName = (t: number, now = Date.now()) => {
  const g = inDays(t, now);
  return g <= 0
    ? 'today'
    : g === 1
      ? 'tomorrow'
      : new Date(t)
          .toLocaleDateString('en-GB', {
            weekday: 'short',
            ...(g > 6 && { day: 'numeric', month: 'short' }),
          })
          .replace(',', '');
};
/** When a wash is dry, in the words people use. It is an estimate: the part of the day, never the minute. */
export function dryWhen(t: number, now = Date.now()) {
  const h = new Date(t).getHours();
  const part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  return inDays(t, now) > 0
    ? `${dayName(t, now)} ${part}`
    : part === 'evening'
      ? 'tonight'
      : 'this ' + part;
}
/** The one text about drying, for a piece and for everything washed together: "Dry Thu morning". "All dry" when some of it is dry sooner. From the cleaner it comes back. */
export function dryText(items: Item[], now = Date.now(), s?: Dry): string {
  const wet = items.filter(i => !dryClean(i));
  const at = (wet.length ? wet : items).map(i => where(i, now, s).ready ?? now);
  const last = Math.max(now, ...at);
  if (last <= now) {
    return wet.length ? 'Dry now' : 'Back today';
  }
  return wet.length
    ? (at.some(t => dryWhen(t, now) !== dryWhen(last, now)) ? 'All dry ' : 'Dry ') +
        dryWhen(last, now)
    : 'Back ' + dayName(last, now);
}
/** Worn since the last wash and good for another day. */
export const isWorn = (i: Item, now = Date.now(), s?: Dry) => {
  const w = where(i, now, s);
  return w.k === 'ready' && !w.fresh && i.wears > 0 && after(i) !== 'wardrobe';
};
export interface Avail {
  k: 'yes' | 'wash' | 'no';
  by?: number;
  from?: number;
}
/** Can it be worn at a given time? 'wash' means yes, if it goes in the machine by `by`. `used`: something before it wears it, and from then on it is in the laundry. */
export function availability(i: Item, at: number, now = Date.now(), s?: Dry, used?: number): Avail {
  const w = where(i, now, s);
  if (used !== undefined && used <= at && w.k !== 'away') {
    const by = civil(at - turnaround(i, s));
    const from = Math.max(now, used);
    return by > from ? { k: 'wash', by } : { k: 'no', from: from + turnaround(i, s) };
  }
  if (w.k === 'ready') {
    return { k: 'yes' };
  }
  if (w.k === 'away') {
    return { k: 'no' };
  }
  if (w.k !== 'basket') {
    return w.ready! <= at ? { k: 'yes', from: w.ready } : { k: 'no', from: w.ready };
  }
  const by = civil(at - turnaround(i, s));
  return by > now ? { k: 'wash', by } : { k: 'no', from: now + turnaround(i, s) };
}
export type LoadKey = 'dark' | 'light' | 'delicate' | 'wool' | 'hand' | 'clean' | 'wipe';
export const LOADS: Record<LoadKey, { name: string; how: string }> = {
  dark: { name: 'Darks', how: '30°, inside out' },
  light: { name: 'Lights', how: '40°' },
  delicate: { name: 'Delicates', how: 'Gentle cycle at 30°' },
  wool: { name: 'Wool', how: 'Wool cycle at 30°, dry flat' },
  hand: { name: 'Hand wash', how: 'Cool water, press dry' },
  clean: { name: 'Dry cleaner', how: 'Drop off, allow 4 days' },
  wipe: { name: 'Wipe clean', how: 'Damp cloth, no machine' },
};
export function loadOf(i: Item): LoadKey {
  const c = care(i);
  return c.wash === 'dryclean'
    ? 'clean'
    : c.wash === 'wool'
      ? 'wool'
      : c.wash === 'wipe'
        ? 'wipe'
        : c.wash === 'hand'
          ? 'hand'
          : isWool(i)
            ? 'wool'
            : isFine(i)
              ? 'delicate'
              : hsl(i.hex).l > 0.72
                ? 'light'
                : 'dark';
}

/** Rough dry weight in kg, only to judge how full a machine is. */
export const KG: Partial<Record<GarmentType, number>> = {
  tee: 0.2,
  shirt: 0.25,
  polo: 0.25,
  roll: 0.3,
  knit: 0.45,
  cardigan: 0.5,
  hoodie: 0.7,
  overshirt: 0.6,
  blazer: 0.8,
  coat: 1.6,
  jacket: 0.9,
  shell: 0.5,
  gilet: 0.5,
  jeans: 0.8,
  chinos: 0.55,
  trousers: 0.5,
  sweats: 0.55,
  leggings: 0.2,
  shorts: 0.25,
  skirt: 0.35,
  dress: 0.45,
  jumpsuit: 0.6,
  beanie: 0.1,
  cap: 0.1,
  scarf: 0.2,
  gloves: 0.1,
  sleepwear: 0.45,
  swimwear: 0.15,
};
export interface LoadRisk {
  text: string;
  out: Item[];
} // out: the pieces to leave out to be safe
export interface LoadPlan {
  temp?: number;
  because?: Item;
  fill: number | null;
  risks: LoadRisk[];
  hang: Item[];
} // fill: 1 is a full machine; hang: keep out of the dryer
/** What to know before starting a load: the coolest label wins, how full it is, and what could go wrong. */
export function planLoad(k: LoadKey, items: Item[], s?: Dry): LoadPlan {
  const drum = k === 'dark' || k === 'light';
  const t = (i: Item) => care(i).temp ?? 30;
  const cool = drum || k === 'wool' ? [...items].sort((a, b) => t(a) - t(b))[0] : undefined;
  const risks: LoadRisk[] = [];
  if (drum) {
    // dye: denim always gives some off, anything dark or strong does while it is new
    const L = (i: Item) => hsl(i.hex).l;
    const bleeds = items.filter(
      i =>
        (labelSaysDyeRuns(i) && L(i) <= 0.58) ||
        (i.type === 'jeans' && L(i) < 0.45 && L(i) > 0.13) ||
        (i.total < 4 && (L(i) < 0.35 || (hsl(i.hex).s > 0.5 && L(i) < 0.6))),
    );
    const pale = items.filter(i => L(i) > 0.58 && !bleeds.includes(i));
    const names = (a: Item[], many: string) =>
      a.length > 2 ? many : a.map(i => 'the ' + shortName(i)).join(' and ');
    if (bleeds.length && pale.length) {
      risks.push({
        text: `${cap(names(bleeds, 'the darkest items'))} can lose dye onto ${names(pale, 'the paler ones')}.`,
        out: bleeds.length > pale.length ? pale : bleeds,
      }); // leave out the smaller side
    }
  }
  const blind = items.filter(i => !i.care && !i.comp?.length);
  if (drum && blind.length) {
    risks.push({
      text: `No care label on file for ${blind.length > 1 ? blind.length + ' of these' : 'the ' + shortName(blind[0])}. Check it before washing.`,
      out: blind,
    });
  }
  return {
    temp: cool && t(cool),
    because: cool && items.some(i => t(i) > t(cool)) ? cool : undefined,
    fill:
      k === 'hand' || k === 'clean' || k === 'wipe'
        ? null
        : items.reduce((a, i) => a + (KG[i.type] ?? 0.3), 0) / (k === 'wool' ? 1.6 : 4),
    risks,
    hang: s?.dryer && drum ? items.filter(i => !tumbles(i, s)) : [],
  };
}

/* ---------- outfits ---------- */
export type Outfit = Partial<Record<Slot, Item>>;
export interface Scored {
  score: number;
  o: Outfit;
  ids: string[];
}
export interface Ctx extends Weather {
  occ: Occasion;
  now: number;
  at?: number;
  warm?: number;
  likes?: Record<string, number>;
  log?: WearLog[];
  packed?: Set<string> | null /** hand luggage: something new has to be worth its place */;
  light?: boolean;
  again?: Set<string>;
  dryer?: boolean;
  dries?: Settings['dries'];
  person?: Person;
}
/** Clothing insulation wanted for a mostly outdoor, walking-pace day. `warm` is the personal offset learned from "cold / warm" taps. */
export const cloFor = (temp: number, warm = 0) =>
  Math.max(0.3, Math.min(2.2, 1.62 - temp * 0.056 + warm));
export const isNeutral = (hex: string) => {
  const c = hsl(hex);
  return (
    c.s < 0.18 ||
    c.l < 0.16 ||
    c.l > 0.9 ||
    (c.h > 205 && c.h < 250 && c.l < 0.4) ||
    (c.h > 25 && c.h < 50 && c.s < 0.42) ||
    (c.h > 12 && c.h < 40 && c.l < 0.3)
  );
};
const patterned = (i: Item) => !!i.pattern && i.pattern !== 'plain';
const chunky = (i: Item) =>
  ['cable', 'waffle', 'cord', 'rib', 'twill', 'melange', 'fleece'].includes(i.texture);
/** The day turns at 04:00, so a late night still belongs to the evening before. */
export const wday = (t: number) => new Date(t - 4 * HOUR).toDateString();
export const wearingOf = (day: Outing[]): Wearing | null => {
  const o = day.findLast(x => !x.end && !x.home);
  return o ? { ids: o.ids, since: o.at, occ: o.occ, ...(o.planId && { planId: o.planId }) } : null;
};
export const pieces = (o: Outfit) => SLOTS.map(s => o[s]).filter((x): x is Item => !!x);
export const upper = (o: Outfit) => o.mid ?? o.full ?? o.top;
/** What one sees of an outfit first. Two with the same look count as the same outfit. */
export const look = (o: Outfit) => [upper(o)?.id, o.bottom?.id].join();
export const outfitOf = (items: Item[]): Outfit => Object.fromEntries(items.map(i => [slot(i), i]));
/** Passed over on two days of the last 30: not offered until 30 days after the last time. */
export const resting = (s: Pick<State, 'skips' | 'now'>) => {
  const off = new Set(
    Object.entries(s.skips ?? {})
      .filter(([, l]) => {
        const [a, b] = l.slice(-2);
        return b !== undefined && b - a < 30 * DAY && s.now - b < 30 * DAY;
      })
      .map(x => x[0]),
  );
  return (o: Outfit) => off.has(look(o));
};
const target = (ctx: Ctx) => OCC[ctx.occ] ?? OCC.casual;
// a good coat goes over jeans, a rain jacket does not go over a suit
const formal = (i: Item, ctx: Ctx) => {
  const t = target(ctx);
  const told = i.styles?.includes(ctx.occ) ? 0.3 : 1 /* somebody said it belongs here */;
  const up = dressy(i) - t.f;
  const d = Math.max(
    0,
    Math.abs(up) - t.tol - (up > 0 && slot(i) === 'outer' && ctx.occ !== 'sporty' ? 0.6 : 0),
  );
  return -(d * d * 2.2 + d * 0.8) * told;
};
function recency(i: Item, ctx: Ctx) {
  const k = slot(i);
  const d = ((ctx.at ?? ctx.now) - (i.last ?? 0)) / DAY;
  if (k === 'outer') {
    return d < 1.5 ? -0.25 : 0;
  }
  if (k === 'shoes' || k === 'extra') {
    return 0;
  }
  return d < 1.5 ? -0.7 : !ctx.packed && isWorn(i, ctx.now) ? 0.6 : Math.min(0.45, d / 40);
} // what is on the pile goes before a clean piece
const liked = (i: Item, ctx: Ctx) =>
  Math.max(-1.2, Math.min(1.2, (ctx.likes?.[i.id] ?? 0) * 0.25)) +
  (ctx.occ === 'smartcasual' && i.tags?.some(t => /^dates?$/i.test(t)) ? 0.55 : 0);

/** What one garment brings to any outfit for this question. A question tries up to a hundred thousand combinations of a few dozen garments, so this is worked out once each. */
interface Solo {
  v: number;
  warm: number;
  f: number;
  core: boolean;
  loud: boolean;
  coloured: boolean;
  pat: boolean;
  chunky: boolean;
  logs: { d: number; ids: string[] }[];
}
const solos = new WeakMap<Ctx, Map<Item, Solo>>();
function solo(i: Item, ctx: Ctx): Solo {
  const k = slot(i);
  const core = k !== 'extra';
  const t = ctx.at ?? ctx.now;
  const again = !!ctx.again?.has(i.id); // asked for it: nothing counts against wearing it twice
  return {
    v:
      (core ? formal(i, ctx) + (again ? 2.6 : recency(i, ctx)) : 0) +
      liked(i, ctx) +
      (ctx.person ? suit(i, ctx.person) : 0) +
      (ctx.packed
        ? ctx.packed.has(i.id)
          ? 0.8
          : (k === 'outer' || k === 'shoes'
              ? -1.6
              : ctx.light && (k === 'mid' || k === 'bottom')
                ? -0.8
                : 0) * (ctx.light ? 2 : 1)
        : 0),
    warm: warmth(i),
    f: dressy(i),
    core,
    loud: !isNeutral(i.hex),
    coloured: visibleColours(i).length > 0,
    pat: patterned(i),
    chunky: chunky(i),
    logs: again
      ? []
      : (ctx.log ?? []).flatMap(l => {
          const d = (t - l.at) / DAY;
          return d < 0 || d > 14 || !l.ids.includes(i.id) ? [] : [{ d, ids: l.ids }];
        }),
  };
}
const CLASH = 1.4;
/** All pairs of pieces that fight, the worst of them in full and the others at half. */
function clashIn(worn: Item[]): number {
  let sum = 0;
  let worst = 0;
  for (let one = 0; one < worn.length; one++) {
    for (let other = one + 1; other < worn.length; other++) {
      const value = clash(worn[one], worn[other]);
      sum += value;
      worst = Math.max(worst, value);
    }
  }
  return worst + (sum - worst) / 2;
}
/** Nearly the same colour, which looks like a suit that does not match. Olive under burgundy is as dark, but no mistake. */
const isNearMiss = (one: string, other: string) => {
  const distance = Math.abs(hsl(one).h - hsl(other).h);
  return (isNeutral(one) && isNeutral(other)) || Math.min(distance, 360 - distance) < 30;
};
export function score(o: Outfit, ctx: Ctx): number {
  let s = 10;
  let m = solos.get(ctx);
  let clo = 0.12;
  let lo = Infinity;
  let hi = -Infinity;
  let loud = 0;
  let pats = 0;
  let rough = false;
  const worn: Item[] = [];
  if (!m) {
    solos.set(ctx, (m = new Map()));
  }
  for (const k of SLOTS) {
    const i = o[k];
    if (!i) {
      continue;
    }
    let x = m.get(i);
    if (!x) {
      m.set(i, (x = solo(i, ctx)));
    }
    s += x.v;
    if (x.coloured) {
      worn.push(i);
    }
    clo += x.warm;
    if (x.core) {
      if (x.f < lo) {
        lo = x.f;
      }
      if (x.f > hi) {
        hi = x.f;
      }
    }
    if (x.loud) {
      loud++;
    }
    if (x.pat) {
      pats++;
    }
    if (x.chunky) {
      rough = true;
    }
  }
  const spread = hi - lo;
  if (spread > 1.7) {
    s -= (spread - 1.7) * 1.6;
  }
  const want = cloFor(ctx.temp, ctx.warm) * (ctx.occ === 'sporty' ? 0.7 : 1); // moving keeps warm
  s -= clo < want ? (want - clo) * 4.6 : Math.max(0, clo - want - (o.outer ? 0.2 : 0)) * 3.4; // a coat can be opened
  if (ctx.temp < 13 && !o.outer) {
    s -= 1.4;
  }
  if (ctx.temp > 19 && o.outer) {
    s -= 2;
  }
  if (ctx.rain) {
    if (o.outer?.rain) {
      s += 1;
    } else if (o.outer) {
      s -= 0.5;
    }
    const t = o.shoes?.type;
    if (t === 'loafer' || t === 'heel' || t === 'sandal') {
      s -= 1.6;
    }
    if (t === 'boot' || o.shoes?.rain) {
      s += 0.4;
    }
  } else if (o.outer?.type === 'shell' && ctx.occ !== 'sporty') {
    s -= 0.9; // a rain jacket is for rain, when something else keeps as warm
  }
  if (o.shoes?.type === 'sandal' && ctx.temp < 18) {
    s -= 3;
  }
  s += loud === 1 ? 0.35 : loud > 1 ? -0.35 * (loud - 1) : 0;
  s -= clashIn(worn) * CLASH;
  const u = o.mid ?? o.top;
  if (u && o.bottom) {
    const a = hsl(u.hex);
    const b = hsl(o.bottom.hex);
    const dl = Math.abs(a.l - b.l);
    if (dl < 0.07 && !(a.l < 0.16 && b.l < 0.16)) {
      s -= isNearMiss(u.hex, o.bottom.hex) ? 0.9 : 0.3;
    }
    if (u.texture === 'denim' && o.bottom.type === 'jeans' && dl < 0.25) {
      s -= 1;
    }
    s += Math.min(0.5, dl);
  }
  if (o.mid && o.top) {
    if (o.mid.type === 'knit' && o.top.type === 'roll') {
      s -= 2.4;
    }
    if (o.mid.type === 'hoodie' && !['tee', 'polo'].includes(o.top.type)) {
      s -= 1.2;
    }
    if (o.top.type === 'tee' && target(ctx).f > 3.4) {
      s -= 0.5;
    }
    if (o.top.type === 'polo' && o.mid.type === 'knit') {
      s -= 0.4;
    }
  }
  if (o.outer && o.mid?.type === 'blazer' && o.outer.type !== 'coat') {
    s -= 0.8;
  }
  if (o.bottom?.type === 'sweats' && o.mid?.type === 'blazer') {
    s -= 3;
  }
  if (pats > 1) {
    s -= 1.3;
  }
  if (upper(o)?.pattern === 'print' && target(ctx).f >= 3.4) {
    s -= 1; // a big print is for casual days
  }
  if (rough) {
    s += 0.25;
  }
  if (ctx.occ === 'street') {
    s += street(o);
  }
  if (ctx.person) {
    s += together(o, ctx.person, ctx.occ);
  }
  // not the same outfit within two weeks, not the same visible top within three days
  const top = upper(o);
  if (top) {
    for (const l of m.get(top)!.logs) {
      if (l.d < 3) {
        s -= 0.8;
      }
      if (o.bottom && l.ids.includes(o.bottom.id)) {
        s -= 0.9;
      }
    }
  }
  return s;
}
export interface Opts {
  usable?: (i: Item) => boolean;
  lock?: Partial<Record<Slot, Item | null>>;
  n?: number;
  ban?: (o: Outfit) => boolean /** when more is known than the state of today, see availFor */;
  avail?: (i: Item) => Avail;
}
/** For sport: sports clothes, and what people wear to it anyway. Never jeans. */
const SPORTY = new Set<GarmentType>([
  'tee',
  'hoodie',
  'sweats',
  'leggings',
  'shorts',
  'shell',
  'gilet',
  'sneaker',
  'swimwear',
  'cap',
  'beanie',
  'gloves',
]);
/** Kinds of clothes that a style does without. Everything else is weighed by how dressy it is. */
const NOT: Record<Exclude<Occasion, 'sporty'>, Set<GarmentType>> = {
  casual: new Set(['heel']),
  smartcasual: new Set(['hoodie', 'sweats', 'leggings', 'cap', 'sandal']),
  smart: new Set(['hoodie', 'sweats', 'leggings', 'shorts', 'cap', 'sandal', 'gilet']),
  street: new Set([
    'polo',
    'roll',
    'cardigan',
    'blazer',
    'chinos',
    'dress',
    'jumpsuit',
    'loafer',
    'heel',
    'sandal',
  ]),
};
/** The styles one piece can be part of: what was chosen for it, else what its kind allows. */
export const forOcc = (i: Item, occ: Occasion) =>
  !i.home &&
  (i.styles?.length
    ? i.styles.includes(occ) || slot(i) === 'extra' || (slot(i) === 'outer' && !!i.rain)
    : occ === 'sporty'
      ? !!i.sport || SPORTY.has(i.type)
      : (!i.sport || isShoe(i)) &&
        !NOT[occ]?.has(i.type) &&
        !(occ === 'street' && i.type === 'shirt' && !patterned(i)));
export const stylesOf = (i: Item) => OCCASIONS.filter(o => forOcc(i, o) && apt(i, o, 1.3));
/** What makes an outfit streetwear rather than merely casual: a hoodie or a print, trainers, something wide, layers that hang open. */
const street = (o: Outfit) =>
  (o.mid?.type === 'hoodie'
    ? 0.7
    : o.mid?.type === 'overshirt'
      ? 0.4
      : o.mid?.type === 'knit'
        ? -0.3
        : 0) +
  (o.top?.pattern === 'print' ? 0.7 : 0) +
  (o.shoes?.type === 'sneaker' ? 0.5 : 0) +
  (o.bottom?.art?.cut === 'wide' || (o.bottom?.fit?.hem ?? 0) > 23
    ? 0.5
    : o.bottom?.type === 'trousers'
      ? -0.6
      : 0) +
  (o.outer?.type === 'coat' ? -0.3 : 0);
const apt = (i: Item, occ: Occasion, by: number) =>
  slot(i) === 'extra' ||
  !!i.styles?.includes(occ) ||
  Math.abs(dressy(i) - (OCC[occ] ?? OCC.casual).f) <= by;
const nice = (i: Item) => apt(i, 'smart', 1.6) && i.type !== 'jeans';
const CAP: Partial<Record<Slot, number>> = {
  outer: 5,
  mid: 12,
  top: 14,
  full: 8,
  bottom: 12,
  shoes: 6,
};
function pools(
  items: Item[],
  ctx: Ctx,
  usable: (i: Item) => boolean,
  lock: NonNullable<Opts['lock']>,
  cap = true,
) {
  const p: Record<Slot, Item[]> = {
    outer: [],
    mid: [],
    top: [],
    full: [],
    bottom: [],
    shoes: [],
    extra: [],
    base: [],
  };
  // jeans to a wedding only when there is nothing better, clean or not
  const strict = new Set(
    ctx.occ === 'smart' ? items.filter(i => forOcc(i, 'smart') && nice(i)).map(slot) : [],
  );
  for (const i of items) {
    if (
      !forOcc(i, ctx.occ) ||
      !usable(i) ||
      !(strict.has(slot(i)) ? nice(i) : apt(i, ctx.occ, 2))
    ) {
      continue;
    }
    p[slot(i)].push(i);
  }
  if (cap) {
    for (const k of Object.keys(CAP) as Slot[]) {
      if (p[k].length > CAP[k]!) {
        const v = new Map(
          p[k].map(i => [
            i.id,
            formal(i, ctx) +
              recency(i, ctx) * 1.5 +
              liked(i, ctx) +
              (ctx.person ? suit(i, ctx.person) : 0) +
              (ctx.packed?.has(i.id) ? 1.2 : 0) +
              (ctx.rain && i.rain ? 1 : 0) -
              (k === 'outer'
                ? Math.abs(warmth(i) - Math.max(0, cloFor(ctx.temp, ctx.warm) - 0.75)) * 2
                : 0),
          ]),
        );
        p[k] = p[k].sort((a, b) => v.get(b.id)! - v.get(a.id)!).slice(0, CAP[k]);
      }
    }
  }
  for (const k of Object.keys(lock) as Slot[]) {
    if (lock[k] !== undefined) {
      p[k] = lock[k] ? [lock[k]!] : [];
    }
  }
  return p;
}
/** Someone who has not added any shoes yet still gets outfits, just without them. */
const shoesFor = (items: Item[], own: Item[]): (Item | undefined)[] =>
  own.length || items.some(i => isShoe(i) && !i.home) ? own : [undefined];
/** Sensible combinations, best first, each visibly different from the ones before it. */
export function outfits(
  items: Item[],
  ctx: Ctx,
  { usable = () => true, lock = {}, n = 6, ban }: Opts = {},
): Scored[] {
  const p = pools(items, ctx, usable, lock);
  const best = new Map<string, [number, Outfit]>(); // the best of each visibly different combination; sorting them all would take longer than scoring them
  const outer: (Item | null)[] =
    lock.outer !== undefined
      ? p.outer.length
        ? p.outer
        : [null]
      : ctx.temp >= 20
        ? [null]
        : ctx.temp < 10 && p.outer.length
          ? p.outer
          : [null, ...p.outer];
  const mids: (Item | null)[] =
    lock.mid !== undefined
      ? p.mid.length
        ? p.mid
        : [null]
      : ctx.temp >= 21 && target(ctx).f < 4
        ? [null]
        : [null, ...p.mid];
  const feet = shoesFor(items, p.shoes);
  const add = (o: Outfit) => {
    if (ban?.(o)) {
      return;
    }
    if (lock.extra) {
      o.extra = lock.extra;
    }
    const v = score(o, ctx);
    const k = `${upper(o)?.id},${o.bottom?.id}`;
    const b = best.get(k);
    if (!b || v > b[0]) {
      best.set(k, [v, o]);
    }
  };
  if (!lock.full) {
    for (const top of p.top) {
      for (const bottom of p.bottom) {
        for (const shoes of feet) {
          for (const mid of mids) {
            for (const out of outer) {
              const o: Outfit = { top, bottom };
              if (shoes) {
                o.shoes = shoes;
              }
              if (mid) {
                o.mid = mid;
              }
              if (out) {
                o.outer = out;
              }
              add(o);
            }
          }
        }
      }
    }
  }
  if (!lock.top && !lock.bottom) {
    for (const full of p.full) {
      for (const shoes of feet) {
        for (const mid of mids) {
          for (const out of outer) {
            const o: Outfit = { full };
            if (shoes) {
              o.shoes = shoes;
            }
            if (mid) {
              o.mid = mid;
            }
            if (out) {
              o.outer = out;
            }
            add(o);
          }
        }
      }
    }
  }
  const res: Scored[] = [];
  for (const [s, o] of [...best.values()].sort((a, b) => b[0] - a[0])) {
    if (lock.extra === undefined && ctx.temp < 7) {
      const warmBits = p.extra.filter(e => ['beanie', 'scarf', 'gloves'].includes(e.type));
      const u = upper(o);
      const x = warmBits
        .map(
          e =>
            [
              -Math.abs(dressy(e) - target(ctx).f) -
                (patterned(e) && u && patterned(u) ? 1 : 0) -
                Math.max(0, ...pieces(o).map(piece => clash(piece, e))) +
                liked(e, ctx),
              e,
            ] as const,
        )
        .sort((a, b) => b[0] - a[0])[0];
      if (x) {
        o.extra = x[1];
      }
    }
    res.push({ score: s, o, ids: pieces(o).map(i => i.id) });
    if (res.length >= n) {
      break;
    }
  }
  return res;
}
export interface WashNeed {
  need: Item[];
  by: number;
  outfit: Scored;
  gain: number;
}
export interface Answer {
  ready: Scored[];
  wash: WashNeed | null;
  soonest: number | null;
  missing: Slot[];
}
/** The answer for one occasion: what to wear from what is ready, and whether a wash would make it clearly better or possible at all. */
export function answer(items: Item[], ctx: Ctx, opts: Opts = {}): Answer {
  const { now } = ctx;
  const at = ctx.at ?? now;
  const av = new Map(
    items.map(i => [
      i.id,
      opts.avail?.(i) ?? availability(i, at, now, { dryer: !!ctx.dryer, dries: ctx.dries }),
    ]),
  );
  const ready = outfits(items, ctx, { ...opts, usable: i => av.get(i.id)!.k === 'yes' });
  const reach = items.some(i => av.get(i.id)!.k === 'wash')
    ? outfits(items, ctx, { ...opts, n: 1, usable: i => av.get(i.id)!.k !== 'no' })[0]
    : ready[0];
  let wash: WashNeed | null = null;
  let soonest: number | null = null;
  if (reach) {
    const need = pieces(reach.o).filter(i => av.get(i.id)!.k === 'wash');
    if (need.length && (!ready[0] || reach.score - ready[0].score > 0.3)) {
      wash = {
        need,
        by: Math.min(...need.map(i => av.get(i.id)!.by!)),
        outfit: reach,
        gain: ready[0] ? reach.score - ready[0].score : 9,
      };
    }
  }
  if (!ready[0] && !reach) {
    const any = outfits(items, ctx, {
      ...opts,
      n: 1,
      usable: i => av.get(i.id)!.k !== 'no' || !!av.get(i.id)!.from,
    })[0];
    if (any) {
      soonest = Math.max(...pieces(any.o).map(i => av.get(i.id)!.from ?? now));
    }
  }
  // slots with nothing at all for this occasion, clean or not
  const own = new Set(
    items.filter(i => forOcc(i, ctx.occ) && slot(i) !== 'extra' && apt(i, ctx.occ, 2)).map(slot),
  );
  const missing = (['top', 'bottom', 'shoes'] as Slot[]).filter(
    s => !own.has(s) && !(own.has('full') && s !== 'shoes'),
  );
  return { ready, wash, soonest, missing };
}

const low = (s: string) => (s && !/^T-/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/** The shop shows just the garment. Then its picture is the product picture, and none is ever drawn. */
export const hasShopPicture = ({ photos }: Pick<Item, 'photos'>) => !!photos.shop && !photos.worn;
export const kindOf = (i: Pick<Item, 'type'>) => low(info(i).label);
export const shortName = (i: Item) => `${low(i.colour ?? '')} ${kindOf(i)}`.trim();
/** What it looks like, in words to find it by. Written from the picture when there is a model for that, else put together from what is known. */
export const lookOf = (i: Item) =>
  i.look ||
  cap(
    `${i.pattern === 'plain' ? '' : { stripe: 'striped ', check: 'checked ', print: 'printed ', colourblock: 'two-coloured ' }[i.pattern]}${shortName(i)}${i.brand ? ` by ${i.brand}` : ''}`,
  );
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const outfitName = (o: Outfit) => {
  const u = upper(o);
  return u
    ? cap(shortName(u)) +
        (o.bottom ? ' with ' + shortName(o.bottom) : o.outer ? ' with ' + shortName(o.outer) : '')
    : 'Outfit';
};
/** What this outfit does for the person: the strongest thing the stylist has to say about one of its pieces. A colour counts only next to the face. */
export const forYou = (o: Outfit, ctx: Ctx): string | undefined =>
  ctx.person &&
  pieces(o)
    .flatMap(i => judge(i, ctx.person!).notes.filter(n => n.k !== 'colour' || i === upper(o)))
    .filter(n => n.v >= 0.2 && n.k !== 'habit')
    .sort((a, b) => b.v - a.v)[0]?.text;
export function styling(o: Outfit, ctx: Ctx): string[] {
  if (ctx.occ === 'sporty') {
    return [];
  }
  const out: string[] = [];
  const f = target(ctx).f;
  const wide = o.bottom?.art?.cut === 'wide' || (o.bottom?.fit?.hem ?? 0) > 23;
  if (o.top?.type === 'shirt') {
    out.push(
      o.mid && o.mid.type !== 'blazer'
        ? f > 3.2
          ? 'Collar inside the jumper, top button open'
          : 'Leave the shirt hem out under the layer'
        : f > 3.2
          ? 'Tuck the shirt in, sleeves down'
          : 'Wear it untucked, sleeves rolled twice',
    );
  }
  if (o.mid?.type === 'overshirt') {
    out.push('Leave the overshirt open');
  }
  if (o.top?.type === 'roll') {
    out.push('Tuck the roll neck in for a clean waist');
  }
  if (o.bottom?.type === 'jeans' && o.shoes?.type === 'boot') {
    out.push('Single cuff so the boot shows');
  }
  if (wide) {
    out.push('Keep the top half close to the body');
  }
  return out.slice(0, 2);
}

/* ---------- plans and trips ---------- */
export interface Planned {
  plan: Plan;
  answer: Answer;
  pick: Scored | null;
  reserve: string[];
  gave?: { item: Item; to: Plan };
  clash?: { item: Item; with: Use };
  same?: Plan;
  away?: { trip: Trip; day: number };
} // away: it falls inside a trip, so the outfit comes out of the suitcase; same: a plan earlier that day asks for the same thing, so the clothes stay on; gave: its first choice went to an earlier plan; clash: worn out by an earlier plan with no time to wash
export const weatherAt = (
  s: Pick<State, 'forecast'>,
  at: number,
  given?: { temp?: number; rain?: boolean },
): Weather & { known: boolean } => {
  if (given?.temp !== undefined) {
    return { temp: given.temp, rain: !!given.rain, known: true };
  }
  const f = s.forecast;
  if (!f) {
    return { temp: 12, rain: false, known: false };
  }
  const hs = f.hours.filter(h => h.at >= at - HOUR && h.at <= at + 5 * HOUR);
  if (hs.length) {
    return {
      temp: Math.round(hs.reduce((a, h) => a + h.feels, 0) / hs.length),
      rain: hs.some(h => h.rain >= 0.3),
      known: true,
    };
  }
  const last = f.hours.at(-1);
  return last && at > last.at
    ? {
        temp: Math.round(
          f.days.reduce((a, d) => a + (d.min + d.max) / 2, 0) / Math.max(1, f.days.length),
        ),
        rain: false,
        known: false,
      }
    : { temp: Math.round(f.now.feels), rain: f.now.rain, known: true };
};
export const ctxOf = (
  s: State,
  occ: Occasion,
  at?: number,
  given?: { temp?: number; rain?: boolean },
): Ctx => {
  const w = weatherAt(s, at ?? s.now, given);
  return {
    occ,
    now: s.now,
    at,
    temp: w.temp,
    rain: w.rain,
    warm: s.settings.warm,
    likes: s.settings.likes,
    log: s.log,
    again: s.again?.length ? new Set(s.again) : undefined,
    dryer: s.settings.dryer,
    dries: s.settings.dries,
    person: person(s.items, s.settings),
  };
};
/** One time clothes are worn before something else: a plan, a trip, or what was put on today. `ids`: only what goes to the laundry after it, and that is where it is from `end` on. */
export interface Use {
  id: string;
  title: string;
  at: number;
  end: number;
  ids: string[];
}
interface Line {
  days: number;
  up: Planned[];
  uses: Use[] /** counts the trips that start before a moment */;
  until: (t: number) => void;
}
const lines = new WeakMap<State, Line>();
/** Everything that is coming up, worked out in the order it happens, so each thing knows what the ones before it leave in the laundry. The menu, the screens and the wash list all ask about the same state: once is enough. A shorter span is the start of a longer one. */
function line(s: State, days = 14): Line {
  let had = lines.get(s);
  if (!had || had.days < days) {
    lines.set(s, (had = lineFor(s, Math.max(14, days))));
  }
  return had;
}
/** Outfits for upcoming plans, in order, without repeating the visible top, and which items must be kept back for them. */
export const upcoming = (s: State, days = 14): Planned[] =>
  line(s, days).up.filter(p => p.plan.at < s.now + days * DAY);
/** What is in the laundry by a given time because something before it wears it. `self`: the plan or trip that asks. */
export function usedBy(s: State, at: number, self?: string) {
  const l = line(s);
  l.until(at);
  return soiled(l.uses, at, self);
}
/** Can a piece be worn then? Counts everything before it, not only where the piece is today. */
export function availFor(s: State, at: number, self?: string) {
  const used = usedBy(s, at, self);
  return (i: Item) => availability(i, at, s.now, s.settings, used.get(i.id)?.end);
}
function soiled(uses: Use[], at: number, self?: string) {
  const m = new Map<string, Use>();
  for (const u of uses) {
    if (u.id !== self && u.end <= at) {
      for (const x of u.ids) {
        if ((m.get(x)?.end ?? 0) < u.end) {
          m.set(x, u);
        }
      }
    }
  }
  return m;
}
const toLaundry = (items: Item[]) => items.filter(i => after(i) === 'laundry').map(i => i.id);
/** Clothes come off at the end of the day. The day turns at 04:00. */
const dayEnd = (t: number) => new Date(t - 4 * HOUR).setHours(28, 0, 0, 0);
/** What was put on today and not put away yet. A piece marked to wear again stays usable. */
function onToday(s: State): Use[] {
  const w = s.wearing;
  const day: Pick<Outing, 'id' | 'planId' | 'at' | 'end' | 'ids' | 'did'>[] = [...(s.day ?? [])];
  if (w && !wearingOf(s.day ?? [])) {
    day.push({ id: 'now', planId: w.planId, at: w.since, ids: w.ids, did: {} });
  }
  return day.map(o => ({
    id: o.planId ?? o.id,
    title: s.plans.find(p => p.id === o.planId)?.title ?? '',
    at: o.at,
    end: o.end ?? dayEnd(o.at),
    ids: toLaundry(
      s.items.filter(i => o.ids.includes(i.id) && !o.did[i.id] && !s.again?.includes(i.id)),
    ),
  }));
}
/** The trip a moment falls in. On the last day you are home by the evening. */
export function tripAt(s: State, at: number): { trip: Trip; day: number } | null {
  const noon = (t: number) => new Date(t).setHours(12, 0, 0, 0);
  for (const trip of s.trips) {
    const day = Math.round((noon(at) - noon(trip.from)) / DAY);
    if (
      (trip.state ?? 'planned') !== 'done' &&
      at >= trip.from &&
      day < trip.days &&
      (day < trip.days - 1 || new Date(at).getHours() < 17)
    ) {
      return { trip, day };
    }
  }
  return null;
}
function lineFor(s: State, days: number): Line {
  const used: { item: Item; plan: Plan }[] = [];
  const out: Planned[] = [];
  const uses = onToday(s);
  const refused = resting(s);
  const started = new Set((s.day ?? []).map(o => o.planId));
  const trips = s.trips
    .filter(t => t.state !== 'done' && (t.state === 'away' || t.from + t.days * DAY > s.now))
    .sort((a, b) => a.from - b.from);
  const until = (at: number) => {
    while (trips.length && trips[0].from < at) {
      const t = trips.shift()!;
      const k = packed(s, t, soiled(uses, t.from, t.id));
      const took = new Set([...k.list.map(i => i.id), ...t.packed]);
      uses.push({
        id: t.id,
        title: t.place,
        at: t.from,
        end: new Date(t.from + (t.days - 1) * DAY).setHours(17, 0, 0, 0),
        ids: toLaundry(s.items.filter(i => took.has(i.id))),
      });
    }
  };
  for (const plan of s.plans
    .filter(p => !p.hidden && p.at > s.now - 3 * HOUR && p.at < s.now + days * DAY)
    .sort((a, b) => a.at - b.at)) {
    const ctx = ctxOf(s, plan.occ, Math.max(plan.at, s.now), plan);
    const near = used.filter(x => plan.at - x.plan.at < 6 * DAY);
    const away = plan.ids?.length ? null : tripAt(s, plan.at);
    until(plan.at + 1);
    if (away) {
      const x = packed(s, away.trip, soiled(uses, away.trip.from, away.trip.id)).days[away.day]
        .outfit;
      out.push({
        plan,
        answer: { ready: x ? [x] : [], wash: null, soonest: null, missing: [] },
        pick: x,
        reserve: [],
        away,
      });
      continue;
    }
    // two work things on one day: nobody changes in between
    const on =
      plan.ids?.length || plan.skip
        ? undefined
        : out.findLast(
            p =>
              p.pick &&
              !p.away &&
              p.plan.occ === plan.occ &&
              new Date(p.plan.at).toDateString() === new Date(plan.at).toDateString(),
          );
    if (on) {
      out.push({
        plan,
        answer: {
          ready: [on.pick!],
          wash: on.answer.wash && !on.answer.ready.length ? on.answer.wash : null,
          soonest: null,
          missing: [],
        },
        pick: on.pick,
        reserve: on.reserve,
        same: on.plan,
      });
      continue;
    }
    // what something before this one wears is in the laundry by now, or was already on earlier the same day: other clothes first
    const spent = soiled(uses, plan.at, plan.id);
    const worn = new Set(
      uses.flatMap(u => (u.id !== plan.id && u.at < plan.at && u.end > plan.at ? u.ids : [])),
    );
    const can = (i: Item) => availability(i, plan.at, s.now, s.settings, spent.get(i.id)?.end);
    const left = s.items.filter(i => !spent.has(i.id));
    let a = answer(
      left.filter(i => !worn.has(i.id)),
      ctx,
      { n: 8, ban: o => near.some(x => x.item.id === upper(o)?.id) || refused(o) },
    );
    if (!a.ready.length) {
      a = answer(
        left.filter(i => !worn.has(i.id)),
        ctx,
        { n: 8, ban: o => near.some(x => x.item.id === upper(o)?.id) },
      );
    }
    if (!a.ready.length && (near.length || spent.size || worn.size)) {
      // a small wardrobe repeats itself, then washes in between, rather than giving up
      let b = answer(left, ctx, { n: 8 });
      for (const avail of [can, undefined]) {
        if (!b.ready.length && !b.wash && !a.wash) {
          b = answer(s.items, ctx, { n: 8, avail });
        }
      }
      a = { ...b, wash: a.wash ?? b.wash };
    }
    let pick: Scored | null = null;
    let gave: Planned['gave'];
    let clash: Planned['clash'];
    if (plan.ids?.length) {
      const o: Outfit = {};
      for (const id of plan.ids) {
        const i = s.items.find(x => x.id === id);
        if (i) {
          o[slot(i)] = i;
        }
      }
      if (upper(o)) {
        pick = { score: 0, o, ids: pieces(o).map(i => i.id) };
      }
    }
    // the wash suggestion is offered, never assumed, unless nothing clean fits
    pick ??= a.ready.length ? a.ready[(plan.skip ?? 0) % a.ready.length] : (a.wash?.outfit ?? null);
    if (pick) {
      if (!plan.ids?.length && !plan.skip) {
        for (const x of near) {
          const first = outfits(s.items, ctx, {
            n: 1,
            lock: { [slot(x.item)]: x.item },
            ban: o => upper(o)?.id !== x.item.id,
            usable: i => availability(i, plan.at, s.now, s.settings).k === 'yes',
          })[0];
          if (first && first.score > pick.score + 0.4) {
            gave = { item: x.item, to: x.plan };
            break;
          }
        }
      }
      const twice = pieces(pick.o).find(i => spent.has(i.id) && can(i).k === 'no');
      if (twice) {
        clash = { item: twice, with: spent.get(twice.id)! };
      }
      const u = upper(pick.o);
      if (u) {
        used.push({ item: u, plan });
      }
      if (!started.has(plan.id)) {
        uses.push({
          id: plan.id,
          title: plan.title,
          at: plan.at,
          end: dayEnd(plan.at),
          ids: toLaundry(pieces(pick.o)),
        });
      }
    }
    if (plan.ids?.length && pick) {
      const need = pieces(pick.o)
        .map(i => ({ i, a: can(i) }))
        .filter(x => x.a.k === 'wash');
      a.wash = need.length
        ? {
            need: need.map(x => x.i),
            by: Math.min(...need.map(x => x.a.by!)),
            outfit: pick,
            gain: 9,
          }
        : null;
    }
    const reserve = pick
      ? pieces(pick.o)
          .filter(i => after(i) === 'laundry')
          .map(i => i.id)
      : [];
    out.push({ plan, answer: a, pick, reserve, ...(gave && { gave }), ...(clash && { clash }) });
  }
  return { days, up: out, uses, until };
}
/* Wearing things again on a trip. The numbers only decide how much goes in the suitcase and are never shown. */
/** Worn against the skin. */
const skin = (i: Item) => ['top', 'full', 'base'].includes(slot(i)) || i.type === 'leggings';
/** How many ordinary days a piece does before it needs a wash. Merino keeps fresh longest, sports cloth is made to dry. A piece the person washes after every wear is washed after every wear here too. */
const lasts = (i: Item) =>
  after(i) === 'wardrobe'
    ? Infinity
    : i.after === 'laundry' || slot(i) === 'base'
      ? 1
      : !skin(i)
        ? 4
        : isWool(i)
          ? 3
          : i.sport || after(i) === 'worn'
            ? 2
            : 1;
/** What a day takes out of it. Sweat goes into what is worn on the skin; a lot of it goes through everything but the coat and the shoes. */
const takes = (i: Item, sweat: number) =>
  lasts(i) === Infinity ? 0 : sweat > 1 ? lasts(i) : sweat && skin(i) ? Math.min(2, lasts(i)) : 1;
/** The same in words, for a model that picks clothes. */
export const wearsAgain = (i: Item) => {
  const n = lasts(i);
  return n === Infinity
    ? 'every day'
    : n > 3
      ? 'several days'
      : n > 1
        ? 'more than one day, one if sweaty'
        : 'one day';
};
export const sweatOn = (t: Trip, d: number): 0 | 1 | 2 =>
  t.how?.sweat?.[d] ?? (t.acts[d] === 'sporty' ? 1 : 0);
/** The days on whose evening clothes are washed on the way. On the last one it is too late. */
export const tripWashes = (t: Trip): number[] =>
  (
    t.how?.wash ??
    (t.laundry && t.days > 7
      ? Array.from({ length: Math.floor((t.days - 1) / 7) }, (_, j) => j * 7 + 6)
      : [])
  )
    .filter(d => d >= 0 && d < t.days - 1)
    .sort((a, b) => a - b);
/** Hung up in the evening: the first morning on which it is dry. */
const dryBy = (i: Item, d: number) => d + 1 + Math.max(0, Math.ceil((dryHours(i) - 13) / 24));
export const skyKey = (t: Pick<Trip, 'lat' | 'lon' | 'from' | 'days'>) =>
  [t.lat, t.lon, t.from, t.days].join();
/** The forecast for one day of a trip, unless the person said what the weather will be. */
export const skyOn = (t: Trip, d: number): TripSky | null =>
  t.how?.sky?.key === skyKey(t) && !t.weather?.set?.temp ? (t.how.sky.days[d] ?? null) : null;
const stays = (i: Item, not: string[]) =>
  not.includes(i.id) || (not.includes(i.type) && !not.includes('+' + i.id));
export interface TripDay {
  d: number;
  occ: Occasion;
  at: number;
  outfit: Scored | null;
}
/** What was changed in outfits that somebody chose for a trip. worn: it needed a wash by then; wet: still drying; away: not at home or not clean in time; left: it was to stay at home; bare: something was missing. Without `to` there was nothing else. */
export interface Fix {
  d: number;
  why: 'worn' | 'wet' | 'away' | 'left' | 'bare';
  item?: Item;
  to?: Item;
}
/** stale: worn although it should be washed first, because nothing else is left or the person chose it. */
export interface Packing {
  days: TripDay[];
  list: Item[];
  worn: Record<string, number>;
  stale: { d: number; item: Item }[];
  wash: { i: Item; by: number }[];
  by: number | null;
  basics: { what: string; n: number }[];
}
export const pack = (s: State, trip: Trip): Packing =>
  packs.get(s)?.get(trip) ?? packed(s, trip, usedBy(s, trip.from, trip.id));
/** The outfits somebody chose for a trip (`swaps`), put right where they break a rule, with a list of what was changed. */
export function mend(
  s: State,
  trip: Trip,
): { k: Packing; fixes: Fix[]; swaps: Record<number, string[]> } {
  const fixes: Fix[] = [];
  const k = packFor(s, trip, usedBy(s, trip.from, trip.id), fixes);
  return {
    k,
    fixes,
    swaps: Object.fromEntries(k.days.flatMap(d => (d.outfit ? [[d.d, d.outfit.ids]] : []))),
  };
}
const packs = new WeakMap<State, Map<Trip, Packing>>();
function packed(s: State, trip: Trip, used: Map<string, Use>): Packing {
  let m = packs.get(s);
  if (!m) {
    packs.set(s, (m = new Map()));
  }
  let k = m.get(trip);
  if (!k) {
    m.set(trip, (k = packFor(s, trip, used)));
  }
  return k;
}
function packFor(s: State, trip: Trip, used: Map<string, Use>, fixes?: Fix[]): Packing {
  const packed = new Set<string>();
  const worn: Record<string, number> = {};
  const days: TripDay[] = [];
  const stale: Packing['stale'] = [];
  const all = { temp: trip.temp ?? 15, rain: !!trip.rain };
  const how = trip.how ?? {};
  const not = how.not ?? [];
  const own = not.length ? s.items.filter(i => !stays(i, not)) : s.items;
  const washed = new Set(tripWashes(trip));
  const av = new Map(
    s.items.map(
      i =>
        [
          i.id,
          trip.state === 'away'
            ? { k: i.status === 'packed' ? ('yes' as const) : ('no' as const) }
            : availability(i, trip.from, s.now, s.settings, used.get(i.id)?.end),
        ] as [string, Avail],
    ),
  );
  const gone = new Map<string, number>();
  const dry = new Map<string, number>(); // how much of a piece is used up since its last wash, and from which day it is dry again
  for (let d = 0; d < trip.days; d++) {
    const occ = trip.acts[d] ?? 'casual';
    const at = trip.from + d * DAY;
    const fixed = trip.swaps?.[d];
    const sweat = sweatOn(trip, d);
    const left = (i: Item) => lasts(i) - (gone.get(i.id) ?? 0);
    const wet = (i: Item) => (dry.get(i.id) ?? 0) > d;
    const fresh = (i: Item) => !wet(i) && left(i) >= (skin(i) ? takes(i, sweat) : 1);
    // rain or not, and how warm, on that day where the forecast knows; the same clothes twice only when there is a reason
    const ctx: Ctx = {
      ...ctxOf(s, occ, at, skyOn(trip, d) ?? all),
      log: days.flatMap(x =>
        x.outfit ? [{ id: '', at: x.at, ids: x.outfit.ids, occ: x.occ }] : [],
      ),
      packed: packed.size ? packed : null,
      light: how.bag === 'hand',
    };
    /** The best outfit there is: clean things first, then what is washed before the trip, and only when a kind has run out something that was worn already. */
    const best = (lock?: Opts['lock']): Scored | null => {
      const of = (ok: (i: Item, a: Avail) => boolean) =>
        outfits(own, ctx, { n: 1, lock, usable: i => ok(i, av.get(i.id)!) })[0] ?? null;
      const x =
        of((i, a) => a.k !== 'no' && !used.has(i.id) && fresh(i)) ??
        (used.size
          ? (of((i, a) => a.k !== 'no' && fresh(i)) ??
            of((i, a) => (a.k !== 'no' || (used.has(i.id) && !!a.from)) && fresh(i)))
          : null);
      if (x) {
        return x;
      }
      const can = own.filter(i => av.get(i.id)!.k !== 'no' && !wet(i) && forOcc(i, occ));
      const some = new Set(can.filter(fresh).map(slot));
      const least = new Map<Slot, number>();
      for (const i of can) {
        least.set(slot(i), Math.min(least.get(slot(i)) ?? Infinity, worn[i.id] ?? 0));
      }
      return (
        of(
          (i, a) =>
            a.k !== 'no' &&
            !wet(i) &&
            (fresh(i) || (!some.has(slot(i)) && (worn[i.id] ?? 0) <= least.get(slot(i))!)),
        ) ?? of((_, a) => a.k !== 'no')
      ); // better unwashed than without trousers
    };
    let outfit: Scored | null = null;
    if (fixed?.length) {
      const o: Outfit = {};
      for (const id of fixed) {
        const i = s.items.find(x => x.id === id);
        if (i) {
          o[slot(i)] = i;
        }
      }
      if (fixes) {
        const x = put(o);
        outfit = x && { score: 0, o: x, ids: pieces(x).map(i => i.id) };
      } else if (pieces(o).length) {
        outfit = { score: 0, o, ids: pieces(o).map(i => i.id) };
      }
    }
    outfit ??= best();
    for (const i of outfit ? pieces(outfit.o) : []) {
      if (!fresh(i)) {
        stale.push({ d, item: i });
      }
      packed.add(i.id);
      worn[i.id] = (worn[i.id] ?? 0) + 1;
      gone.set(i.id, (gone.get(i.id) ?? 0) + takes(i, sweat));
    }
    days.push({ d, occ, at, outfit });
    if (washed.has(d)) {
      for (const i of s.items) {
        if (gone.get(i.id) && (skin(i) || left(i) < 1) && !dryClean(i)) {
          gone.delete(i.id);
          dry.set(i.id, dryBy(i, d));
        }
      }
    }

    /** A chosen outfit with what breaks a rule replaced. What is right stays as it was chosen. */
    function put(o: Outfit): Outfit | null {
      const wrong = pieces(o).flatMap(i => {
        const why = stays(i, not)
          ? ('left' as const)
          : av.get(i.id)!.k === 'no'
            ? ('away' as const)
            : wet(i)
              ? ('wet' as const)
              : !fresh(i)
                ? ('worn' as const)
                : null;
        return why ? [{ i, why }] : [];
      });
      const bad = new Set(wrong.map(x => slot(x.i)));
      const bare = (['top', 'bottom', 'shoes'] as Slot[]).filter(
        k => !o[k] && !(o.full && k !== 'shoes'),
      );
      const cold = ctx.temp < 10 && !o.outer;
      if (!wrong.length && !bare.length && !cold) {
        return o;
      }
      const lock: NonNullable<Opts['lock']> = {};
      const whole = !!o.full;
      for (const k of SLOTS) {
        if (o[k] && !bad.has(k)) {
          lock[k] = o[k];
        } else if (!o[k] && !(bare as string[]).includes(k) && !(k === 'outer' && cold)) {
          lock[k] = null;
        }
      }
      if (whole) {
        if (bad.has('full')) {
          delete lock.full;
        }
        delete lock.top;
        delete lock.bottom;
        if (!bad.has('full')) {
          lock.top = null;
          lock.bottom = null;
        }
      } else if (!o.top && !o.bottom) {
        delete lock.full;
      }
      const x = best(lock)?.o;
      if (!x) {
        const n = { ...o };
        for (const w of wrong) {
          if (w.why !== 'worn') {
            delete n[slot(w.i)];
            fixes!.push({ d, why: w.why, item: w.i });
          }
        }
        return upper(n) ? n : null;
      }
      for (const w of wrong) {
        const to = x[slot(w.i)] ?? (slot(w.i) === 'full' ? upper(x) : undefined);
        if (to?.id !== w.i.id) {
          fixes!.push({ d, why: w.why, item: w.i, ...(to && { to }) });
        }
      }
      for (const k of [...bare, ...(cold ? ['outer' as Slot] : [])]) {
        if (x[k]) {
          fixes!.push({ d, why: 'bare', to: x[k] });
        }
      }
      return x;
    }
  }
  const list = [...packed]
    .map(id => s.items.find(i => i.id === id)!)
    .filter(Boolean)
    .sort((a, b) => SLOTS.indexOf(slot(a)) - SLOTS.indexOf(slot(b)));
  const wash = list.flatMap(i => {
    const a = av.get(i.id)!;
    return a.k === 'wash' ? [{ i, by: a.by! }] : [];
  });
  // underwear and socks for every day. With a wash on the way for the days until then and one to spare, eight at most
  let long = 0;
  let run = 0;
  for (let d = 0; d < trip.days; d++) {
    long = Math.max(long, ++run);
    if (washed.has(d)) {
      run = 0;
    }
  }
  const sets = washed.size ? Math.min(8, long + 1) : trip.days;
  const swims = Object.values(how.what ?? {}).some(x => SWIM.test(x));
  const basics = [
    { what: UNDER, n: sets },
    { what: 'Sleepwear', n: Math.max(1, Math.ceil(long / 5)) },
    ...(swims ? [{ what: 'Swimwear', n: 1 }] : []),
  ];
  return {
    days,
    list,
    worn,
    stale,
    wash,
    by: wash.length ? Math.min(...wash.map(x => x.by)) : null,
    basics,
  };
}
const UNDER = 'Underwear and socks';
/** One line of a packing list in words: "5 underwear, 5 pairs of socks", "pyjamas". */
export const basicText = (b: { what: string; n: number }) =>
  b.what === UNDER
    ? `${b.n} underwear, ${b.n} ${b.n === 1 ? 'pair' : 'pairs'} of socks`
    : b.what === 'Sleepwear'
      ? b.n === 1
        ? 'pyjamas'
        : `${b.n} pairs of pyjamas`
      : b.n === 1
        ? b.what.toLowerCase()
        : `${b.n} ${b.what.toLowerCase()}`;
const SWIM = /\b(beach|swim|pool|surf|snorkel|div(e|ing)|sauna|spa)/i;
export interface WashTask {
  items: Item[];
  by: number;
  title: string;
  at: number;
  link: string;
  must: boolean;
}
/** Everything that has to be washed for something coming up, earliest deadline first. What is still to be worn before that joins once it has been worn. */
export function washTasks(s: State, days = 10, up = upcoming(s, days)): WashTask[] {
  const out: WashTask[] = [];
  const add = (id: string, need: Item[], t: Omit<WashTask, 'items' | 'by'>) => {
    const used = usedBy(s, t.at, id);
    const can = availFor(s, t.at, id);
    const items = need.filter(i => (used.get(i.id)?.end ?? 0) <= s.now);
    const by = Math.min(...items.map(i => can(i).by ?? Infinity));
    if (by < Infinity) {
      out.push({ ...t, items, by });
    }
  };
  for (const p of up) {
    if (p.answer.wash) {
      add(p.plan.id, p.answer.wash.need, {
        title: p.plan.title,
        at: p.plan.at,
        link: '#plan',
        must: !p.answer.ready.length || !!p.plan.ids?.length,
      });
    }
  }
  for (const t of s.trips) {
    if (
      (t.state ?? 'planned') === 'planned' &&
      t.from > s.now &&
      t.from < s.now + (days + 4) * DAY
    ) {
      const k = pack(s, t);
      if (k.by) {
        add(
          t.id,
          k.wash.map(x => x.i),
          { title: t.place, at: t.from, link: '#trip-' + t.id, must: true },
        );
      }
    }
  }
  return out.sort((a, b) => a.by - b.by);
}

/* ---------- gaps and style ---------- */
export const SCENES: ({ id: string; label: string; occ: Occasion } & Weather)[] = [
  { id: 'cold-work', label: 'Cold office day', occ: 'smartcasual', temp: 5, rain: false },
  { id: 'wet-smart', label: 'Wet evening out', occ: 'smartcasual', temp: 7, rain: true },
  { id: 'street', label: 'Street, winter', occ: 'street', temp: 7, rain: false },
  { id: 'casual', label: 'Casual weekend', occ: 'casual', temp: 8, rain: false },
  { id: 'spring', label: 'Mild spring day', occ: 'casual', temp: 16, rain: false },
  { id: 'summer', label: 'Warm dinner', occ: 'smartcasual', temp: 23, rain: false },
  { id: 'formal', label: 'Smart event', occ: 'smart', temp: 14, rain: false },
];
const GOOD = 9.1;
/** Good looks for one situation: which visible top, layer below and bottom. Coat and shoes decide whether a look works, but do not make it a different look. */
function goodLooks(items: Item[], sc: (typeof SCENES)[number], must?: Item) {
  const ctx: Ctx = { ...sc, now: Date.now() };
  const clean = items.map(i => ({ ...i, last: 0 }));
  const p = pools(clean, ctx, () => true, {});
  const set = new Set<string>();
  if (must) {
    if (Math.abs(dressy(must) - target(ctx).f) > 2) {
      return set;
    }
    p[slot(must)] = [must];
    if (slot(must) === 'full') {
      p.top = [];
    }
    if (['top', 'bottom'].includes(slot(must))) {
      p.full = [];
    }
  }
  if (sc.temp >= 21) {
    if (must && ['mid', 'outer'].includes(slot(must))) {
      return set;
    }
    p.mid = [];
    p.outer = [];
  }
  const outer = p.outer.length ? p.outer : [null];
  const mids = must && slot(must) === 'mid' ? p.mid : [null, ...p.mid];
  const test = (o: Outfit) => {
    const k = [upper(o)?.id, o.top?.id, o.bottom?.id].join('|');
    if (!set.has(k) && score(o, ctx) >= GOOD) {
      set.add(k);
    }
  };
  for (const shoes of p.shoes) {
    for (const mid of mids) {
      for (const out of outer) {
        for (const top of p.top) {
          for (const bottom of p.bottom) {
            test({ top, bottom, shoes, ...(mid && { mid }), ...(out && { outer: out }) });
          }
        }
        for (const full of p.full) {
          test({ full, shoes, ...(mid && { mid }), ...(out && { outer: out }) });
        }
      }
    }
  }
  return set;
}
export const similar = (a: Item, b: Item) =>
  a.type === b.type && sameColour(a.hex, b.hex) && Math.abs(dressy(a) - dressy(b)) < 0.5;
/** total: looks that become good and were not before. per: the same, by situation. */
export interface Idea {
  item: Item;
  key: string;
  total: number;
  per: Record<string, number>;
  value: number;
  best: (typeof SCENES)[number];
  with: Scored | null /** why it suits this person, best reason first */;
  why: string[];
}
/** What to buy next: only what suits this person, scored by how many new good outfits it makes with what is already owned, weighted to thin spots. */
export function gaps(s: Pick<State, 'items' | 'settings'>, candidates: Item[]) {
  const own = s.items.filter(i => !i.home && !i.sport && i.status !== 'away');
  const had = SCENES.map(sc => goodLooks(own, sc));
  const scenes = SCENES.map((sc, j) => ({ ...sc, n: had[j].size }));
  const p = person(s.items, s.settings);
  const fits = candidates
    .map(c => (c.id.startsWith('advice-') ? c : tailored(c, p)))
    .filter(c => !own.some(o => similar(o, c)))
    .map(item => ({ item, v: judge(item, p) }))
    .filter(x => !x.v.no);
  const ideas = fits
    .map(({ item, v }): Idea => {
      const per = scenes.map((sc, j) => ({
        sc,
        n: [...goodLooks(own, sc, item)].filter(k => !had[j].has(k)).length,
      }));
      const worth = (x: (typeof per)[number]) => x.n / (4 + x.sc.n);
      const best = [...per].sort((a, b) => worth(b) - worth(a))[0].sc;
      return {
        item,
        key: item.id,
        total: per.reduce((a, x) => a + x.n, 0),
        per: Object.fromEntries(per.map(x => [x.sc.id, x.n])),
        value:
          per.reduce((a, x) => a + worth(x), 0) *
          Math.max(0.15, 1 + v.v * 0.8) *
          (item.id.startsWith('advice-') ? 1.5 : 1),
        best,
        with: null,
        why: whyNotes(v),
      };
    })
    .filter(c => c.total > 0)
    .sort((a, b) => b.value - a.value);
  for (const d of ideas.slice(0, 8)) {
    d.with =
      outfits(
        [...own, d.item],
        { ...d.best, now: Date.now(), person: p },
        { n: 1, lock: { [slot(d.item)]: d.item } },
      )[0] ?? null;
  }
  return { scenes, ideas };
}
/** 1 for linen in the cold and wool coats in the heat: worth buying, but after everything that can be worn now. feels: how the coming days feel, in °C. */
export const offSeason = (i: Item, feels?: number) =>
  feels === undefined
    ? 0
    : +(feels < 14
        ? i.texture === 'linen' ||
          i.type === 'sandal' ||
          i.type === 'shorts' ||
          i.type === 'swimwear'
        : feels > 21 &&
          (['coat', 'boot', 'beanie', 'scarf', 'gloves', 'roll'].includes(i.type) ||
            (i.comp.some(c => c.fibre === 'wool') && slot(i) !== 'bottom')));
export function styleOf(items: Item[]) {
  const own = items.filter(i => !i.home && !i.sport && !['extra', 'base'].includes(slot(i)));
  if (own.length < 3) {
    return null;
  }
  const w = (i: Item) => 1 + (i.total || 0);
  const sum = own.reduce((a, i) => a + w(i), 0);
  const f = own.reduce((a, i) => a + dressy(i) * w(i), 0) / sum;
  const loud = own.filter(i => !isNeutral(i.hex)).reduce((a, i) => a + w(i), 0) / sum;
  const tex = own.filter(chunky).length / own.length;
  const pat = own.filter(patterned).length / own.length;
  return {
    f,
    loud,
    tex,
    pat,
    words: [
      loud < 0.25 ? 'Quiet colours' : 'Colourful',
      tex > 0.45 ? 'textured cloth' : 'smooth cloth',
      pat < 0.15 ? 'almost no pattern' : 'some pattern',
      f < 2.4 ? 'mostly casual' : f < 3.3 ? 'smart-casual' : 'dressy',
    ],
    colours: own
      .map(i => ({ hex: i.hex, w: w(i) / sum, name: i.colour }))
      .sort((a, b) => hsl(a.hex).l - hsl(b.hex).l),
    unworn: own.filter(i => (i.last ?? i.bought ?? i.created) < Date.now() - 180 * DAY),
  };
}

/* ---------- fit ---------- */
type Band = [tight: number, from: number, to: number, loose: number];
export interface FitRow {
  part: string;
  diff: number;
  k: 'tight' | 'snug' | 'good' | 'roomy' | 'loose';
  band: Band;
  text: string;
  fix: string;
}
const CHEST: Partial<Record<GarmentType, Band>> = {
  tee: [2, 6, 16, 24],
  polo: [2, 6, 16, 24],
  shirt: [4, 8, 18, 26],
  roll: [-4, 0, 10, 18],
  knit: [2, 6, 18, 28],
  cardigan: [2, 6, 18, 28],
  hoodie: [8, 14, 26, 34],
  overshirt: [8, 12, 24, 32],
  blazer: [6, 9, 15, 20],
  gilet: [6, 10, 22, 30],
  coat: [10, 16, 28, 36],
  jacket: [10, 14, 28, 36],
  shell: [10, 16, 30, 40],
  dress: [0, 4, 12, 20],
  jumpsuit: [2, 6, 16, 24],
};
/** Garment against body, in cm. What a tailor can and cannot change follows published menswear alteration limits. */
export const stretchy = (i: { type: GarmentType; comp?: Item['comp'] }) =>
  i.type === 'leggings' ||
  (i.comp ?? []).some(c => /elast|spandex|lycra/i.test(c.fibre) && c.pct >= 1);
export function fit(i: Pick<Item, 'type' | 'fit'> & { comp?: Item['comp'] }, b?: Body) {
  const g = i.fit;
  const rows: FitRow[] = [];
  if (!g || !b) {
    return null;
  }
  const give = i.type === 'leggings' ? 14 : stretchy(i) ? 3 : 0;
  const loose = ([a, x, y, z]: Band): Band => [a - give, x - give, y, z];
  const whole = slot(i) === 'full'; // stretch cloth fits below body size
  const say = (
    part: string,
    diff: number,
    band: Band,
    fixes: Partial<Record<FitRow['k'] | 'any', string>>,
    words: Record<FitRow['k'], string>,
  ) => {
    const [a, x, y, z] = band;
    const k =
      diff < a ? 'tight' : diff < x ? 'snug' : diff <= y ? 'good' : diff <= z ? 'roomy' : 'loose';
    rows.push({
      part,
      diff: Math.round(diff * 10) / 10,
      k,
      band,
      text: words[k],
      fix: k === 'good' ? '' : (fixes[k] ?? fixes.any ?? ''),
    });
  };
  const ch = CHEST[i.type];
  if (g.chest && b.chest && ch) {
    say(
      'Chest',
      g.chest * 2 - b.chest,
      loose(ch),
      { tight: 'Size up', snug: '', roomy: 'Can be taken in', loose: 'Size down' },
      { tight: 'Too tight', snug: 'Snug', good: 'Good', roomy: 'Relaxed', loose: 'Too wide' },
    );
  }
  if (g.shoulder && b.shoulder) {
    say(
      'Shoulders',
      g.shoulder - b.shoulder,
      [-2, -1, ['hoodie', 'tee', 'coat'].includes(i.type) ? 4 : 2, 6],
      { any: 'Not alterable' },
      {
        tight: 'Too narrow',
        snug: 'Slightly narrow',
        good: 'Good',
        roomy: 'Dropped',
        loose: 'Too wide',
      },
    );
  }
  if (g.sleeve && g.sleeve > 40 && b.arm && g.sleeve > b.arm - 9) {
    say(
      'Sleeves',
      g.sleeve - b.arm + Math.max(0, ((g.shoulder ?? b.shoulder ?? 0) - (b.shoulder ?? 0)) / 2),
      [-4, -1.5, 2, 4],
      { roomy: 'Can be shortened', loose: 'Can be shortened', tight: 'Not alterable', snug: '' },
      {
        tight: 'Too short',
        snug: 'Slightly short',
        good: 'Good',
        roomy: 'Slightly long',
        loose: 'Too long',
      },
    );
  }
  if (g.waist && b.waist && whole) {
    say(
      'Waist',
      g.waist - b.waist,
      loose([0, 3, 14, 22]),
      { tight: 'Size up', snug: '', roomy: 'Can be taken in', loose: 'Can be taken in' },
      { tight: 'Too tight', snug: 'Snug', good: 'Good', roomy: 'Relaxed', loose: 'Too wide' },
    );
  } else if (g.waist && b.waist) {
    say(
      'Waist',
      g.waist - b.waist,
      loose([-2, 0, 3, 6]),
      {
        tight: b.waist - g.waist <= 2.5 ? 'Can be let out' : 'Size up',
        snug: '',
        roomy: 'Can be taken in',
        loose: g.waist - b.waist <= 6.8 ? 'Can be taken in' : 'Size down',
      },
      { tight: 'Too tight', snug: 'Snug', good: 'Good', roomy: 'Needs a belt', loose: 'Too wide' },
    );
  }
  if (g.hip && b.hip) {
    say(
      'Hips',
      g.hip - b.hip,
      loose([-1, 2, 9, whole || i.type === 'skirt' ? 40 : 16]),
      { tight: 'Size up', loose: '' },
      { tight: 'Too tight', snug: 'Snug', good: 'Good', roomy: 'Relaxed', loose: 'Very wide' },
    );
  }
  if (g.inseam && g.inseam > 40 && b.inseam) {
    say(
      'Leg',
      g.inseam - b.inseam,
      i.type === 'leggings' ? [-18, -12, 2, 5] : [-5, -2, 2, 4],
      {
        roomy: 'Can be hemmed',
        loose: 'Can be hemmed',
        tight: 'Can be let down up to 2.5 cm',
        snug: '',
      },
      {
        tight: 'Too short',
        snug: 'Slightly short',
        good: 'Good',
        roomy: 'Slightly long',
        loose: 'Too long',
      },
    );
  }
  if (!rows.length) {
    return null;
  }
  const bad = rows.filter(r => r.k === 'tight' || r.k === 'loose');
  const hard = bad.filter(r => !/shorten|hem|can be taken in|can be let/i.test(r.fix));
  return {
    rows,
    verdict: !bad.length ? 'Fits' : !hard.length ? 'Needs altering' : 'Does not fit',
    ok: !bad.length,
    fixable: !!bad.length && !hard.length,
  };
}
/** The better test: how does it differ from the one you own that fits best? In cm around the garment. */
export function compare(i: Pick<Item, 'fit'>, ref?: Pick<Item, 'fit'>) {
  if (!i.fit || !ref?.fit) {
    return null;
  }
  const names: [keyof GarmentFit, string, number][] = [
    ['chest', 'Chest', 2],
    ['waist', 'Waist', 1],
    ['hip', 'Hips', 1],
    ['shoulder', 'Shoulders', 1],
    ['sleeve', 'Sleeves', 1],
    ['length', 'Length', 1],
    ['inseam', 'Leg', 1],
    ['rise', 'Rise', 1],
    ['hem', 'Hem', 2],
  ];
  // a short sleeve against a long one says nothing about fit; the same goes for shorts against trousers
  const alike = (k: keyof GarmentFit) =>
    !['sleeve', 'inseam'].includes(k) || i.fit![k]! > 40 === ref.fit![k]! > 40;
  const rows = names
    .filter(([k]) => i.fit![k] && ref.fit![k] && alike(k))
    .map(([k, part, m]) => {
      const d = (i.fit![k]! - ref.fit![k]!) * m;
      const a = Math.abs(d);
      return {
        part,
        d: Math.round(d * 10) / 10,
        k: a <= 2 ? ('same' as const) : a <= 5 ? ('noticeable' as const) : ('size' as const),
      };
    });
  if (!rows.length) {
    return null;
  }
  return {
    rows,
    text: rows.some(r => r.k === 'size')
      ? 'A size apart'
      : rows.some(r => r.k === 'noticeable')
        ? 'Nearly the same'
        : 'Same',
  };
}

/* ---------- small talk: "dinner on friday at 8" ---------- */
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS =
  'jan(?:uary)?\\b|feb(?:ruary)?\\b|mar(?:ch)?\\b|apr(?:il)?\\b|may\\b|june?\\b|july?\\b|aug(?:ust)?\\b|sept?(?:ember)?\\b|oct(?:ober)?\\b|nov(?:ember)?\\b|dec(?:ember)?\\b';
const MONTHS_3 = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];
export function parseAsk(
  text: string,
  now = Date.now(),
): { occ: Occasion | null; at: number | null; title: string } {
  const t = text.toLowerCase();
  const occ = styleIn(t);
  const what = eventIn(t);
  const d = new Date(now);
  let set = false;
  let h: number | null = null;
  let m = 0;
  const wd = DAYS.findIndex(x => new RegExp(`\\b${x.slice(0, 3)}(${x.slice(3)})?s?\\b`).test(t));
  if (/\btomorrow\b/.test(t)) {
    d.setDate(d.getDate() + 1);
    set = true;
  } else if (/\b(tonight|today|this evening)\b/.test(t)) {
    set = true;
  } else if (wd >= 0) {
    d.setDate(d.getDate() + ((wd - d.getDay() + 7) % 7 || 7));
    set = true;
  } else {
    const x = t.match(/\bin (\d+) days?\b/);
    if (x) {
      d.setDate(d.getDate() + +x[1]);
      set = true;
    }
  }
  // "9 january", "jan 9th": a date said outright beats a weekday
  const dm = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTHS})`));
  const md = dm
    ? null
    : t.match(new RegExp(`\\b(${MONTHS})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)`));
  const dn = dm ? +dm[1] : md ? +md[2] : 0;
  if (dn > 0 && dn < 32) {
    d.setTime(new Date(now).setMonth(MONTHS_3.indexOf((dm ? dm[2] : md![1]).slice(0, 3)), dn));
    if (d.getTime() < now - DAY) {
      d.setFullYear(d.getFullYear() + 1);
    }
    set = true;
  }
  const tm =
    t.match(/\b(?:at |around )?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) ??
    t.match(/\b(?:at|around)\s+(\d{1,2})(?::(\d{2}))?\b/) ??
    t.match(/\b(\d{1,2}):(\d{2})\b/);
  if (tm) {
    h = +tm[1];
    m = +(tm[2] ?? 0);
    if (tm[3] === 'pm' && h < 12) {
      h += 12;
    }
    if (tm[3] === 'am' && h === 12) {
      h = 0;
    }
    if (
      !tm[3] &&
      (h < (what === 'work' || what === 'sport' ? 6 : 8) ||
        (h < 12 && /\b(tonight|evening|dinner|drinks|pub|theatre|concert|party)\b/.test(t)))
    ) {
      h += 12;
    }
    set = true;
  }
  const evening = /\b(tonight|evening|dinner|date|drinks|pub|theatre|concert|party)\b/.test(t);
  if (set) {
    d.setHours(
      h ?? (evening ? 19 : what === 'work' ? 9 : 11),
      h === null ? (evening ? 30 : 0) : m,
      0,
      0,
    );
    if (d.getTime() < now - HOUR) {
      if (h !== null && wd < 0) {
        d.setDate(d.getDate() + 1);
      } else {
        d.setTime(now);
      }
    }
  }
  // the title keeps what it is and drops when it is: "dinner on friday at 8" becomes "Dinner"
  const rest = text
    .replace(
      new RegExp(
        `\\b(?:on\\s+)?(?:the\\s+)?(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})|(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!:))`,
        'gi',
      ),
      ' ',
    )
    .replace(
      /\b(?:(?:on|this|next)\s+)?(?:mon|tue|tues|wed|wednes|thu|thurs|fri|sat|satur|sun)(?:day)?s?\b(?:\s+(?:morning|afternoon|evening|night))?/gi,
      ' ',
    )
    .replace(
      /\b(?:tomorrow|today|tonight|this\s+(?:morning|afternoon|evening))\b(?:\s+(?:morning|afternoon|evening|night))?|\bin\s+\d+\s+days?\b/gi,
      ' ',
    )
    .replace(
      /\b(?:at\s+|around\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b|\b(?:at|around)\s+\d{1,2}(?::\d{2})?\b|\b\d{1,2}:\d{2}\b/gi,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .replace(/^[\s,]+|(?:[\s,.!?]|\b(?:on|at|in|for|around)$)+$/gi, '')
    .trim();
  return {
    occ,
    at: set ? d.getTime() : null,
    title: cap(rest || text.trim().replace(/[.!?]+$/, '')).slice(0, 80),
  };
}

/* ---------- prices ---------- */
const digits = (c: string) => {
  try {
    return (
      new Intl.NumberFormat('en', { style: 'currency', currency: c }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
};
/** An amount in another currency, or null when there is no rate for one of the two. */
export function convert(v: number, from: string, to: string, r?: Rates | null): number | null {
  if (from === to) {
    return v;
  }
  const of = (c: string) => (c === 'EUR' ? 1 : r?.of[c]);
  const a = of(from);
  const b = of(to);
  if (!r || !a || !b) {
    return null;
  }
  const k = 10 ** digits(to);
  return Math.round((v / a) * b * k) / k;
}
