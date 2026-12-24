// What washes together, on which programme, and how, and what may go in the dryer afterwards. Pure rules, used by server and web.
// Limits come from the care symbols (GINETEX, ISO 3758) and from the manual of the machine. A label is a maximum: cooler, gentler and emptier is always allowed.
// Labels and manuals rarely give a spin speed for a garment, so SPIN holds careful limits of our own. The programme's own maximum still applies.

import { CARE_RULES, hasRule, labelSaysDyeRuns, mustWashAlone } from './care-rules.ts';
import {
  care,
  type Dry,
  hsl,
  isFine,
  isSilk,
  isSynth,
  isWool,
  KG,
  LOADS,
  type LoadKey,
  loadOf,
} from './logic.ts';
import type { Action, Fabric, GarmentType, Item, Machine, Programme } from './types.ts';

export type Cloth = 'cotton' | 'synthetic' | 'delicate' | 'silk' | 'wool' | 'outdoor' | 'down';
const RANK: Record<Action, number> = { normal: 0, mild: 1, verymild: 2 };
const SHARE: Record<Action, number> = { normal: 1, mild: 2 / 3, verymild: 1 / 3 };
const SPIN: Record<Cloth, number> = {
  cotton: 1200,
  synthetic: 800,
  delicate: 600,
  silk: 600,
  wool: 800,
  outdoor: 800,
  down: 1000,
};
/** Programmes that may take a cloth, best first. */
const TAKES: Record<Cloth, Fabric[]> = {
  cotton: ['cotton', 'mixed', 'synthetic', 'delicate'],
  synthetic: ['synthetic', 'mixed', 'delicate'],
  delicate: ['delicate', 'silk'],
  silk: ['silk'],
  wool: ['wool'],
  outdoor: ['outdoor'],
  down: ['down'],
};
const GENERAL: Fabric[] = ['cotton', 'synthetic', 'mixed', 'delicate', 'wool', 'silk'];
const ZIPS = [
  'jeans',
  'chinos',
  'trousers',
  'shorts',
  'hoodie',
  'jacket',
  'shell',
  'gilet',
  'overshirt',
  'skirt',
];
const ROUGH = ['jeans', 'hoodie', 'overshirt', 'jacket', 'sweats'];
const down = (i: Item) => (i.comp ?? []).some(c => /\bdown\b|daune|duvet|plum/i.test(c.fibre));
const denim = (i: Item) => i.type === 'jeans' || i.texture === 'denim';
export const clothOf = (i: Item): Cloth =>
  isWool(i) || care(i).wash === 'wool'
    ? 'wool'
    : isSilk(i)
      ? 'silk'
      : isFine(i)
        ? 'delicate'
        : down(i)
          ? 'down'
          : i.type === 'shell'
            ? 'outdoor'
            : isSynth(i)
              ? 'synthetic'
              : 'cotton';
/** Neither a label nor a fabric is on file. */
export const unknown = (i: Item) => !i.care && !i.comp?.length;
/** How gently it must be handled. The label decides. Where it was not read for the bars under the tub, the cloth does, on the careful side. */
export function actionOf(i: Item): Action {
  const c = i.care;
  const k = clothOf(i);
  if (k === 'wool' || k === 'silk') {
    return 'verymild';
  }
  if (c?.mild !== undefined && k !== 'delicate') {
    return c.mild ? 'mild' : 'normal';
  }
  return k !== 'cotton' ? 'mild' : unknown(i) && !denim(i) ? 'mild' : 'normal';
}
const isDark = (i: Item) => lightness(i) <= 0.72;
const labelled = (i: Item) => i.care?.wash === 'machine';
/** Whether a piece is one of the things a special programme is made for. Rainwear may go with the sportswear when its label allows the machine. */
const IS: Partial<Record<Fabric, (i: Item) => boolean>> = {
  dark: i => isDark(i) && ['cotton', 'synthetic'].includes(clothOf(i)),
  denim: i => denim(i) && isDark(i),
  shirts: i => i.type === 'shirt' && ['cotton', 'synthetic'].includes(clothOf(i)),
  sport: i =>
    (clothOf(i) === 'synthetic' && !!i.sport) || (clothOf(i) === 'outdoor' && labelled(i)),
  outdoor: i => clothOf(i) === 'outdoor',
  down: i => clothOf(i) === 'down',
  wool: i => clothOf(i) === 'wool',
  silk: i => clothOf(i) === 'silk',
  delicate: i => clothOf(i) === 'delicate',
};
const lightness = (i: Item) => hsl(i.hex).l;
const limit = (i: Item) => (unknown(i) ? 30 : (care(i).temp ?? 30));
/** What the label warns about. Without a warning: denim always gives off some dye, anything dark or strong does while it is new. */
const bleeds = (i: Item) =>
  (labelSaysDyeRuns(i) && lightness(i) <= 0.58) ||
  (denim(i) && lightness(i) < 0.45 && lightness(i) > 0.13) ||
  (i.total < 4 && (lightness(i) < 0.35 || (hsl(i.hex).s > 0.5 && lightness(i) < 0.6)));

