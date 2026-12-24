// The rules must hold for any wardrobe, not just the sample one.
import { expect, test } from 'vitest';
import * as L from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { GarmentType, Item, Occasion, State } from '../../../shared/types.ts';

const NOW = new Date(2026, 9, 14, 8, 30).getTime();
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const T = Object.keys(L.TYPES) as GarmentType[];
const HEX = [
  '#ffffff',
  '#111111',
  '#1b2547',
  '#7a1f2b',
  '#c9b79a',
  '#4d5a3c',
  '#d9a441',
  '#8fa7c4',
];
const TEX = ['jersey', 'rib', 'cable', 'twill', 'denim', 'linen', 'leather', 'fleece'];
function wardrobe(n: number, seed: number, only?: (t: GarmentType) => boolean): Item[] {
  const r = rng(seed);
  const pick = <X>(a: X[]) => a[Math.floor(r() * a.length)];
  const types = only ? T.filter(only) : T;
  return Array.from(
    { length: n },
    (_, k) =>
      ({
        id: 'i' + k,
        name: 'Thing ' + k,
        brand: '',
        type: pick(types),
        hex: pick(HEX),
        colour: 'Navy',
        texture: pick(TEX),
        pattern: pick(['plain', 'plain', 'stripe', 'check']),
        comp: pick([
          [{ fibre: 'Cotton', pct: 100 }],
          [
            { fibre: 'Wool', pct: 80 },
            { fibre: 'Nylon', pct: 20 },
          ],
          undefined,
        ]),
        wears: Math.floor(r() * 3),
        total: Math.floor(r() * 40),
        last: NOW - r() * 200 * L.DAY,
        status: pick(['ready', 'ready', 'ready', 'basket', 'washing', 'away']),
        washAt: NOW - r() * 40 * L.HOUR,
        home: r() < 0.1,
        sport: r() < 0.1,
        tags: [],
        photos: {},
        src: {},
        created: NOW,
      }) as unknown as Item,
  );
}
const state = (items: Item[], x: Partial<State> = {}): State => {
  const s = sample(NOW) as any;
  return {
    rev: 1,
    now: NOW,
    role: 'owner',
    items,
    plans: [],
    trips: [],
    log: [],
    drafts: [],
    settings: { dryer: false, likes: {}, warm: 0 },
    forecast: null,
    ...(s && {}),
    ...x,
  } as State;
};

