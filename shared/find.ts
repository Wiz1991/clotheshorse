// Which garment somebody means: "the green shirt", "that old Uniqlo tee with the band on it". Used by the assistant with and without a model. It says how sure it is, and is only sure when one piece clearly fits all the words.

import { hsl, lookOf, slot } from './logic.ts';
import { toneOf } from './stylist.ts';
import type { GarmentType, Item, Slot, Tone } from './types.ts';

export interface Hit {
  item: Item /** 0 to 1 */;
  score: number;
}
export interface Found {
  hits: Hit[] /** one piece is meant, beyond doubt */;
  sure: boolean /** words that fit none of the hits */;
  missed: string[];
}
const of =
  (...s: Slot[]) =>
  (t: GarmentType) =>
    s.includes(slot({ type: t }));
/** What the pictures say about a piece, and what the person calls it. The format is agreed with adding clothes; both are missing on older pieces. */
export interface Described {
  labels?: {
    says?: { text: string; where?: string }[];
    logos?: string[];
    shows?: string[];
    shade?: string[];
    surface?: string[];
    wear?: string[];
    details?: string[];
    kinds?: string[];
  };
  calls?: string[];
}
type Is = GarmentType[] | ((t: GarmentType) => boolean);
/** How people call things: what it says, and what they often mean by it as well. Longer names first. */
const KINDS: [RegExp, Is, GarmentType[]?][] = [
  [/t[- ]?shirts?|tee[- ]?shirts?|tees?|tank tops?/, ['tee']],
  [/sweat ?shirts?/, ['knit', 'hoodie']],
  [/polo ?shirts?|polos?/, ['polo'], ['tee', 'shirt']],
  [/over ?shirts?/, ['overshirt']],
  [/(?:roll|turtle|polo)[- ]?necks?/, ['roll'], ['knit']],
  [/shirts?|blouses?/, ['shirt'], ['tee', 'polo', 'overshirt']],
  [/jumpers?|sweaters?|pullovers?|knitwear/, ['knit'], ['cardigan', 'roll', 'hoodie']],
  [/cardigans?/, ['cardigan']],
  [/hood(?:ie|y|ies)s?/, ['hoodie']],
  [/suit jackets?|blazers?|suits?/, ['blazer']],
  [/rain ?(?:jackets?|coats?)|anoraks?|shells?/, ['shell'], ['jacket', 'coat']],
  [/gilets?|body ?warmers?|vests?/, ['gilet'], ['tee']],
  [/jackets?/, ['jacket', 'shell'], ['coat', 'blazer', 'overshirt']],
  [/(?:over|trench |puffer )?coats?/, ['coat'], ['jacket', 'shell']],
  [
    /sweat ?pants|jogg(?:ers|ing (?:bottoms|pants))|track ?(?:suit )?(?:bottoms|pants)|sweats/,
    ['sweats'],
    ['trousers'],
  ],
  [/leggings/, ['leggings']],
  [/jeans/, ['jeans']],
  [/chinos/, ['chinos'], ['trousers']],
  [/swim(?:wear|ming trunks| shorts)|trunks/, ['swimwear'], ['shorts']],
  [/shorts/, ['shorts']],
  [/trousers|pants|slacks/, ['trousers', 'chinos'], ['jeans', 'sweats']],
  [/skirts?/, ['skirt']],
  [/dress(?:es)?/, ['dress']],
  [/jump ?suits?|overalls/, ['jumpsuit']],
  [/trainers?|sneakers?|running shoes/, ['sneaker']],
  [/boots?/, ['boot']],
  [/loafers?|dress shoes|smart shoes|brogues/, ['loafer']],
  [/sandals?|flip ?flops/, ['sandal']],
  [/heels?/, ['heel']],
  [/shoes?/, of('shoes')],
  [/beanies?/, ['beanie']],
  [/caps?/, ['cap'], ['beanie']],
  [/hats?/, ['beanie', 'cap']],
  [/scar(?:f|fs|ves)/, ['scarf']],
  [/gloves?/, ['gloves']],
  [/belts?/, ['belt']],
  [/bags?|backpacks?|rucksacks?/, ['bag']],
  [/pyjamas|pajamas|pjs/, ['sleepwear']],
  [/tops?/, of('top', 'mid')],
  [/bottoms/, of('bottom')],
];
const is = (x: Is, t: GarmentType) => (typeof x === 'function' ? x(t) : x.includes(t));
const TONE: Record<string, [Tone[], Tone[]]> = {
  white: [['white'], ['cream']],
  cream: [['cream'], ['white', 'beige']],
  beige: [['beige'], ['cream', 'brown']],
  sand: [['beige'], ['cream']],
  tan: [['beige', 'brown'], []],
  camel: [['beige', 'brown'], []],
  khaki: [['beige', 'olive'], ['green']],
  brown: [['brown'], ['beige']],
  grey: [['grey', 'charcoal'], []],
  charcoal: [['charcoal'], ['grey', 'black']],
  black: [['black'], ['charcoal']],
  navy: [['navy'], ['blue']],
  blue: [['blue', 'navy', 'sky'], ['teal']],
  teal: [['teal'], ['green', 'blue']],
  petrol: [['teal'], ['blue', 'green']],
  green: [['green', 'olive'], ['teal']],
  olive: [['olive'], ['green']],
  yellow: [['yellow'], ['orange']],
  orange: [['orange'], ['red', 'yellow']],
  red: [['red'], ['burgundy']],
  burgundy: [['burgundy'], ['red']],
  maroon: [['burgundy'], ['red']],
  pink: [['pink'], ['red']],
  purple: [['purple'], ['pink']],
};
/** Said without saying which one. Words about age or love still count where somebody wrote them down. */
const FILL = new Set(
  'the my that this those these a an of i im ive am is are was be it its one ones with on in at to for from and or also always usually often wear wearing wore worn have had got get just really some pair which who where when has text written something thing kind like home home house now again still only say says said saying remember called named know reads'.split(
    ' ',
  ),
);
const WEAK = new Set(
  'old new favourite favorite nice good big small comfy cosy cozy warm thick thin washed out faded'.split(
    ' ',
  ),
);
const plainly = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’]/g, '')
    .replace(/\bgray/g, 'grey')
    .replace(/[^\p{L}\p{N}-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(w => w && !FILL.has(w));
/** The kinds somebody names when that is all they say: "boots". Null when there is more to it, or none. */
export function kindOnly(words: string): GarmentType[] | null {
  const w = plainly(words)
    .filter(x => !WEAK.has(x))
    .join(' ');
  const k = KINDS.find(x => new RegExp(`^(?:${x[0].source})$`).test(w));
  return k && Array.isArray(k[1]) ? k[1] : null;
}
export const namesKind = (words: string) => {
  const w = ` ${plainly(words).join(' ')} `;
  return KINDS.some(k => new RegExp(` (?:${k[0].source}) `).test(w));
};
const UNKEPT =
  / (?:socks?|tights|stockings|underwear|undies|underpants|undershirts?|boxers?(?: (?:shorts|briefs))?|briefs|panties|knickers|thongs?|bras?|bralettes?)(?= )/g;
/** Only socks or underwear, which are not kept here. "Sock boots" are boots. */
export const namesUnkept = (words: string) => {
  const w = ` ${plainly(words).join(' ')} `;
  const rest = w.replace(UNKEPT, ' ');
  return rest !== w && !namesKind(rest);
};
const LIKE: [RegExp, (i: Item) => boolean][] = [
  [/^strip/, i => i.pattern === 'stripe'],
  [/^(check|plaid|tartan)/, i => i.pattern === 'check'],
  [/^(print|graphic|logo|picture|slogan)/, i => i.pattern === 'print'],
  [/^(corduroy|cord)$/, i => i.texture === 'cord'],
  [/^denim$/, i => i.texture === 'denim' || i.type === 'jeans'],
  [/^wool/, i => (i.comp ?? []).some(c => /wool/i.test(c.fibre))],
  [/^plain$/, i => i.pattern === 'plain'],
  [/^cable/, i => i.texture === 'cable'],
  [/^leather$/, i => i.texture === 'leather'],
  [/^fleece$/, i => i.texture === 'fleece'],
];
/** One letter wrong, missing or too many in a longer word: speech and typing do that. */
function near(a: string, b: string) {
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) {
    return false;
  }
  let i = 0;
  let j = 0;
  let off = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      if (off++) {
        return false;
      }
      if (a.length >= b.length) {
        i++;
      }
      if (b.length >= a.length) {
        j++;
      }
    }
  }
  return off + (a.length - i) + (b.length - j) <= 1;
}
const stem = (w: string) => w.replace(/s$/, '');
const parts = new WeakMap<Item, { t: string; v: number }[]>();
/** Words from the labels with their weight: what is printed on a piece says more than how worn it looks. */
const labelTexts = (item: Item & Described): [string, number][] => {
  const labels = item.labels ?? {};
  const join = (words: string[] = []) => words.join(' ');
  return [
    [join(item.calls), 1],
    [join(labels.says?.map(print => print.text)), 1],
    [join(labels.logos), 1],
    [join(labels.shows), 0.95],
    [join(labels.shade), 0.95],
    [join(labels.kinds), 0.95],
    [join(labels.details), 0.9],
    [join(labels.surface), 0.85],
    [join(labels.wear), 0.85],
  ];
};
/** They used the name they gave it: "my concert shirt". A name that is only a kind, "my shirt", points at nothing. */
const isCalled = (item: Item & Described, said: string[]) =>
  (item.calls ?? []).some(call => {
    const words = plainly(call);
    return words.some(word => !namesKind(word)) && words.every(word => said.includes(word));
  });
