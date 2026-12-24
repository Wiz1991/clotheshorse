// What washes together and how. Every rule is checked against the label of every piece, on many random baskets.
import { describe, expect, it } from 'vitest';
import { care, DAY, dryHours, HOUR, hsl, washOn, where } from '../../../shared/logic.ts';
import type { Care, Item, Machine } from '../../../shared/types.ts';
import {
  actionOf,
  clothOf,
  dryersFor,
  drying,
  dryOf,
  heatOf,
  ironing,
  safeFor,
  selectOf,
  settingText,
  type Wash,
  washes,
  weigh,
} from '../../../shared/washing.ts';
import { DRIES, MACHINE } from '../../fakes/machine.ts';

let n = 0;
const piece = (
  type: Item['type'],
  hex: string,
  fibre: string | null,
  o: Partial<Item> = {},
): Item => ({
  id: o.id ?? `p${++n}`,
  type,
  name: type,
  brand: '',
  colour: '',
  hex,
  pattern: 'plain',
  texture: 'jersey',
  size: 'M',
  comp: fibre === null ? [] : [{ fibre, pct: 100 }],
  tags: [],
  status: 'basket',
  wears: 1,
  total: 9,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...o,
});
const label = (wash: Care['wash'], temp?: number, o: Partial<Care> = {}): Care => ({
  wash,
  temp,
  tumble: false,
  iron: 1,
  bleach: false,
  ...o,
});
/** Without the time, which the tests of the words look at. */
const brief = (w: Wash) => selectOf(w).slice(0, 3).join(', ');
const names = (w: Wash[]) => w.map(x => `${x.name}: ${brief(x)}`);
const without = (...k: string[]): Machine => ({
  ...MACHINE,
  programmes: MACHINE.programmes.filter(p => !k.includes(p.name)),
});