/** Drying programmes that may take a cloth, best first. Wool and silk only when they are named. */
const DRIES: Record<Cloth, Fabric[]> = {
  cotton: ['cotton', 'mixed', 'synthetic'],
  synthetic: ['synthetic', 'mixed'],
  delicate: ['delicate', 'synthetic'],
  silk: ['silk'],
  wool: ['wool'],
  outdoor: ['outdoor', 'synthetic'],
  down: ['down', 'synthetic'],
};
const mustHang = (i: Item) => hasRule(i, 'line-dry') || hasRule(i, 'dry-flat');
/** The heat a label allows in a dryer: 0 none, 1 low, 2 normal. Without dots it is low, and so it is for whatever is delicate. */
export function heatOf(i: Item): 0 | 1 | 2 {
  const c = care(i);
  return (c.wash !== 'machine' && c.wash !== 'wool') || !c.tumble || mustHang(i)
    ? 0
    : c.heat === 2 && ['cotton', 'synthetic', 'outdoor', 'down'].includes(clothOf(i))
      ? 2
      : 1;
}
/** Every drying programme that is safe for all of these, best first. Low heat suits a piece that may have normal heat, never the other way round. */
export function dryersFor(items: Item[], s?: Dry): Programme[] {
  if (!s?.dryer || !s.dries || !items.length || items.some(i => !heatOf(i))) {
    return [];
  }
  const need = items.some(i => heatOf(i) === 1) ? 1 : 0;
  const kg = weigh(items);
  const press = items.every(i => i.type === 'shirt' && care(i).iron > 0);
  const out: { p: Programme; score: number }[] = [];
  for (const p of s.dries) {
    if (p.use !== 'dry' || RANK[p.action] < need) {
      continue;
    }
    const place = items.map(i =>
      p.special
        ? IS[p.special]?.(i)
          ? 0
          : -1
        : DRIES[clothOf(i)].findIndex(f => p.fabrics.includes(f)),
    );
    if (place.includes(-1)) {
      continue;
    }
    // ready for the cupboard, unless it is all shirts that get ironed. Setting a time by hand comes last
    out.push({
      p,
      score:
        (p.special ? 1.5 : 0) -
        place.reduce((a, b) => a + b, 0) / place.length -
        Math.max(0, RANK[p.action] - need) * 0.8 -
        { cupboard: press ? 1 : 0, iron: press ? 0 : 2, extra: 1.5, time: 2.5 }[
          p.level ?? 'cupboard'
        ] -
        (p.quick ? 3 : 0) -
        (p.kg && kg > p.kg ? 2 : 0) -
        p.unsure.length * 0.5,
    });
  }
  return out.sort((a, b) => b.score - a.score).map(x => x.p);
}
/** Whether a piece goes in the dryer: on which programme, or just true while its programmes are not on file. Wool and silk need a programme that names them. */
export const tumbles = (i: Item, s?: Dry): Programme | true | null =>
  !s?.dryer || !heatOf(i)
    ? null
    : s.dries?.length
      ? (dryersFor([i], s)[0] ?? null)
      : ['wool', 'silk'].includes(clothOf(i))
        ? null
        : true;
