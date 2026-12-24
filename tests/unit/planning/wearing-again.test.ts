// Wearing things again on a trip: what lasts, what sweat does, washing on the way, and outfits a model or a person chose.
import { describe, expect, it } from 'vitest';
import {
  basicText,
  DAY,
  mend,
  type Packing,
  pack,
  pieces,
  skyKey,
  slot,
  sweatOn,
  tripWashes,
} from '../../../shared/logic.ts';
import type { Item, State, Trip } from '../../../shared/types.ts';

const now = new Date(2026, 11, 22, 10).getTime();
const from = new Date(2027, 0, 3, 8).getTime();
const piece = (id: string, type: Item['type'], o: Partial<Item> = {}): Item => ({
  id,
  type,
  name: id,
  brand: '',
  colour: '',
  hex: '#555555',
  pattern: 'plain',
  texture: 'jersey',
  size: '',
  comp: [{ fibre: 'Cotton', pct: 100 }],
  care: { wash: 'machine', temp: 40, tumble: true, iron: 1, bleach: false },
  tags: [],
  status: 'ready',
  wears: 0,
  total: 5,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...o,
});
const wool = { comp: [{ fibre: 'Merino wool', pct: 100 }] };
const tees = (n: number) => Array.from({ length: n }, (_, i) => piece('tee' + (i + 1), 'tee'));
const rest = [
  piece('jeans', 'jeans'),
  piece('chinos', 'chinos'),
  piece('knit', 'knit'),
  piece('coat', 'coat'),
  piece('trainers', 'sneaker'),
  piece('boots', 'boot'),
];
const state = (items: Item[], o: Partial<State> = {}) =>
  ({
    now,
    items,
    plans: [],
    trips: [],
    log: [],
    day: [],
    again: [],
    settings: { warm: 0, likes: {}, dryer: false, homeSet: [], look: {}, body: {} },
    forecast: null,
    ...o,
  }) as unknown as State;
const trip = (o: Partial<Trip> = {}): Trip => ({
  id: 't',
  place: 'Lisbon',
  from,
  days: 4,
  acts: [],
  packed: [],
  temp: 14,
  rain: false,
  state: 'planned',
  ...o,
});
const on = (k: Packing, d: number, s: ReturnType<typeof slot>) =>
  pieces(k.days[d].outfit!.o).find(i => slot(i) === s)?.id;
const times = (k: Packing, id: string) => k.worn[id] ?? 0;

describe('what lasts how long', () => {
  it('takes a clean top for every day, and wears trousers, jumper, coat and shoes again', () => {
    const k = pack(state([...tees(6), ...rest]), trip());
    const tops = k.days.map((_, d) => on(k, d, 'top'));
    expect(new Set(tops).size).toBe(4);
    expect(k.stale).toEqual([]);
    expect(Math.max(times(k, 'jeans'), times(k, 'chinos'))).toBeGreaterThan(1);
    expect(Math.max(times(k, 'trainers'), times(k, 'boots'))).toBeGreaterThan(1);
  });
  it('wears merino and sports tops longer than cotton', () => {
    const only = (t: Item, days: number) =>
      pack(
        state([t, ...rest]),
        trip({
          days,
          acts: t.sport ? Array(days).fill('sporty') : [],
          how: {
            sweat: Object.fromEntries(Array.from({ length: days }, (_, d) => [d, 0 as const])),
          },
        }),
      );
    expect(only(piece('m', 'tee', wool), 3).stale).toEqual([]);
    expect(only(piece('m', 'tee', wool), 4).stale.map(x => x.d)).toEqual([3]);
    const sport = [
      piece('s', 'tee', { sport: true }),
      piece('tr', 'sweats', { sport: true }),
      piece('sn', 'sneaker', { sport: true }),
    ];
    const k = pack(
      state(sport),
      trip({ days: 3, acts: ['sporty', 'sporty', 'sporty'], how: { sweat: { 0: 0, 1: 0, 2: 0 } } }),
    );
    expect(k.stale.filter(x => x.item.id === 's').map(x => x.d)).toEqual([2]);
    expect(k.stale.some(x => x.item.id === 'tr')).toBe(false);
    expect(only(piece('c', 'tee'), 2).stale.map(x => x.d)).toEqual([1]);
  });
  it('what the person washes after every wear is washed after every wear on a trip too', () => {
    const k = pack(
      state([
        ...tees(3),
        piece('jeans', 'jeans', { after: 'laundry' }),
        piece('trainers', 'sneaker'),
      ]),
      trip({ days: 2 }),
    );
    expect(k.stale).toEqual([{ d: 1, item: expect.objectContaining({ id: 'jeans' }) }]);
  });
  it('sport makes you sweat unless somebody says otherwise', () => {
    expect(sweatOn(trip({ acts: ['sporty'] }), 0)).toBe(1);
    expect(sweatOn(trip({ acts: ['sporty'], how: { sweat: { 0: 0 } } }), 0)).toBe(0);
    expect(sweatOn(trip(), 1)).toBe(0);
  });
});

