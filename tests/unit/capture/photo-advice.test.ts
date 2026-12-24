// The checks a picture goes through before it is sent, and what the review asks about.
import { describe, expect, test } from 'vitest';
import type { Draft, Item } from '../../../shared/types.ts';
import { advice, judge, type Px } from '../../../web/src/lib/photo.ts';
import { compKnown, complete, doubts, settled, twin } from '../../../web/src/ui/add/drafts.ts';

/** A garment with ribs on a plain sheet, 600 by 800. */
function photo({
  cloth = [42, 52, 84],
  sheet = 205,
  box = [150, 160, 450, 640],
  light = 1,
  blur = 0,
}: {
  cloth?: number[];
  sheet?: number;
  box?: number[];
  light?: number;
  blur?: number;
} = {}): Px {
  const width = 600;
  const height = 800;
  const data = new Uint8ClampedArray(width * height * 4);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const on = x >= box[0] && x < box[2] && y >= box[1] && y < box[3];
      const rib = on ? (x % 8 < 4 ? 14 : -10) : 0;
      const n = rnd() * 5;
      const k = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        data[k + c] = ((on ? cloth[c] : sheet - c * 3) + rib + n) * light;
      }
      data[k + 3] = 255;
    }
  }
  for (let pass = 0; pass < (blur ? 2 : 0); pass++) {
    for (const step of [4, width * 4]) {
      const src = data.slice();
      for (let i = 0; i < data.length; i++) {
        if (i % 4 === 3) {
          continue;
        }
        let s = 0;
        let m = 0;
        for (let d = -blur; d <= blur; d++) {
          const j = i + d * step;
          if (j >= 0 && j < data.length) {
            s += src[j];
            m++;
          }
        }
        data[i] = s / m;
      }
    }
  }
  return { data, width, height };
}
const front = (o?: Parameters<typeof photo>[0]) => judge(photo(o), 'front', { w: 3000, h: 4000 });
const bad = (o?: Parameters<typeof photo>[0]) =>
  front(o)
    .results.filter(r => r.state !== 'ok')
    .map(r => r.id);

describe('photo check', () => {
  test('a good picture passes, dark cloth and pale cloth alike', () => {
    expect(bad()).toEqual([]);
    expect(bad({ cloth: [215, 205, 180], sheet: 120 })).toEqual([]);
    expect(advice(front())).toBeUndefined();
  });
  test('blurred, too dark and cut off are told apart, each with one thing to do', () => {
    expect(bad({ blur: 7 })).toContain('sharp');
    expect(bad({ light: 0.12 })).toContain('light');
    expect(bad({ box: [-10, 160, 330, 640] })).toContain('frame');
    for (const o of [{ blur: 7 }, { light: 0.12 }, { box: [-10, 160, 330, 640] }]) {
      const a = advice(front(o));
      expect(front(o).ok).toBe(false);
      expect(a?.tip).toBeTruthy();
    }
  });
  test('the colour of the garment is measured, not the sheet', () => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(front().colour.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r + 20);
    expect(r).toBeLessThan(80);
    expect(g).toBeLessThan(90);
  });
});

const item = (p: Partial<Item>): Item =>
  ({
    id: 'i1',
    type: 'tee',
    name: 'White T-shirt',
    brand: 'Cos',
    colour: 'White',
    hex: '#e8e6e1',
    pattern: 'plain',
    texture: 'jersey',
    size: 'M',
    comp: [],
    tags: [],
    photos: {},
    status: 'ready',
    src: {},
    ...p,
  }) as Item;
const draft = (p: Partial<Draft>): Draft => ({
  id: 'd1',
  from: 'photos',
  state: 'ready',
  item: {},
  unsure: [],
  created: 1,
  ...p,
});

describe('review', () => {
  test('a name and a type are always asked for, answered questions are not', () => {
    const d = draft({ unsure: ['colour'], item: { colour: 'Navy', src: { colour: 'guess' } } });
    expect(doubts(d, d.item)).toEqual(['type', 'name', 'colour']);
    expect(complete(d, d.item)).toBe(false);
    const i: Partial<Item> = {
      type: 'tee',
      name: 'Navy T-shirt',
      colour: 'Navy',
      src: { colour: 'you', type: 'you' },
    };
    expect(doubts(d, i)).toEqual([]);
    expect(complete(d, i)).toBe(true);
    expect(complete({ ...d, state: 'working' }, i)).toBe(false);
  });
  test('fibre content only counts when somebody read it', () => {
    const comp = [{ fibre: 'cotton', pct: 100 }];
    for (const s of ['label', 'shop', 'order', 'you'] as const) {
      expect(compKnown({ comp, src: { comp: s } })).toBe(true);
    }
    for (const s of ['photo', 'guess'] as const) {
      expect(compKnown({ comp, src: { comp: s } })).toBe(false);
    }
    expect(compKnown({ comp, src: {} })).toBe(false);
    expect(
      JSON.stringify(
        settled({ comp, colour: 'Navy', src: { comp: 'guess', colour: 'photo' } }, []),
      ),
    ).not.toContain('cotton');
    expect(settled({ comp, src: { comp: 'label' } }, [])).toEqual([
      { from: 'From the label', what: '100% cotton' },
    ]);
  });
  test('one that is already there is recognised, samples and other colours are not', () => {
    const own = [item({})];
    const like: Partial<Item> = {
      type: 'tee',
      name: 'Tee',
      hex: '#efeee9',
      colour: 'White',
      src: {},
    };
    expect(twin(like, own)).toMatchObject({ sure: false });
    expect(twin({ ...like, name: 'white t-shirt', brand: 'COS' }, own)).toMatchObject({
      sure: true,
    });
    expect(twin({ ...like, hex: '#20304f' }, own)).toBeNull();
    expect(twin(like, [item({ sample: true })])).toBeNull();
    expect(twin({ ...like, brand: 'Arket' }, own)).toBeNull();
    expect(
      twin({ type: 'knit', code: '450-531', hex: '#000000' }, [item({ code: '450531' })]),
    ).toMatchObject({ sure: true });
  });
});