/** One turn of the dryer. */
export interface Tumble {
  /** only with drying programmes on file */ programme?: Programme;
  heat: 1 | 2;
  items: Item[];
}
/** What happens to things after the wash: which turns of the dryer, what hangs, what lies flat. A dryer holds less than the drum, so one wash can need several turns. */
export function drying(items: Item[], s?: Dry): { tumble: Tumble[]; hang: Item[]; flat: Item[] } {
  const warm = items.filter(i => tumbles(i, s));
  const rest = items.filter(i => !warm.includes(i));
  const heat = (x: Item[]) => Math.min(...x.map(heatOf)) as 1 | 2;
  const done = (tumble: Tumble[]) => ({
    tumble,
    hang: rest.filter(i => !driesFlat(i)),
    flat: rest.filter(driesFlat),
  });
  if (!warm.length) {
    return done([]);
  }
  if (!s!.dries?.length) {
    return done([{ heat: heat(warm), items: warm }]);
  }
  const groups: { p: Programme; items: Item[] }[] = [];
  for (const i of warm) {
    const p = tumbles(i, s) as Programme;
    const g = groups.find(g => g.p.id === p.id);
    g ? g.items.push(i) : groups.push({ p, items: [i] });
  }
  // one turn for everything when one programme is safe for all of it and it fits
  for (let again = true; again; ) {
    again = false;
    for (const a of groups) {
      for (const b of groups) {
        if (a === b || again) {
          continue;
        }
        const all = warm.filter(i => a.items.includes(i) || b.items.includes(i));
        const p = dryersFor(all, s).find(p => !p.kg || weigh(all) <= p.kg + 0.01);
        if (p) {
          a.p = p;
          a.items = all;
          groups.splice(groups.indexOf(b), 1);
          again = true;
        }
      }
    }
  }
  return done(
    groups.flatMap(({ p, items }) => {
      const turns: Item[][] = [];
      for (const i of items) {
        const t = turns.find(t => weigh([...t, i]) <= (p.kg ?? Infinity) + 0.01);
        t ? t.push(i) : turns.push([i]);
      }
      return turns.map((items): Tumble => ({ programme: p, heat: RANK[p.action] ? 1 : 2, items }));
    }),
  );
}

export interface Setting {
  programme: Programme;
  temp: number;
  spin?: number /** kg this load may weigh */;
  max?: number;
}
export interface Tip {
  text: string;
  ids?: string[];
}
export interface Wash {
  /** stays the same while the pieces do not change group */ id: string;
  cls?: string;
  shade?: 'dark' | 'light';
  k: LoadKey;
  name: string;
  items: Item[];
  kg: number;
  fill: number | null;
  /** only with a machine on file */ set?: Setting /** highest temperature every label allows, or the cooler one that is enough */;
  temp?: number /** highest rpm that is kind to all of it, whatever the machine */;
  spin?: number;
  action?: Action /** the piece whose label sets the temperature */;
  because?: Item;
  detergent?: string;
  tips: Tip[];
  tumble: Tumble[];
  hang: Item[];
  flat: Item[] /** a programme that washes and dries all of it in one go */;
  both?: Setting /** nothing on this machine is safe for it */;
  none?: string /** no label and no fabric */;
  blind: Item[] /** for things to wash by hand: a programme the manual allows for them */;
  also?: Setting;
  /** a figure of the programme still has to be checked */ check?: boolean /** dye could run and which pieces to leave out */;
  dye: Item[];
}
export const weigh = (items: Item[]) => items.reduce((a, i) => a + (KG[i.type] ?? 0.3), 0);

const spinOf = (items: Item[]) =>
  Math.min(...items.map(i => (care(i).mild ? Math.min(800, SPIN[clothOf(i)]) : SPIN[clothOf(i)])));