describe('sweat', () => {
  it('uses up what is on the skin, and leaves the trousers for another day', () => {
    const m = piece('m', 'tee', wool);
    const s = state([m, ...tees(1), piece('jeans', 'jeans'), piece('trainers', 'sneaker')]);
    // merino after a sweaty day still does an ordinary one, but not a second sweaty one
    const k = mend(
      s,
      trip({
        days: 2,
        swaps: { 0: ['m', 'jeans', 'trainers'], 1: ['m', 'jeans', 'trainers'] },
        how: { sweat: { 0: 1 } },
      }),
    );
    expect(k.fixes).toEqual([]);
    const twice = mend(
      s,
      trip({
        days: 2,
        swaps: { 0: ['m', 'jeans', 'trainers'], 1: ['m', 'jeans', 'trainers'] },
        how: { sweat: { 0: 1, 1: 1 } },
      }),
    );
    expect(twice.fixes).toEqual([
      {
        d: 1,
        why: 'worn',
        item: expect.objectContaining({ id: 'm' }),
        to: expect.objectContaining({ id: 'tee1' }),
      },
    ]);
    expect(twice.swaps[1]).toContain('jeans');
  });
  it('a lot of it uses up trousers and jumpers as well, never shoes and coats', () => {
    const s = state([...tees(3), ...rest]);
    const day = (t: string) => [t, 'jeans', 'knit', 'coat', 'trainers'];
    const { fixes, swaps } = mend(
      s,
      trip({
        days: 2,
        temp: 6,
        swaps: { 0: day('tee1'), 1: day('tee2') },
        how: { sweat: { 0: 2 } },
      }),
    );
    expect(fixes.map(f => f.item?.id).sort()).toEqual(['jeans', 'knit']);
    expect(fixes.every(f => f.why === 'worn')).toBe(true);
    expect(swaps[1]).toEqual(expect.arrayContaining(['chinos', 'coat', 'trainers', 'tee2']));
    expect(swaps[1]).not.toContain('knit');
  });
});

describe('washing on the way', () => {
  it('makes things clean again once they are dry, thick ones a day later', () => {
    const s = state([
      ...tees(2),
      piece('jeans', 'jeans', { after: 'laundry' }),
      piece('chinos', 'chinos'),
      piece('cords', 'trousers', { f: 2.8, after: 'laundry' }),
      piece('trainers', 'sneaker'),
    ]);
    const t = trip({ days: 4, how: { wash: [1] } });
    expect(tripWashes(t)).toEqual([1]);
    const day = (a: string, b: string) => [a, b, 'trainers'];
    const { fixes } = mend(s, {
      ...t,
      swaps: {
        0: day('tee1', 'jeans'),
        1: day('tee2', 'cords'),
        2: day('tee1', 'jeans'),
        3: day('tee2', 'jeans'),
      },
    });
    // a T-shirt hung up in the evening is dry by the morning, jeans are not
    expect(fixes.map(f => [f.d, f.item?.id, f.why, f.to?.id])).toEqual([
      [2, 'jeans', 'wet', 'chinos'],
    ]);
  });
  it('nobody goes without trousers because both pairs are on the line', () => {
    const s = state([
      ...tees(2),
      piece('jeans', 'jeans', { after: 'laundry' }),
      piece('trainers', 'sneaker'),
    ]);
    const k = pack(s, trip({ days: 3, how: { wash: [1] } }));
    expect(k.days[2].outfit!.ids).toContain('jeans');
    expect(k.stale.map(x => [x.d, x.item.id])).toEqual([
      [1, 'jeans'],
      [2, 'jeans'],
    ]);
  });
  it('is too late on the last day, and still happens once a week on a long trip', () => {
    expect(tripWashes(trip({ how: { wash: [3, 9] } }))).toEqual([]);
    expect(tripWashes(trip({ days: 15, laundry: true }))).toEqual([6, 13]);
    expect(tripWashes(trip({ days: 7, laundry: true }))).toEqual([]);
  });
  it('needs fewer tops', () => {
    const few = pack(state([...tees(4), ...rest]), trip({ days: 8, how: { wash: [3] } }));
    expect(few.stale).toEqual([]);
    expect(few.list.filter(i => slot(i) === 'top')).toHaveLength(4);
  });
});

describe('underwear and socks', () => {
  const line = (o: Partial<Trip>) =>
    basicText(pack(state([...tees(9), ...rest]), trip(o)).basics[0]);
  const n = (o: Partial<Trip>, what: string) =>
    pack(state([...tees(9), ...rest]), trip(o)).basics.find(b => b.what === what)?.n;
  it('are one line, one of each for every day', () => {
    expect(line({ days: 5 })).toBe('5 underwear, 5 pairs of socks');
    expect(line({ days: 1 })).toBe('1 underwear, 1 pair of socks');
    expect(line({ days: 12, how: { sweat: { 1: 2 } } })).toBe('12 underwear, 12 pairs of socks');
  });
  it('with a wash on the way for the days until then and one more, eight at most', () => {
    expect(line({ days: 8, how: { wash: [3] } })).toBe('5 underwear, 5 pairs of socks');
    expect(line({ days: 20, how: { wash: [13] } })).toBe('8 underwear, 8 pairs of socks');
    expect(line({ days: 15, laundry: true })).toBe('8 underwear, 8 pairs of socks');
    expect(line({ days: 6, how: { wash: [5] } }), 'too late to help').toBe(
      '6 underwear, 6 pairs of socks',
    );
  });
  it('and swimwear for the beach', () => {
    expect(n({ how: { what: { 1: 'Beach' } } }, 'Swimwear')).toBe(1);
    expect(n({}, 'Swimwear')).toBeUndefined();
  });
});