test('every outfit is wearable: one top and bottom or one full piece, shoes, nothing dirty, nothing twice', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const items = wardrobe(70, seed);
    const av = new Map(items.map(i => [i.id, L.availability(i, NOW, NOW)]));
    for (const occ of L.OCCASIONS) {
      for (const temp of [-5, 8, 18, 30]) {
        const a = L.answer(items, { occ, now: NOW, temp, rain: seed % 2 === 0 });
        for (const { o, ids } of a.ready) {
          expect(!!o.full !== !!(o.top && o.bottom)).toBe(true);
          if (o.full) {
            expect(o.top ?? o.bottom).toBeUndefined();
          }
          expect(o.shoes).toBeTruthy();
          expect(new Set(ids).size).toBe(ids.length);
          for (const id of ids) {
            expect(av.get(id)!.k).toBe('yes');
          }
          for (const p of L.pieces(o)) {
            expect(p.home).toBeFalsy();
            expect(L.slot(p)).not.toBe('base');
          }
          if (temp >= 20) {
            expect(o.outer).toBeUndefined();
          }
          expect(L.outfitName(o).length).toBeGreaterThan(4);
          L.styling(o, { occ, now: NOW, temp, rain: false });
        }
        if (a.wash) {
          expect(a.wash.by).toBeGreaterThan(NOW);
          expect(a.wash.need.length).toBeGreaterThan(0);
        }
      }
    }
  }
});
test('a wardrobe of dresses and heels works as well as one of shirts and jeans', () => {
  const items = wardrobe(24, 5, t =>
    ['dress', 'jumpsuit', 'heel', 'boot', 'coat', 'cardigan', 'bag', 'scarf'].includes(t),
  ).map(i => ({ ...i, status: 'ready' as const, home: false, sport: false }));
  for (const occ of ['casual', 'smartcasual', 'smart'] as Occasion[]) {
    const a = L.answer(items, { occ, now: NOW, temp: 9, rain: false });
    expect(a.ready.length, occ).toBeGreaterThan(0);
    expect(a.missing).toEqual([]);
  }
});
test('an empty or one-item wardrobe says what is missing instead of failing', () => {
  expect(L.answer([], { occ: 'smartcasual', now: NOW, temp: 10, rain: false }).missing).toEqual([
    'top',
    'bottom',
    'shoes',
  ]);
  const s = state([]);
  expect(L.upcoming(s)).toEqual([]);
  expect(L.washTasks(s)).toEqual([]);
  expect(L.styleOf([])).toBeNull();
  expect(L.gaps(s, []).ideas).toEqual([]);
  const only = wardrobe(1, 3, t => t === 'sweats').map(i => ({ ...i, home: false, sport: false }));
  expect(L.answer(only, { occ: 'smart', now: NOW, temp: 10, rain: false }).missing).toContain(
    'bottom',
  );
});
test('wash deadlines always leave time to wash and dry, and never fall at night', () => {
  for (const i of wardrobe(80, 9)) {
    for (const h of [6, 20, 40, 90, 200]) {
      const at = NOW + h * L.HOUR;
      const a = L.availability({ ...i, status: 'basket' }, at, NOW, { dryer: false });
      if (a.k !== 'wash') {
        continue;
      }
      expect(at - a.by!).toBeGreaterThanOrEqual(L.turnaround(i));
      const hr = new Date(a.by!).getHours();
      expect(hr >= 8 && hr < 22).toBe(true);
    }
  }
});
test('packing never exceeds what an item can take before a wash, for short and very long trips', () => {
  for (const days of [1, 3, 9, 23]) {
    for (const laundry of [false, true]) {
      const items = wardrobe(90, 21).map(i => ({ ...i, status: 'ready' as const }));
      const t = {
        id: 't',
        place: 'Porto',
        from: NOW + 5 * L.DAY,
        days,
        acts: [],
        temp: 17,
        laundry,
      } as any;
      const k = L.pack(state(items, { trips: [t] }), t);
      expect(k.days.length).toBe(days);
      const cycles = laundry && days > 7 ? Math.ceil(days / 7) : 1;
      for (const i of k.list) {
        expect(
          k.days.filter(
            d =>
              d.outfit?.ids.includes(i.id) &&
              !k.stale.some(
                x => x.d === d.d && x.item.id === i.id,
              ) /* nothing else was left, and the list says so */,
          ).length,
        ).toBeLessThanOrEqual({ laundry: 1, worn: 4, wardrobe: Infinity }[L.after(i)] * cycles);
      }
    }
  }
});
test('plain words: times of day follow the occasion', () => {
  const at = (t: string) => {
    const r = L.parseAsk(t, NOW);
    return r.at ? [new Date(r.at).getDay(), new Date(r.at).getHours()] : null;
  };
  expect(at('gym tomorrow at 7')).toEqual([4, 7]);
  expect(at('dinner on friday at 9')).toEqual([5, 21]);
  expect(at('client meeting monday 10:30')).toEqual([1, 10]);
  expect(at('wedding on saturday')).toEqual([6, 11]);
  expect(at('pub tonight')).toEqual([3, 19]);
  expect(at('brunch on sunday at 11')).toEqual([0, 11]);
  expect(L.parseAsk('something blue', NOW)).toMatchObject({ occ: null, at: null });
});
test('four hundred items stay quick', () => {
  const items = wardrobe(400, 77).map(i => ({ ...i, status: 'ready' as const }));
  const t0 = performance.now();
  L.answer(items, { occ: 'smartcasual', now: NOW, temp: 6, rain: false });
  expect(performance.now() - t0).toBeLessThan(900);
});
test('a new wardrobe without any shoes still gets outfits; owned shoes that are dirty or wrong are never left out quietly', () => {
  const items = sample(NOW).items;
  const some = items.filter(i => L.slot(i) !== 'shoes');
  const a = L.answer(some, { occ: 'casual', now: NOW, temp: 16, rain: false });
  expect(a.ready.length).toBeGreaterThan(0);
  expect(a.ready.every(r => !r.o.shoes)).toBe(true);
  expect(a.missing).toContain('shoes');
  const shoe = { ...items.find(i => L.slot(i) === 'shoes')!, status: 'repair' as const };
  expect(
    L.answer([...some, shoe], { occ: 'casual', now: NOW, temp: 16, rain: false }).ready,
  ).toEqual([]);
});