/** Every programme that is safe for all of these, best first. */
export function safeFor(
  m: Pick<Machine, 'programmes' | 'kg' | 'spins'>,
  items: Item[],
  hand = false,
  use: 'wash' | 'washdry' = 'wash',
): Setting[] {
  const most = Math.min(...items.map(limit));
  const cloths = [...new Set(items.map(clothOf))];
  const want = targetOf(items);
  const kg = weigh(items);
  const out: { s: Setting; score: number }[] = [];
  for (const p of m.programmes) {
    // a manual that names wool or silk has settled how gently the programme moves
    const need = Math.max(
      ...items.map(i => {
        const c = clothOf(i);
        return (c === 'wool' || c === 'silk') && p.fabrics.includes(c)
          ? i.care?.mild
            ? 1
            : 0
          : RANK[actionOf(i)];
      }),
    );
    if (
      p.use !== use ||
      !p.temps.length ||
      RANK[p.action] < need ||
      (hand && !p.fabrics.includes('hand'))
    ) {
      continue;
    }
    // a special programme only takes what it is made for. Anything else has to be named by one of the general kinds
    const only = p.special
      ? [p.special]
      : p.fabrics.some(f => GENERAL.includes(f))
        ? null
        : p.fabrics.filter(f => f !== 'hand');
    const takes = (c: Cloth) => {
      const at = TAKES[c].findIndex(f => p.fabrics.includes(f));
      return at < 0 &&
        c === 'outdoor' &&
        p.fabrics.includes('synthetic') &&
        items.filter(i => clothOf(i) === c).every(labelled)
        ? 2
        : at;
    };
    const place = only
      ? items.every(i => only.some(f => IS[f]?.(i)))
        ? [0]
        : [-1]
      : cloths.map(takes);
    if (place.includes(-1)) {
      continue;
    }
    const ok = p.temps.filter(t => t <= most);
    if (!ok.length) {
      continue;
    }
    const cool = ok.filter(t => t <= want);
    const temp = cool.length ? Math.max(...cool) : Math.min(...ok);
    const tops = Math.min(p.spin ?? Infinity, spinOf(items));
    const choice = m.spins.filter(x => x <= tops);
    const spin = choice.length
      ? Math.max(...choice)
      : p.spin === undefined && !m.spins.length
        ? undefined
        : Number.isFinite(tops)
          ? tops
          : undefined;
    const room = [p.kg, m.kg && m.kg * SHARE[p.action]].filter((x): x is number => !!x);
    const max = room.length ? Math.round(Math.min(...room) * 10) / 10 : undefined;
    // closest in cloth, temperature and movement; made for exactly this; long enough to clean
    out.push({
      s: { programme: p, temp, ...(spin !== undefined && { spin }), ...(max && { max }) },
      score:
        (only ? 1.5 : 0) -
        (place.reduce((a, b) => a + b, 0) / place.length) * 2 -
        (RANK[p.action] - need) * 1.2 -
        Math.abs(temp - want) / 10 -
        (p.quick ? 3 : 0) -
        (max && kg > max ? 2 : 0) -
        p.unsure.length * 0.5,
    });
  }
  return out.sort((a, b) => b.score - a.score).map(x => x.s);
}
/** Warm enough to clean, and no warmer than the strictest label. Dark dye keeps longer at 30°. */
function targetOf(items: Item[]) {
  const most = Math.min(...items.map(limit));
  const c = items.map(clothOf);
  return Math.min(
    most,
    c.some(x => x !== 'cotton' && x !== 'synthetic') || items.some(i => lightness(i) <= 0.72)
      ? 30
      : 40,
  );
}

interface Group {
  cls: string;
  shade: 'dark' | 'light';
  items: Item[];
  /** the one garment in it, whose label wants a wash of its own */
  alone?: string;
}
/** What a machine without a manual on file can be expected to do. Its names are never shown. */
const USUAL: Pick<Machine, 'programmes' | 'kg' | 'spins'> = {
  spins: [],
  programmes: (
    [
      ['cotton', 'normal', 7, ['cotton', 'mixed']],
      ['synthetic', 'mild', 3.5, ['synthetic', 'mixed', 'outdoor']],
      ['delicate', 'mild', 2, ['delicate', 'down']],
      ['wool', 'verymild', 2, ['wool', 'silk']],
    ] as const
  ).map(([id, action, kg, f]) => ({
    id,
    name: id,
    use: 'wash',
    fabrics: [...f],
    action,
    temps: [0, 20, 30, 40, 60],
    kg,
    unsure: [],
    by: 'you',
  })),
};