describe('outfits somebody chose', () => {
  const s = state([...tees(4), ...rest, piece('lent', 'tee', { status: 'away' })]);
  const full = (t: string, ...more: string[]) => [t, 'jeans', 'trainers', ...more];
  it('stay as they are when they are fine', () => {
    const swaps = {
      0: full('tee1', 'knit'),
      1: full('tee2', 'knit'),
      2: full('tee3'),
      3: full('tee4'),
    };
    const m = mend(s, trip({ swaps }));
    expect(m.fixes).toEqual([]);
    for (let d = 0; d < 4; d++) {
      expect([...m.swaps[d]].sort()).toEqual([...swaps[d as 0]].sort());
    }
  });
  it('lose a shirt that was worn, one that is lent, and what was to stay at home, and nothing else', () => {
    const m = mend(
      s,
      trip({
        days: 3,
        swaps: { 0: full('tee1'), 1: full('tee1'), 2: ['lent', 'jeans', 'boots'] },
        how: { not: ['boot'] },
      }),
    );
    expect(m.fixes.map(f => [f.d, f.item?.id, f.why])).toEqual([
      [1, 'tee1', 'worn'],
      [2, 'lent', 'away'],
      [2, 'boots', 'left'],
    ]);
    expect(m.fixes.every(f => f.to)).toBe(true);
    expect(m.k.list.map(i => i.id)).not.toContain('boots');
    expect(new Set([0, 1, 2].map(d => on(m.k, d, 'top'))).size).toBe(3);
    expect(m.k.days.every(d => d.outfit!.ids.includes('jeans'))).toBe(true);
  });
  it('get what was forgotten', () => {
    const m = mend(s, trip({ days: 1, temp: 4, swaps: { 0: ['tee1'] } }));
    expect(m.fixes.map(f => f.why)).toEqual(['bare', 'bare', 'bare']);
    expect(m.k.days[0].outfit!.o).toMatchObject({
      top: { id: 'tee1' },
      bottom: {},
      shoes: {},
      outer: { id: 'coat' },
    });
  });
  it('say so when there is nothing else, instead of going without', () => {
    const m = mend(
      state([...tees(1), ...rest]),
      trip({ days: 2, swaps: { 0: full('tee1'), 1: full('tee1') } }),
    );
    expect(m.fixes).toEqual([]);
    expect(m.k.stale).toEqual([{ d: 1, item: expect.objectContaining({ id: 'tee1' }) }]);
    expect(m.swaps[1]).toContain('tee1');
  });
  it('are not touched by the packing list itself: the person may wear a shirt twice', () => {
    const k = pack(s, trip({ days: 2, swaps: { 0: full('tee1'), 1: full('tee1') } }));
    expect(times(k, 'tee1')).toBe(2);
    expect(k.stale).toHaveLength(1);
  });
});

it('hand luggage takes fewer bulky things', () => {
  const s = state([
    ...tees(6),
    ...rest,
    piece('hoodie', 'hoodie'),
    piece('cardigan', 'cardigan'),
    piece('cords', 'trousers', { f: 2.8 }),
    piece('loafers', 'loafer', { f: 2.8 }),
  ]);
  const n = (bag?: 'hand') =>
    pack(s, trip({ days: 6, how: { ...(bag && { bag }) } })).list.filter(i => slot(i) !== 'top')
      .length;
  expect(n('hand')).toBeLessThanOrEqual(n());
  expect(
    pack(s, trip({ days: 6, how: { bag: 'hand' } })).list.filter(i => slot(i) === 'shoes'),
  ).toHaveLength(1);
});
it('dresses for the weather of each day where the forecast is known, and only while it is for these dates', () => {
  const s = state([...tees(4), ...rest]);
  const t = trip({ days: 2, lat: 38.7, lon: -9.1, temp: 23 });
  const sky = {
    key: skyKey(t),
    at: now,
    days: [
      { temp: 24, min: 18, max: 27, rain: false },
      { temp: 3, min: 0, max: 5, rain: false },
    ],
  };
  const k = pack(s, { ...t, how: { sky } });
  expect(on(k, 0, 'outer')).toBeUndefined();
  expect(on(k, 1, 'outer')).toBe('coat');
  const moved = pack(s, { ...t, from: from + DAY, how: { sky } });
  expect(on(moved, 1, 'outer')).toBeUndefined();
});