describe('which programme', () => {
  it('cottons by shade, each on what the machine has for it', () => {
    const dark = ['#1b1f2a', '#22252b', '#30343c'].map(h =>
      piece('tee', h, 'cotton', { care: label('machine', 40, { mild: false }) }),
    );
    const light = ['#ffffff', '#f4f2ec'].map(h =>
      piece('tee', h, 'cotton', { care: label('machine', 60, { mild: false }) }),
    );
    expect(names(washes([...dark, ...light], MACHINE))).toEqual([
      'Darks: Dark Wash, 30°, 1200 rpm',
      'Lights: Cottons, 40°, 1200 rpm',
    ]);
  });
  it('wool only goes on a programme that is made for wool', () => {
    const w = [piece('knit', '#44474d', 'merino wool', { care: label('wool', 30) })];
    const [a] = washes(w, MACHINE);
    expect(brief(a)).toBe('Wool, 30°, 800 rpm');
    expect([a.detergent, ...a.tips.map(t => t.text)]).toEqual([
      'Wool and silk detergent',
      'Inside out',
      'No softener',
    ]);
    expect(a.flat).toHaveLength(1);
    const [b] = washes(w, without('Wool'));
    expect(b.set).toBeUndefined();
    expect(b.none).toBe('No wool programme on this machine');
    expect(brief(b)).toBe('By hand, up to 30°');
  });
  it('silk and viscose go on a gentle one, and never with jeans', () => {
    const silk = piece('shirt', '#24304d', 'silk', { care: label('machine', 30, { mild: true }) });
    const dress = piece('dress', '#33211f', 'viscose', { care: label('machine', 30) });
    const jeans = piece('jeans', '#27344f', 'cotton', { care: label('machine', 40) });
    const w = washes([silk, dress, jeans], MACHINE);
    expect(names(w)).toEqual([
      'Delicates: Delicates, 30°, 600 rpm',
      'Darks: Dark Wash, 30°, 1200 rpm',
    ]);
    expect(w[0].tips.find(t => t.text === 'Mesh bag')!.ids).toHaveLength(2);
    const named: Machine = {
      ...MACHINE,
      programmes: [{ ...MACHINE.programmes[4], name: 'Delicate/Silk', action: 'mild' }],
    };
    expect(brief(washes([silk], named)[0])).toBe('Delicate/Silk, 30°, 600 rpm');
    expect(washes([silk], without('Delicates'))[0].none).toBe('No silk programme on this machine');
  });
  it('the label decides, not the cloth: a hand wash label stays out of the drum', () => {
    const [w] = washes([piece('knit', '#666666', 'wool', { care: label('hand', 30) })], MACHINE);
    expect(w.k).toBe('hand');
    expect(w.set).toBeUndefined();
    expect(brief(w)).toBe('By hand, up to 30°');
    expect(w.also!.programme.name).toBe('Wool');
    expect(
      washes([piece('dress', '#666666', 'viscose', { care: label('hand', 30) })], MACHINE)[0].also,
    ).toBeUndefined();
  });
  it('one bar under the tub rules out a normal programme', () => {
    const t = piece('shirt', '#ffffff', 'cotton', { care: label('machine', 40, { mild: true }) });
    expect(safeFor(MACHINE, [t]).map(x => x.programme.name)).not.toContain('Cottons');
    expect(brief(washes([t], MACHINE)[0])).toBe('Easy Care, 40°, 800 rpm');
  });
  it('a programme that starts too hot is not used', () => {
    const eco: Machine = {
      ...MACHINE,
      programmes: MACHINE.programmes.filter(p => p.name === 'Eco 40-60'),
    };
    const t = piece('tee', '#ffffff', 'cotton', { care: label('machine', 30, { mild: false }) });
    expect(washes([t], eco)[0].none).toBe('No programme this gentle at 30° or cooler');
    expect(brief(washes([{ ...t, care: label('machine', 40, { mild: false }) }], eco)[0])).toBe(
      'Eco 40-60, 40°, 1200 rpm',
    );
  });
  it('without a label and fabric it is the careful way, and says so', () => {
    const t = piece('tee', '#111111', null);
    const [w] = washes([t], MACHINE);
    expect(w.blind).toEqual([t]);
    expect(w.temp).toBe(30);
    expect(actionOf(t)).toBe('mild');
    expect(w.set!.programme.action).not.toBe('normal');
  });
  it('without a machine it keeps to what the labels say', () => {
    const w = washes([
      piece('tee', '#111111', 'cotton', { care: label('machine', 40, { mild: false }) }),
      piece('knit', '#eeeeee', 'wool'),
      piece('blazer', '#222222', 'wool'),
    ]);
    expect(names(w)).toEqual([
      'Darks: Cotton cycle, 30°, up to 1200 rpm',
      'Wool: Wool cycle, 30°, up to 800 rpm',
      'Dry cleaner: Drop off, allow 4 days',
    ]);
  });
  it('a special programme takes nothing else', () => {
    const only = (
      name: string,
      special: 'dark' | 'shirts' | 'sport' | 'towels',
      fabrics: Machine['programmes'][number]['fabrics'],
    ): Machine => ({
      ...MACHINE,
      programmes: [{ ...MACHINE.programmes[2], name, special, fabrics }, MACHINE.programmes[0]],
    });
    const white = piece('tee', '#ffffff', 'cotton', {
      care: label('machine', 40, { mild: false }),
    });
    const shirt = piece('shirt', '#ffffff', 'cotton', {
      care: label('machine', 40, { mild: false }),
    });
    expect(brief(washes([white], only('Darks', 'dark', ['dark', 'cotton']))[0])).toMatch(
      /^Cottons/,
    );
    expect(
      brief(washes([white, shirt], only('Shirts', 'shirts', ['shirts', 'cotton']))[0]),
    ).toMatch(/^Cottons/);
    expect(brief(washes([shirt], only('Shirts', 'shirts', ['shirts', 'cotton']))[0])).toMatch(
      /^Shirts/,
    );
    expect(brief(washes([white], only('Towels', 'towels', ['towels', 'cotton']))[0])).toMatch(
      /^Cottons/,
    );
    // rainwear goes with sportswear only when its label allows the machine
    const rain = piece('shell', '#223344', 'polyester');
    const m = only('Sport', 'sport', ['sport']);
    expect(washes([rain], m)[0].none).toBe('No programme for rainwear on this machine');
    expect(brief(washes([{ ...rain, care: label('machine', 30, { mild: true }) }], m)[0])).toBe(
      'Sport, 30°, 800 rpm',
    );
  });
  it('a figure that still has to be checked is passed on', () => {
    const m = {
      ...MACHINE,
      programmes: MACHINE.programmes.map(p =>
        p.name === 'Wool' ? { ...p, unsure: ['spin' as const] } : p,
      ),
    };
    expect(washes([piece('knit', '#333333', 'wool')], m)[0].check).toBe(true);
    expect(washes([piece('knit', '#333333', 'wool')], MACHINE)[0].check).toBe(false);
  });
});
describe('what goes together', () => {
  it('few things share one gentle wash, many get their own', () => {
    const cotton = (k: number) =>
      Array.from({ length: k }, () =>
        piece('tee', '#20242c', 'cotton', { care: label('machine', 40, { mild: false }) }),
      );
    const sport = piece('tee', '#20242c', 'polyester', {
      care: label('machine', 30, { mild: true }),
      sport: true,
    });
    const m = without('Dark Wash');
    expect(names(washes([...cotton(3), sport], m))).toEqual(['Darks: Easy Care, 30°, 800 rpm']);
    expect(names(washes([...cotton(25), sport], m))).toEqual([
      'Darks: Cottons, 30°, 1200 rpm',
      'Gentle darks: Easy Care, 30°, 800 rpm',
    ]);
  });
  it('paler colours stay away from new jeans', () => {
    const jeans = piece('jeans', '#27344f', 'cotton', { total: 1 });
    const grey = piece('tee', '#adadad', 'cotton');
    const w = washes([jeans, grey], MACHINE);
    expect(w).toHaveLength(2);
    expect(w.every(x => !x.dye.length)).toBe(true);
    expect(washes([grey, piece('tee', '#333333', 'cotton')], MACHINE)).toHaveLength(1);
  });
  it('dark and light wool are kept apart, each with its name', () =>
    expect(
      washes([piece('knit', '#222222', 'wool'), piece('knit', '#f2efe6', 'wool')], MACHINE).map(
        w => w.name,
      ),
    ).toEqual(['Dark wool', 'Light wool']));
  it('a heavy load is split, the first pieces first', () => {
    const l = Array.from({ length: 12 }, () =>
      piece('jeans', '#27344f', 'cotton', { care: label('machine', 40, { mild: false }) }),
    );
    const w = washes(l, MACHINE);
    expect(w.length).toBeGreaterThan(1);
    expect(w[0].name).toBe('Jeans 1');
    expect(w[0].items[0]).toBe(l[0]);
    expect(new Set(w.map(x => x.id)).size).toBe(w.length);
  });
});
const MIX = { dryer: true, dries: DRIES };
const dark = '#20242c';
const T = (o: Partial<Care>, x: Partial<Item> = {}, fibre = 'cotton', type: Item['type'] = 'tee') =>
  piece(type, dark, fibre, {
    care: label('machine', 40, { mild: false, tumble: undefined, ...o }),
    ...x,
  });