/** Sorts everything into washes: what is safe together, on the programme that suits it. Pieces keep the order they come in, so the urgent ones go first when a load has to be split. */
export function washes(items: Item[], machine?: Machine | null, s?: Dry): Wash[] {
  const m = machine && machine.programmes.some(p => p.use === 'wash') ? machine : null;
  const on = m ?? USUAL;
  const by = (k: LoadKey) => items.filter(i => loadOf(i) === k);
  const out: Wash[] = [];
  const drum = items.filter(i => !['hand', 'clean', 'wipe'].includes(loadOf(i)));
  const groups: Group[] = [];
  for (const i of drum) {
    const cls = clothOf(i) === 'cotton' && actionOf(i) !== 'normal' ? 'synthetic' : clothOf(i);
    const shade = lightness(i) > 0.72 ? 'light' : 'dark';
    if (mustWashAlone(i)) {
      groups.push({ cls, shade, items: [i], alone: i.id });
      continue;
    }
    const g = groups.find(g => !g.alone && g.cls === cls && g.shade === shade);
    g ? g.items.push(i) : groups.push({ cls, shade, items: [i] });
  }
  // paler colours stay away from anything that gives off dye
  const running = (g: Group) =>
    g.items.some(bleeds) ||
    (g.cls !== 'wool' &&
      groups.some(
        o => !o.alone && o.shade === g.shade && o.cls !== 'wool' && o.items.some(bleeds),
      ));
  for (const g of [...groups].filter(g => !g.alone && g.shade === 'dark')) {
    if (running(g)) {
      const pale = g.items.filter(i => lightness(i) > 0.58 && !bleeds(i));
      if (!pale.length) {
        continue;
      }
      g.items = g.items.filter(i => !pale.includes(i));
      const l = groups.find(o => !o.alone && o.cls === g.cls && o.shade === 'light');
      l ? l.items.push(...pale) : groups.push({ cls: g.cls, shade: 'light', items: pale });
    }
  }
  const live = groups.filter(g => g.items.length);
  const size = (g: Group) => weigh(g.items);
  const pick = (x: Item[]) => safeFor(on, x)[0];
  // small groups share a wash when one programme is safe for all of it and it fits. Zips and heavy cloth stay away from fine things.
  const may = (a: Group, b: Group) => {
    if (a.alone || b.alone) {
      return false;
    }
    const c = [a, b].map(g => g.cls);
    const all = [...a.items, ...b.items];
    if (
      c.some(x => x === 'outdoor' || x === 'down') ||
      (c.includes('wool') !== (c[0] === 'wool' && c[1] === 'wool') &&
        !(c.includes('wool') && c.includes('silk')))
    ) {
      return false;
    }
    return (
      !(c.some(x => x === 'delicate' || x === 'silk') && all.some(i => ROUGH.includes(i.type))) &&
      Math.abs(targetOf(a.items) - targetOf(b.items)) < 20
    );
  };
  for (let again = true; again; ) {
    again = false;
    const pairs = live
      .flatMap((a, x) =>
        live
          .slice(x + 1)
          .filter(b => a.shade === b.shade && may(a, b))
          .map(b => [a, b] as const),
      )
      .sort((p, q) => size(p[0]) + size(p[1]) - size(q[0]) - size(q[1]));
    for (const [a, b] of pairs) {
      const all = drum.filter(i => a.items.includes(i) || b.items.includes(i));
      const got = pick(all);
      if (!got || (got.max && weigh(all) > got.max)) {
        continue;
      }
      const [big, small] = size(a) >= size(b) ? [a, b] : [b, a];
      big.items = all;
      live.splice(live.indexOf(small), 1);
      again = true;
      break;
    }
  }
  const twice = (k: LoadKey) =>
    new Set(live.filter(g => !g.alone && keyOf(g) === k).map(g => g.shade)).size > 1;
  const order = (g: Group) => drum.indexOf(g.items[0]);
  for (const g of live.sort((a, b) => order(a) - order(b))) {
    // too heavy for one go: as many as fit, then the rest
    const max = pick(g.items)?.max ?? Infinity;
    const parts: Item[][] = [];
    for (const i of drum.filter(i => g.items.includes(i))) {
      const p = parts.find(p => weigh([...p, i]) <= max + 0.01);
      p ? p.push(i) : parts.push([i]);
    }
    parts.forEach((p, n) =>
      out.push(
        one(
          g,
          p,
          on,
          !!m,
          s,
          nameOf(g, twice(keyOf(g)), live) + (parts.length > 1 ? ` ${n + 1}` : ''),
          n,
        ),
      ),
    );
  }
  // two groups can end up under one name, such as gentle darks of two kinds
  for (const [n, w] of out.entries()) {
    if (out.some((o, k) => k !== n && o.name === w.name)) {
      const same = out.filter(o => o.name === w.name);
      const name = w.name;
      same.forEach((o, k) => {
        o.name = `${name} ${k + 1}`;
      });
    }
  }
  for (const k of ['hand', 'clean', 'wipe'] as const) {
    const x = by(k);
    const also = k === 'hand' && m && x.length ? safeFor(m, x, true)[0] : undefined;
    if (x.length) {
      out.push({
        id: k,
        k,
        name: LOADS[k].name,
        items: x,
        kg: weigh(x),
        fill: null,
        tips: [],
        ...(k === 'hand' ? drying(x, s) : { tumble: [], hang: [], flat: [] }),
        blind: x.filter(unknown),
        dye: [],
        ...(k === 'hand' && {
          temp: Math.min(30, ...x.map(limit)),
          detergent: 'Gentle detergent',
          ...(also && { also }),
        }),
      });
    }
  }
  return out;
}
/** The same load with fewer or more pieces in it. */
export function changed(w: Wash, items: Item[], machine?: Machine | null, s?: Dry): Wash {
  if (!items.length || !w.cls) {
    return {
      ...w,
      items,
      kg: weigh(items),
      ...(w.k === 'hand' && drying(items, s)),
      blind: items.filter(unknown),
      dye: [],
    };
  }
  const m = machine && machine.programmes.some(p => p.use === 'wash') ? machine : null;
  const x = one({ cls: w.cls, shade: w.shade!, items }, items, m ?? USUAL, !!m, s, w.name, 0);
  return { ...x, id: w.id };
}
const isWoolly = (i: Item) => clothOf(i) === 'wool' || i.type === 'knit' || i.type === 'cardigan';
/** The words on the label decide, then the kind of garment: a wet jumper stretches on a hanger. */
const driesFlat = (i: Item) => hasRule(i, 'dry-flat') || (isWoolly(i) && !hasRule(i, 'line-dry'));
const keyOf = (g: Group): LoadKey =>
  g.cls === 'wool'
    ? 'wool'
    : g.items.every(i => ['delicate', 'silk'].includes(clothOf(i)))
      ? 'delicate'
      : g.shade;
