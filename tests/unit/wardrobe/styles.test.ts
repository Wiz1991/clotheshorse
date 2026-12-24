// Styles: which pieces go into which, and what words ask for one.
import { expect, describe as group, test } from 'vitest';
import {
  answer,
  asStyle,
  type Ctx,
  eventIn,
  forOcc,
  OCC,
  OCCASIONS,
  parseAsk,
  pieces,
  styleIn,
  stylesOf,
} from '../../../shared/logic.ts';
import type { Item, Occasion } from '../../../shared/types.ts';

let n = 0;
const item = (p: Partial<Item>): Item => ({
  id: 'i' + n++,
  type: 'tee',
  name: 'x',
  brand: '',
  colour: 'Navy',
  hex: '#26304f',
  pattern: 'plain',
  texture: 'jersey',
  size: 'M',
  comp: [],
  tags: [],
  photos: {},
  src: {},
  status: 'ready',
  wears: 0,
  total: 0,
  created: 1,
  updated: 1,
  ...p,
});
const now = new Date(2026, 9, 12, 10).getTime();
const ctx = (occ: Occasion, more: Partial<Ctx> = {}): Ctx => ({
  occ,
  now,
  temp: 13,
  rain: false,
  ...more,
});
const ALL = [
  item({ id: 'oxford', type: 'shirt', hex: '#e8edf5' }),
  item({ id: 'flannel', type: 'shirt', pattern: 'check', hex: '#7a2f35' }),
  item({ id: 'plain', type: 'tee', hex: '#f4f4f2' }),
  item({ id: 'band', type: 'tee', pattern: 'print', hex: '#33363b' }),
  item({ id: 'hoodie', type: 'hoodie', hex: '#8f9499' }),
  item({ id: 'knit', type: 'knit' }),
  item({ id: 'blazer', type: 'blazer' }),
  item({ id: 'over', type: 'overshirt', hex: '#5d6147' }),
  item({ id: 'jeans', type: 'jeans', hex: '#2f4a78' }),
  item({ id: 'chinos', type: 'chinos', hex: '#c8b08a' }),
  item({ id: 'wool', type: 'trousers', hex: '#4b4e55' }),
  item({ id: 'sweats', type: 'sweats', hex: '#8f9499' }),
  item({ id: 'runner', type: 'sneaker', hex: '#f0f0ee' }),
  item({ id: 'loafer', type: 'loafer', hex: '#4a3325' }),
  item({ id: 'boot', type: 'boot', hex: '#4a3325' }),
  item({ id: 'coat', type: 'coat', hex: '#2b2d31' }),
  item({ id: 'jacket', type: 'jacket', hex: '#33363b' }),
  item({ id: 'sofa', type: 'tee', home: true }),
];
const best = (o: Occasion, k = 3) =>
  answer(ALL, ctx(o), { n: k }).ready.map(r => pieces(r.o).map(i => i.id));
group('what belongs where', () => {
  test('each style leaves out what does not belong to it', () => {
    const of = (o: Occasion) => new Set(best(o, 6).flat());
    for (const x of ['blazer', 'loafer', 'chinos', 'oxford', 'wool']) {
      expect(of('street'), `street ${x}`).not.toContain(x);
    }
    for (const x of ['hoodie', 'sweats']) {
      expect(of('smartcasual'), `smart casual ${x}`).not.toContain(x);
    }
    for (const x of ['hoodie', 'sweats', 'jeans', 'band', 'runner']) {
      expect(of('smart'), `smart ${x}`).not.toContain(x);
    }
    for (const x of ['jeans', 'blazer', 'coat', 'loafer']) {
      expect(of('sporty'), `sporty ${x}`).not.toContain(x);
    }
    for (const o of OCCASIONS) {
      expect(best(o).length, o).toBeGreaterThan(0);
      expect(of(o), 'clothes for at home never go out').not.toContain('sofa');
    }
  });
  test('the styles really differ', () => {
    const top = OCCASIONS.map(o => best(o, 1)[0].slice().sort().join());
    expect(new Set(top).size).toBe(top.length);
    expect(best('street', 1)[0].some(x => ['hoodie', 'band', 'over'].includes(x))).toBe(true);
    expect(best('street', 1)[0]).toContain('runner');
  });
  test('what was chosen for a piece goes before the rule, and a rain jacket always comes along', () => {
    const shirt = item({ type: 'shirt', styles: ['street'] });
    expect(forOcc(shirt, 'street')).toBe(true);
    expect(forOcc(shirt, 'smart')).toBe(false);
    expect(forOcc(item({ type: 'shell', rain: true, styles: ['sporty'] }), 'smart')).toBe(true);
    expect(stylesOf(ALL[0])).toEqual(['casual', 'smartcasual', 'smart']);
    expect(stylesOf(ALL[4])).toEqual(['casual', 'street', 'sporty']);
  });
});
group('words', () => {
  test('what somebody is going to asks for a style, and a style can be said outright', () => {
    for (const [t, o] of [
      ['smart casual dinner', 'smartcasual'],
      ['dinner with Sam', 'smartcasual'],
      ['a wedding', 'smart'],
      ['streetwear', 'street'],
      ['festival', 'street'],
      ['gym', 'sporty'],
      ['client meeting', 'smartcasual'],
      ['coffee with friends', 'casual'],
      ['something smart', 'smart'],
      ['hello', null],
    ] as const) {
      expect(styleIn(t), t).toBe(o);
    }
    expect(eventIn('Dinner at Kiln')).toBe('evening');
    const p = parseAsk('dinner on friday', now);
    expect(p.occ).toBe('smartcasual');
    expect(new Date(p.at!).getHours()).toBe(19);
    expect(new Date(parseAsk('office tomorrow', now).at!).getHours()).toBe(9);
  });
  test('older data is understood', () => {
    expect(
      ['everyday', 'work', 'date', 'dinner', 'active', 'smart', 'casual', 'toString', null].map(
        asStyle,
      ),
    ).toEqual([
      'casual',
      'smartcasual',
      'smartcasual',
      'smartcasual',
      'sporty',
      'smart',
      'casual',
      'casual',
      'casual',
    ]);
    for (const o of OCCASIONS) {
      expect(OCC[o].words.test('zzz')).toBe(false);
    }
  });
});