const turns = (i: Item[], s = MIX as Parameters<typeof drying>[1]) => {
  const d = drying(i, s);
  return [
    ...d.tumble.map(t => `${t.programme?.name ?? t.heat} ${t.items.length}`),
    `hang ${d.hang.length}`,
    `flat ${d.flat.length}`,
  ];
};
describe('the dryer', () => {
  it('follows every sign on the label', () => {
    expect(turns([T({ tumble: false })])).toEqual(['hang 1', 'flat 0']); // crossed out
    expect(turns([T({ tumble: true })])).toEqual(['Low Heat Dry 1', 'hang 0', 'flat 0']); // no dots counted: low
    expect(turns([T({ tumble: true, heat: 1 })])).toEqual(['Low Heat Dry 1', 'hang 0', 'flat 0']);
    expect(turns([T({ tumble: true, heat: 2 })])).toEqual(['Cupboard Dry 1', 'hang 0', 'flat 0']);
    for (const wash of ['hand', 'dryclean', 'wipe'] as const) {
      expect(heatOf(T({ wash, tumble: true, heat: 2 }))).toBe(0);
    }
  });
  it('without the sign the cloth decides, on the careful side', () => {
    expect(heatOf(T({}))).toBe(1);
    expect(heatOf(piece('tee', dark, 'cotton'))).toBe(1);
    expect(heatOf(piece('tee', dark, null))).toBe(0);
    for (const x of [
      T({}, {}, 'polyester'),
      T({}, {}, 'viscose'),
      T({}, {}, 'linen'),
      T({}, {}, 'silk'),
      T({}, {}, 'cotton', 'jeans'),
      T({}, {}, 'cotton', 'shirt'),
      T({}, { pattern: 'print' }),
      T({}, { sport: true }),
      T(
        {},
        {
          comp: [
            { fibre: 'cotton', pct: 90 },
            { fibre: 'elastane', pct: 10 },
          ],
        },
      ),
      T(
        {},
        {
          comp: [
            { fibre: 'cotton', pct: 80 },
            { fibre: 'wool', pct: 20 },
          ],
        },
      ),
    ]) {
      expect(heatOf(x), x.comp.map(c => c.fibre).join()).toBe(0);
    }
  });
  it('wool and silk only on a programme that names them, and never by guessing', () => {
    const knit = piece('knit', dark, 'merino wool', { care: label('wool', 30, { tumble: true }) });
    expect(turns([knit])).toEqual(['hang 0', 'flat 1']);
    expect(turns([knit], { dryer: true })).toEqual(['hang 0', 'flat 1']);
    const wool = {
      ...DRIES[2],
      id: 'wool',
      name: 'Wool Finish',
      fabrics: ['wool' as const],
      action: 'verymild' as const,
    };
    expect(turns([knit], { dryer: true, dries: [...DRIES, wool] })).toEqual([
      'Wool Finish 1',
      'hang 0',
      'flat 0',
    ]);
    expect(
      turns([{ ...knit, care: label('wool', 30, { tumble: false }) }], {
        dryer: true,
        dries: [...DRIES, wool],
      }),
    ).toEqual(['hang 0', 'flat 1']);
  });
  it('no dryer: everything hangs. A dryer without programmes: only the heat is known', () => {
    const a = T({ tumble: true, heat: 2 });
    const b = T({ tumble: true });
    expect(turns([a, b], { dryer: false })).toEqual(['hang 2', 'flat 0']);
    expect(turns([a, b], { dryer: true })).toEqual(['1 2', 'hang 0', 'flat 0']);
    expect(turns([a], { dryer: true })).toEqual(['2 1', 'hang 0', 'flat 0']);
  });
  it('one turn on low heat when that is safe for all and it fits, else as many as it takes', () => {
    const hot = (n: number) =>
      Array.from({ length: n }, () => T({ tumble: true, heat: 2 }, {}, 'cotton', 'hoodie'));
    const cool = T({ tumble: true, heat: 1 });
    expect(turns([...hot(3), cool])).toEqual(['Low Heat Dry 4', 'hang 0', 'flat 0']);
    expect(turns([...hot(4), cool])).toEqual([
      'Cupboard Dry 4',
      'Low Heat Dry 1',
      'hang 0',
      'flat 0',
    ]);
    // eight kilos fit in the drum, five in the dryer
    const w = washes(hot(11), MACHINE, MIX);
    expect(w).toHaveLength(1);
    expect(w[0].tumble.map(t => t.items.length)).toEqual([7, 4]);
    expect(dryOf(w[0])).toEqual(['Then Cupboard Dry · 2 × 2 h 30']);
  });
  it('shirts for the iron come out damp, and unsure programmes come last', () => {
    const shirt = T({ tumble: true, heat: 2, iron: 2 }, {}, 'cotton', 'shirt');
    expect(dryersFor([shirt], MIX)[0].name).toBe('Iron Dry');
    expect(dryersFor([{ ...shirt, care: { ...shirt.care!, iron: 0 } }], MIX)[0].name).toBe(
      'Cupboard Dry',
    );
    expect(
      dryersFor([T({ tumble: true, heat: 2 })], {
        dryer: true,
        dries: DRIES.map(p =>
          p.name === 'Cupboard Dry' ? { ...p, unsure: ['level', 'kg', 'fabrics', 'name'] } : p,
        ),
      })[0].name,
    ).toBe('Low Heat Dry');
  });
  it('its time is the time until it is dry', () => {
    const a = T({ tumble: true, heat: 2 }, { status: 'washing', washAt: 0, washMin: 60 });
    const b = { ...a, care: { ...a.care!, tumble: false } };
    expect(dryHours(a, MIX)).toBe(3);
    expect(where(a, 2 * HOUR, MIX)).toEqual({ k: 'drying', until: 4 * HOUR, ready: 4 * HOUR });
    expect(dryHours(a, { dryer: true })).toBe(2);
    expect(dryHours(a, { dryer: false })).toBe(12);
    expect(dryHours(b, MIX)).toBe(12);
  });
  it('wash and dry in one go only when all of it may have the heat and it fits', () => {
    const vest = () => T({ tumble: true, heat: 2 });
    const one = washes([vest(), vest()], MACHINE, MIX)[0];
    expect(one.set!.programme.use).toBe('wash');
    expect(one.both!.programme.name).toBe('Wash and Dry 60');
    expect(washes([vest(), T({ tumble: true })], MACHINE, MIX)[0].both).toBeUndefined();
    expect(washes([vest(), T({ tumble: false })], MACHINE, MIX)[0].both).toBeUndefined();
    expect(washes([vest()], MACHINE, { dryer: false })[0].both).toBeUndefined();
  });
});
describe('in words', () => {
  const tee = T({ tumble: true, heat: 2 }, { hex: '#ffffff' });
  const shirt = piece('shirt', '#ffffff', 'cotton', {
    care: label('machine', 40, { mild: false, iron: 2 }),
    tags: ['Stain on the collar'],
  });
  it('what to select in the order of the machine, then how to dry', () => {
    const [w] = washes([tee, { ...tee, id: 'x' }, shirt], MACHINE, MIX);
    expect(settingText(w)).toBe('Cottons · 40° · 1200 rpm · 2 h 35');
    expect(dryOf(w)).toEqual(['Then Cupboard Dry · 2 h 30', 'Hang 1']);
    expect(dryOf(w, true)[0]).toBe('Cupboard Dry · 2 h 30');
    expect(w.tips[0]).toEqual({ text: 'Treat stain', ids: [shirt.id] });
  });
  it('the same in general without a machine', () => {
    const [w] = washes([tee, shirt], null, { dryer: true });
    expect(settingText(w)).toBe('Cotton cycle · 40° · up to 1200 rpm');
    expect(dryOf(w)).toEqual(['Then tumble dry', 'Hang 1']);
    expect(dryOf(washes([tee, shirt])[0])).toEqual(['Hang dry']);
    expect(dryOf(washes([piece('knit', dark, 'wool')])[0])).toEqual(['Dry flat']);
  });
  it('what to iron, and how hot', () => {
    const no = { ...shirt, id: 'no', care: { ...shirt.care!, iron: 0 as const } };
    expect(
      ironing([tee, shirt, no, piece('jeans', dark, 'cotton')]).map(g => [
        g.heat,
        g.items.map(i => i.id),
      ]),
    ).toEqual([
      [2, [shirt.id]],
      [0, ['no']],
    ]);
  });
});
describe('wash days', () => {
  const at = (d: number, h: number) => new Date(2026, 11, 20 + d, h).getTime();
  const now = at(1, 10); // the 20th is a Sunday, it is Monday
  const day = (t?: number) =>
    t === undefined ? '' : t === now ? 'now' : `${new Date(t).getDay()} ${new Date(t).getHours()}`;
  it('any day: no advice', () => expect(washOn(at(5, 18), now)).toBeUndefined());
  it('the last one that is early enough', () => {
    expect(day(washOn(at(5, 18), now, [2, 4]))).toBe('4 9');
    expect(day(washOn(at(4, 18), now, [2, 4]))).toBe('4 9');
    expect(day(washOn(at(4, 9), now, [2, 4]))).toBe('2 9');
    expect(day(washOn(at(9, 12), now, [0]))).toBe('0 9');
  });
  it('at once when there is none, also when today is the last one', () => {
    expect(day(washOn(at(5, 18), now, [0]))).toBe('now');
    expect(day(washOn(at(5, 18), now, [1, 6]))).toBe('now');
    expect(day(washOn(at(0, 18), now, [2]))).toBe('now');
  });
  it('never later than the deadline', () => {
    for (let k = 0; k < 7 * 24; k += 5) {
      for (let d = 1; d < 127; d += 7) {
        const days = [0, 1, 2, 3, 4, 5, 6].filter(x => (d >> x) & 1);
        const by = now + k * HOUR;
        const on = washOn(by, now, days)!;
        expect(on).toBeGreaterThanOrEqual(now);
        if (on > now) {
          expect(on).toBeLessThan(by);
          expect(days).toContain(new Date(on).getDay());
          expect(by - on).toBeLessThan(8 * DAY);
        }
      }
    }
  });
});
it('never breaks a label, whatever is in the basket', () => {
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const of = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const types: Item['type'][] = [
    'tee',
    'shirt',
    'knit',
    'jeans',
    'dress',
    'hoodie',
    'shell',
    'gilet',
    'trousers',
    'leggings',
  ];
  const fibres = [
    'cotton',
    'polyester',
    'merino wool',
    'silk',
    'viscose',
    'linen',
    'nylon',
    'goose down',
    'cashmere',
  ];
  for (let t = 0; t < 400; t++) {
    const items = Array.from({ length: 1 + Math.floor(r() * 24) }, () =>
      piece(
        of(types),
        '#' +
          Math.floor(r() * 0xffffff)
            .toString(16)
            .padStart(6, '0'),
        r() < 0.12 ? null : of(fibres),
        {
          total: Math.floor(r() * 9),
          ...(r() < 0.7 && {
            care: label(
              of<Care['wash']>(['machine', 'machine', 'machine', 'wool', 'hand', 'dryclean']),
              of([20, 30, 30, 40, 60]),
              {
                ...(r() < 0.6 && { mild: r() < 0.5 }),
                tumble: of([undefined, false, true, true]),
                heat: of([undefined, 1, 2] as const),
              },
            ),
          }),
        },
      ),
    );
    const m = r() < 0.3 ? without(of(['Wool', 'Delicates', 'Easy Care', 'Outdoor'])) : MACHINE;
    const s = r() < 0.5 ? MIX : { dryer: r() < 0.5 };
    const w = washes(items, m, s);
    expect(
      w
        .flatMap(x => x.items)
        .map(i => i.id)
        .sort(),
    ).toEqual(items.map(i => i.id).sort());
    expect(new Set(w.map(x => x.id)).size).toBe(w.length);
    expect(new Set(w.map(x => x.name)).size, w.map(x => x.name).join()).toBe(w.length);
    for (const x of w) {
      // every piece is dried in one way, and none in a hotter one than its label allows
      if (!/clean|wipe/.test(x.k)) {
        expect(
          [...x.tumble.flatMap(t => t.items), ...x.hang, ...x.flat].map(i => i.id).sort(),
        ).toEqual(x.items.map(i => i.id).sort());
      }
      for (const t of x.tumble) {
        expect(s.dryer).toBe(true);
        if (t.programme && t.items.length > 1) {
          expect(weigh(t.items)).toBeLessThanOrEqual(t.programme.kg! + 0.011);
        }
        for (const i of t.items) {
          expect(care(i).tumble).toBe(true);
          expect(['machine', 'wool']).toContain(care(i).wash);
          if (i.care && i.care.heat !== 2) {
            expect(t.heat).toBe(1);
          }
          if (t.programme) {
            expect(t.heat === 1).toBe(t.programme.action !== 'normal');
          }
          expect(['wool', 'silk']).not.toContain(clothOf(i));
        }
      }
      if (x.both) {
        expect(x.both.programme.use).toBe('washdry');
        expect(x.items.every(i => heatOf(i) === 2)).toBe(true);
        expect(x.kg).toBeLessThanOrEqual(1);
      }
      if (x.also) {
        for (const i of x.items) {
          expect(x.also.programme.fabrics).toContain('hand');
        }
      }
      if (!x.set) {
        continue;
      }
      const { programme: p, temp, spin, max } = x.set;
      expect(x.k).not.toMatch(/hand|clean|wipe/);
      expect(p.temps).toContain(temp);
      if (spin !== undefined) {
        expect(spin).toBeLessThanOrEqual(p.spin!);
        expect(m.spins).toContain(spin);
      }
      if (x.items.length > 1) {
        expect(weigh(x.items)).toBeLessThanOrEqual(max! + 0.011);
      }
      for (const i of x.items) {
        const c = i.care;
        if (c) {
          expect(['machine', 'wool']).toContain(c.wash);
          expect(temp).toBeLessThanOrEqual(c.temp!);
          if (c.mild) {
            expect(p.action).not.toBe('normal');
            expect(spin).toBeLessThanOrEqual(800);
          }
          if (c.wash === 'wool') {
            expect(p.fabrics).toContain('wool');
          }
        } else {
          expect(temp).toBeLessThanOrEqual(care(i).temp ?? 30);
        }
        if (clothOf(i) === 'wool') {
          expect(p.fabrics).toContain('wool');
        }
        if (clothOf(i) === 'silk') {
          expect(p.fabrics).toContain('silk');
          expect(p.action).toBe('verymild');
        }
      }
      const L = x.items.map(i => hsl(i.hex).l);
      if (Math.min(...L) < 0.35) {
        expect(Math.max(...L)).toBeLessThanOrEqual(0.72);
      }
    }
  }
});