function nameOf(g: Group, both: boolean, all: Group[]) {
  if (g.alone) {
    return 'Wash separately';
  }
  const k = keyOf(g);
  const shade = g.shade === 'dark' ? 'Dark' : 'Light';
  if (k === 'wool' || k === 'delicate') {
    const n = g.items.every(i => clothOf(i) === 'silk') ? 'Silk' : LOADS[k].name;
    return both ? `${shade} ${n.toLowerCase()}` : n;
  }
  const cls = new Set(g.items.map(clothOf));
  if (cls.size === 1 && (cls.has('outdoor') || cls.has('down'))) {
    return cls.has('down') ? 'Down' : 'Outdoor';
  }
  const rest = all.filter(
    o =>
      o !== g &&
      !o.alone &&
      o.shade === g.shade &&
      keyOf(o) === k &&
      !['outdoor', 'down'].includes(o.cls),
  );
  return rest.length && g.cls !== 'cotton'
    ? `${cls.has('delicate') || cls.has('silk') ? 'Delicate' : 'Gentle'} ${LOADS[k].name.toLowerCase()}`
    : g.items.every(denim) && g.items.length > 1
      ? 'Jeans'
      : LOADS[k].name;
}
function one(
  g: Group,
  items: Item[],
  on: Pick<Machine, 'programmes' | 'kg' | 'spins'>,
  real: boolean,
  s: Dry | undefined,
  name: string,
  n: number,
): Wash {
  const set = safeFor(on, items)[0] as Setting | undefined;
  const kg = weigh(items);
  const temp = set?.temp ?? targetOf(items);
  const low = [...items].sort((a, b) => limit(a) - limit(b))[0];
  const c = new Set(items.map(clothOf));
  const sporty = items.some(i => i.sport || ['outdoor', 'down'].includes(clothOf(i)));
  const white = items.every(
    i => lightness(i) > 0.88 && hsl(i.hex).s < 0.3 && i.pattern === 'plain',
  );
  const bleach = items.every(i => i.care?.bleach);
  const tips: Tip[] = [];
  const add = (text: string, x: Item[]) => {
    if (x.length) {
      tips.push({ text, ids: x.map(i => i.id) });
    }
  };
  add(
    'Treat stain',
    items.filter(i => i.tags.some(t => /\bstain/i.test(t))),
  );
  add(
    'Inside out',
    items.filter(
      i =>
        hasRule(i, 'inside-out') ||
        denim(i) ||
        i.pattern === 'print' ||
        lightness(i) < 0.35 ||
        clothOf(i) === 'wool',
    ),
  );
  add(
    'Zips closed',
    items.filter(i => hasRule(i, 'fasten') || ZIPS.includes(i.type)),
  );
  add(
    'Mesh bag',
    items.filter(
      i =>
        hasRule(i, 'wash-bag') ||
        ['delicate', 'silk'].includes(clothOf(i)) ||
        i.type === 'swimwear',
    ),
  );
  if (sporty || items.some(i => hasRule(i, 'no-softener')) || set?.programme.softener === false) {
    tips.push({ text: 'No softener' });
  }
  const dry = drying(items, s);
  const both =
    real && s?.dryer && !dry.hang.length && !dry.flat.length
      ? safeFor(on, items, false, 'washdry').find(
          x =>
            (x.programme.action !== 'normal' || items.every(i => heatOf(i) === 2)) &&
            (!x.max || kg <= x.max),
        )
      : undefined;
  const dirty = items.filter(bleeds);
  const pale = items.filter(i => lightness(i) > 0.58 && !dirty.includes(i));
  return {
    id: `${g.cls}-${g.shade}${g.alone ? `-${g.alone}` : ''}${n ? `-${n + 1}` : ''}`,
    cls: g.cls,
    shade: g.shade,
    k: keyOf({ ...g, items }),
    name,
    items,
    kg,
    fill: set?.max ? kg / set.max : kg / 4,
    temp,
    spin: spinOf(items),
    action: (['normal', 'mild', 'verymild'] as const)[
      Math.max(...items.map(i => RANK[actionOf(i)]))
    ],
    ...(real && set && { set, check: set.programme.unsure.some(u => u !== 'name') }),
    ...(real &&
      !set && {
        none: c.has('wool')
          ? 'No wool programme on this machine'
          : c.has('silk')
            ? 'No silk programme on this machine'
            : c.has('down')
              ? 'No programme for down on this machine'
              : c.has('outdoor')
                ? 'No programme for rainwear on this machine'
                : `No programme this gentle at ${limit(low)}° or cooler`,
      }),
    ...(temp <= limit(low) && items.some(i => limit(i) > limit(low)) && { because: low }),
    detergent:
      c.has('wool') || c.has('silk')
        ? 'Wool and silk detergent'
        : c.has('delicate')
          ? 'Gentle detergent'
          : c.has('outdoor') || c.has('down')
            ? 'Liquid detergent'
            : white && bleach
              ? 'White detergent'
              : 'Colour detergent',
    tips,
    ...dry,
    ...(both && { both }),
    blind: items.filter(unknown),
    dye: dirty.length && pale.length ? (dirty.length > pale.length ? pale : dirty) : [],
  };
}