const textOf = (i: Item) => {
  let p = parts.get(i);
  if (!p) {
    parts.set(
      i,
      (p = (
        [
          [i.brand, 1],
          ...labelTexts(i),
          [i.name, 1],
          [(i.tags ?? []).join(' '), 1],
          [lookOf(i), 0.95],
          [i.notes, 0.9],
          [i.colour, 0.9],
          [(i.comp ?? []).map(c => c.fibre).join(' '), 0.8],
          [i.store, 0.7],
        ] as [string | undefined, number][]
      ).map(([t, v]) => ({ t: plainly(t ?? '').join(' '), v }))),
    );
  }
  return p;
};
function word(w: string, i: Item): number {
  if (LIKE.some(([r, f]) => r.test(w) && f(i))) {
    return 0.9;
  }
  const s = stem(w);
  let best = 0;
  for (const { t, v } of textOf(i)) {
    if (v <= best || !t) {
      continue;
    }
    const ws = t.split(' ');
    if (ws.some(x => stem(x) === s || (s.length > 3 && x.startsWith(s)))) {
      best = v;
    } else if (v * 0.8 > best && ws.some(x => near(stem(x), s))) {
      best = v * 0.8;
    }
  }
  return (
    best || (s.length > 4 && textOf(i).some(({ t }) => t.replaceAll(' ', '').includes(s)) ? 0.7 : 0)
  ); // "uni qlo" written in one word, or the other way round
}
/** From here on a word counts as really standing on a piece, not only as similar to something. */
const CLEARLY = 0.85;
/** `home`: they said it is what they wear at home, which speaks for the clothes for there (the ids of the usual ones). */
export function find(words: string, items: Item[], o: { home?: string[] } = {}): Found {
  let rest = ` ${plainly(words).join(' ')} `;
  const kinds: [Is, GarmentType[]][] = [];
  for (const [re, is, also] of KINDS) {
    rest = rest.replace(new RegExp(` (?:${re.source})(?= )`, 'g'), () => {
      kinds.push([is, also ?? []]);
      return ' ';
    });
  }
  const ws = rest.trim().split(' ').filter(Boolean);
  const tones = ws.filter(w => TONE[w]);
  const dark = ws.includes('dark');
  const light = ws.includes('light');
  const other = ws.filter(w => !TONE[w] && w !== 'dark' && w !== 'light');
  const hard = other.filter(w => !WEAK.has(w));
  if (!kinds.length && !tones.length && !hard.length) {
    return { hits: [], sure: false, missed: [] };
  }
  const said = plainly(words);
  const called = new Set(items.filter(item => isCalled(item, said)));
  const explains = (item: Item) =>
    called.has(item) || (hard.length > 0 && hard.every(w => word(w, item) >= CLEARLY));
  // people say shirt for a tee. That counts as right when the other words fit it, unless a real shirt fits them as well
  const hasExactFit =
    kinds.length > 0 && items.some(item => is(kinds[0][0], item.type) && explains(item));
  const all: Hit[] = [];
  const met = new Set<string>();
  for (const i of items) {
    if (called.has(i)) {
      [...hard, ...tones].forEach(w => met.add(w));
      all.push({ item: i, score: 1 });
      continue;
    }
    let got = 0;
    let max = 0;
    if (kinds.length) {
      const [k, also] = kinds[0];
      const loosely = !hasExactFit && explains(i) ? 0.95 : 0.55;
      const v = is(k, i.type) ? 1 : also.includes(i.type) ? loosely : 0;
      if (!v) {
        continue;
      }
      got += 3 * v;
      max += 3;
    }
    const lit = hsl(i.hex).l;
    const shade = +(dark ? lit < 0.42 : lit > 0.6);
    if (dark || light) {
      const k = tones.length ? 0.6 : 1.5;
      got += k * shade;
      max += k;
    }
    for (const w of tones) {
      const [a, b] = TONE[w];
      const t = toneOf(i.hex);
      const said = plainly(i.colour);
      const v = said.includes(w)
        ? 1
        : said.some(x => x.split('-').includes(w))
          ? 0.95
          : a.includes(t)
            ? 0.95
            : b.includes(t)
              ? 0.5
              : 0;
      got += 2 * v;
      max += 2;
      if (v) {
        met.add(w);
      }
    }
    for (const w of other) {
      const v = word(w, i);
      const k = WEAK.has(w) ? 0.5 : 1.5;
      if (v) {
        met.add(w);
      }
      if (!v && k < 1) {
        continue;
      }
      got += k * v;
      max += k;
    }
    if (o.home) {
      max += 0.8;
      if (i.home || o.home.includes(i.id)) {
        got += 0.8;
      }
    }
    if (max && got / max >= 0.4) {
      all.push({ item: i, score: got / max });
    }
  }
  // "the Google shirt": a shirt without Google on it is no equal of the tee that has it
  if (all.some(h => explains(h.item))) {
    for (const h of all) {
      h.score -= explains(h.item) ? 0 : 0.3;
    }
  }
  const usual = (i: Item) => (i.status === 'away' ? -1e4 : 0) + (i.total || 0);
  all.sort((a, b) => b.score - a.score || usual(b.item) - usual(a.item));
  const top = all[0]?.score ?? 0;
  const hits = all.filter(h => h.score >= top - 0.12);
  const missed = [...hard, ...tones].filter(w => !met.has(w));
  // two of the same thing: it does not matter which
  const same = (a: Item, b: Item) =>
    a.type === b.type &&
    a.name === b.name &&
    a.colour === b.colour &&
    a.brand === b.brand &&
    a.size === b.size &&
    (a.look ?? '') === (b.look ?? '');
  return {
    hits: hits.slice(0, 12),
    sure: top >= 0.75 && !missed.length && hits.every(h => same(h.item, hits[0].item)),
    missed,
  };
}