/* ---------- in words ---------- */
export const degrees = (t: number) => (t ? `${t}°` : 'Cold');
/** "45 min", "2 h 20" */
export const minutesText = (n: number) =>
  n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60}` : ''}`;
export const settingOf = (s: Setting) =>
  [
    s.programme.name,
    degrees(s.temp),
    s.spin !== undefined && (s.spin ? `${s.spin} rpm` : 'No spin'),
    s.programme.minutes && minutesText(s.programme.minutes),
  ].filter(x => !!x) as string[];
/** What to select, in the order one does it at the machine: programme, temperature, spin, time. Without a machine on file the same in general, from the labels. */
export function selectOf(w: Wash): string[] {
  if (w.set) {
    return settingOf(w.set);
  }
  if (w.k === 'clean' || w.k === 'wipe') {
    return [LOADS[w.k].how];
  }
  if (w.k === 'hand' || w.none) {
    return ['By hand', `up to ${w.temp ?? 30}°`];
  }
  return [
    w.k === 'wool'
      ? 'Wool cycle'
      : w.cls === 'delicate' || w.cls === 'silk'
        ? 'Delicate cycle'
        : w.action === 'normal'
          ? 'Cotton cycle'
          : 'Gentle cycle',
    degrees(w.temp ?? 30),
    `up to ${w.spin} rpm`,
  ];
}
/** "Easy Care · 30° · 800 rpm · 1 h 50" */
export const settingText = (w: Wash) => selectOf(w).join(' · ');
/** "Cupboard Dry · 1 h 50", or "Tumble dry low" while no drying programmes are on file. */
export const tumbleText = (t: Tumble, times = 1) =>
  t.programme
    ? [
        t.programme.name,
        t.programme.minutes && (times > 1 ? `${times} × ` : '') + minutesText(t.programme.minutes),
      ]
        .filter(Boolean)
        .join(' · ')
    : t.heat > 1
      ? 'Tumble dry'
      : 'Tumble dry low';
/** What comes after the wash, one short line each: "Then Cupboard Dry · 1 h 50", "Hang 2". `now`: the wash is done. */
export function dryOf(w: Wash, now = false): string[] {
  if (w.k === 'clean' || w.k === 'wipe') {
    return [];
  }
  const out: string[] = [];
  const turns = [...Map.groupBy(w.tumble, t => t.programme?.id ?? '').values()];
  turns.forEach((l, n) => {
    const x = tumbleText(l[0], l.length);
    out.push(n || now ? x : 'Then ' + (l[0].programme ? x : x[0].toLowerCase() + x.slice(1)));
  });
  if (w.hang.length) {
    out.push(turns.length || w.flat.length ? `Hang ${w.hang.length}` : 'Hang dry');
  }
  if (w.flat.length) {
    out.push(turns.length || w.hang.length ? `Dry flat ${w.flat.length}` : 'Dry flat');
  }
  return [...out, ...dryingRules(w.items)];
}
/** What labels ask for while things dry: "Dry inside out", or "Dry inside out 2" when only some of the load want it. */
const dryingRules = (items: Item[]) =>
  (['dry-inside-out', 'shade', 'reshape'] as const).flatMap(rule => {
    const count = items.filter(i => hasRule(i, rule)).length;
    return count ? [CARE_RULES[rule] + (count < items.length ? ` ${count}` : '')] : [];
  });
/** What is usually ironed, by the heat its label allows: one dot is 110°, two are 150°. 0: the label forbids it. */
const PRESS: GarmentType[] = [
  'shirt',
  'chinos',
  'trousers',
  'skirt',
  'dress',
  'jumpsuit',
  'overshirt',
];
export function ironing(items: Item[]): { heat: 0 | 1 | 2; items: Item[] }[] {
  const x = items.filter(i => PRESS.includes(i.type) && !denim(i));
  return ([2, 1, 0] as const)
    .map(heat => ({ heat, items: x.filter(i => care(i).iron === heat) }))
    .filter(g => g.items.length);
}
export const IRON = { 0: 'Do not iron', 1: 'Cool · 110°', 2: 'Medium · 150°' } as const;
