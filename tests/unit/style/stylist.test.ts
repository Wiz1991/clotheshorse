import { describe, expect, it } from 'vitest';
import { forYou, gaps, outfits, slot } from '../../../shared/logic.ts';
import { ideas, ideasFor, sample } from '../../../shared/sample.ts';
import {
  contrastOf,
  cutOf,
  depthOf,
  dressAge,
  eyesOf,
  guide,
  judge,
  person,
  registerOf,
  ruleName,
  sameColour,
  shapeOf,
  TONES,
  tailored,
  toneOf,
  whyNotes,
} from '../../../shared/stylist.ts';
import type { Item, Look, Settings } from '../../../shared/types.ts';

const now = Date.UTC(2026, 11, 22, 9);
const S = sample(now);
const base = {
  dept: 'men',
  body: {},
  look: {},
  likes: {},
  sizes: {},
  homeSet: [],
  shops: [],
  warm: 0,
  dryer: false,
} as unknown as Settings;
const who = (
  look: Look = {},
  body: Settings['body'] = {},
  items = S.items,
  dept: Settings['dept'] = 'men',
) => {
  const settings = { ...base, look, body, dept };
  return { settings, items, p: person(items, settings, 2026) };
};
const thing = (x: Partial<Item>): Item => ({
  id: 'x',
  type: 'tee',
  name: '',
  brand: '',
  colour: '',
  hex: '#232d4b',
  pattern: 'plain',
  texture: 'jersey',
  size: '',
  comp: [],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: now,
  updated: now,
  ...x,
});
const white = thing({
  type: 'jeans',
  name: 'White jeans',
  colour: 'White',
  hex: '#f7f7f5',
  texture: 'denim',
  art: { type: 'jeans', color: '#f7f7f5', cut: 'straight' },
});
const slim = { height: 183, chest: 92, waist: 76, hip: 94 };
const short = { height: 165, chest: 96, waist: 80, hip: 96, inseam: 73 };
const full = { height: 178, chest: 116, waist: 108, hip: 112 };

describe('colours', () => {
  it('names every sample shade as a person would', () => {
    for (const [hex, tone] of [
      ['#f3f2ee', 'white'],
      ['#1c1d21', 'black'],
      ['#a9c0dc', 'sky'],
      ['#26304f', 'navy'],
      ['#d6cbb6', 'cream'],
      ['#6d2430', 'burgundy'],
      ['#a4a7ab', 'grey'],
      ['#5b6247', 'olive'],
      ['#3b3d42', 'charcoal'],
      ['#2d4a4a', 'teal'],
      ['#b7a27f', 'beige'],
      ['#b08a58', 'beige'],
      ['#5a3521', 'brown'],
      ['#2f4a3b', 'green'],
      ['#b5382c', 'red'],
      ['#4a3325', 'brown'],
      ['#e9e3d4', 'cream'],
    ] as const) {
      expect([hex, toneOf(hex)]).toEqual([hex, tone]);
    }
    for (const t of Object.keys(TONES) as (keyof typeof TONES)[]) {
      expect([t, toneOf(TONES[t].hex)]).toEqual([t, t]);
    }
  });
  it('reads skin, eyes and contrast in steps no finer than a phone photo allows', () => {
    expect(['#f6ede4', '#d7bd96', '#604134'].map(depthOf)).toEqual(['fair', 'medium', 'deep']);
    expect(['#3b2418', '#5f83a6'].map(eyesOf)).toEqual(['dark', 'light']);
    expect(contrastOf({ skin: '#f3e7db', hair: '#1d1a19' })).toBe('high');
    expect(contrastOf({ skin: '#eadaba', hair: '#c9a873' })).toBe('low');
    expect(contrastOf({ skin: '#eadaba', hair: '#1d1a19', bald: true })).toBeUndefined();
  });
  it('gives different people different colours', () => {
    const blue = guide(who({ eyes: '#5f83a6', skin: '#f3e7db', hair: '#c9a873' }).p);
    const dark = guide(who({ eyes: '#3b2418', skin: '#a07e56', hair: '#1d1a19' }).p);
    expect(blue.best).toContain('navy');
    expect(blue.best).not.toContain('orange');
    expect(dark.best).toContain('orange');
    expect(dark.best).not.toContain('sky');
  });
  it('warns about a colour that is nearly the skin itself', () => {
    expect(
      judge(thing({ type: 'knit', hex: '#bfa67f' }), who({ skin: '#bda27c' }).p, { owned: true })
        .notes[0].text,
    ).toBe('Beige is too close to your skin colour');
  });
  it('believes the person over every theory', () => {
    const p = who({ eyes: '#5f83a6', skin: '#f3e7db', tones: { navy: -0.8, orange: 0.9 } }).p;
    expect(judge(thing({ type: 'knit', hex: TONES.navy.hex }), p, { owned: true }).v).toBeLessThan(
      0,
    );
    expect(
      judge(thing({ type: 'knit', hex: TONES.orange.hex }), p, { owned: true }).v,
    ).toBeGreaterThan(0.5);
  });
  it('does not judge trousers by the face', () => {
    expect(
      judge(
        thing({ type: 'chinos', hex: '#bfa67f' }),
        who({ skin: '#bda27c', eyes: '#3b2418' }).p,
        { owned: true },
      ).notes.filter(n => n.k === 'colour'),
    ).toEqual([]);
  });
});

describe('build', () => {
  it('says only what the numbers clearly show', () => {
    expect(shapeOf({ ...base, body: slim })).toMatchObject({ tall: 'average', build: 'slim' });
    expect(shapeOf({ ...base, body: short })).toMatchObject({ tall: 'short' });
    expect(shapeOf({ ...base, body: full }).build).toBe('full');
    expect(shapeOf({ ...base, body: {} })).toEqual({});
    expect(shapeOf({ ...base, body: slim, look: { build: 'athletic' } }).build).toBe('athletic');
  });
  it('turns a skinny leg down for a slim build and a wide one for a short one', () => {
    const jeans = (cut: 'slim' | 'straight' | 'wide') =>
      thing({ type: 'jeans', hex: '#2b3f66', art: { type: 'jeans', color: '#2b3f66', cut } });
    const v = (cut: 'slim' | 'straight' | 'wide', b: Settings['body']) =>
      judge(jeans(cut), who({}, b).p, { owned: true }).v;
    expect(v('slim', slim)).toBeLessThan(0);
    expect(v('straight', slim)).toBeGreaterThan(0);
    expect(v('wide', short)).toBeLessThan(v('straight', short));
    expect(v('straight', full)).toBeGreaterThan(v('slim', full));
    expect(
      cutOf(
        tailored(
          thing({
            type: 'trousers',
            name: 'Tapered wool trousers',
            hex: '#33353b',
            texture: 'melange',
            art: { type: 'trousers', color: '#33353b', cut: 'slim' },
          }),
          who({}, slim).p,
        ),
      ),
    ).not.toBe('slim');
  });
  it('stays silent about a body it knows nothing of', () => {
    for (const i of ideas(now, 'men')) {
      expect(judge(i, who().p, { owned: true }).notes).toEqual([]);
    }
  });
});

describe('age', () => {
  const gilet = thing({ type: 'gilet', name: 'Light padded gilet', hex: '#29324f' });
  const hoodie = thing({
    type: 'hoodie',
    name: 'Printed hoodie',
    hex: '#8b8f96',
    pattern: 'print',
  });
  it('does not dress a young person like a 40 year old', () => {
    expect(judge(gilet, who({ born: 2001, seems: 'younger' }).p).no).toBe('Looks older than you');
    expect(judge(gilet, who({ born: 1976 }).p, { owned: true }).notes).toEqual([]);
    expect(dressAge(who({ born: 2001, seems: 'younger' }).p)!).toBeLessThan(25);
  });
  it('and not like a teenager either', () => {
    const v = judge(hoodie, who({ born: 1999, seems: 'younger' }).p, { owned: true });
    expect(v.v).toBeLessThan(0);
    expect(v.notes[0].text).toBe('Makes you look younger still');
    expect(registerOf(hoodie)).toBeLessThan(-0.55);
  });
  it('says nothing when no age is given', () => {
    expect(judge(gilet, who().p, { owned: true }).notes).toEqual([]);
  });
});

describe('what the person wears and says', () => {
  it('leaves out colours that nothing in the wardrobe points to', () => {
    expect(judge(white, who().p).no).toBe('You own no white trousers');
    expect(gaps({ items: S.items, settings: base }, [white]).ideas).toEqual([]);
    const some = [...S.items, { ...white, id: 'mine', total: 20 }];
    expect(judge({ ...white, hex: '#f1f1ee' }, who({}, {}, some).p).no).toBeUndefined();
  });
  it('lets the person overrule that', () => {
    expect(
      judge(
        white,
        who({ rules: [{ id: 'a', say: 'love', slot: 'bottom', tone: 'white', at: 1 }] }).p,
      ).no,
    ).toBeUndefined();
  });
  it('starts without any rule of its own', () => {
    expect(who().p.look.rules).toBeUndefined();
    expect(judge(thing({ type: 'jeans', hex: '#f7f7f5' }), who({}, {}, []).p).no).toBeUndefined();
  });
  it('keeps a no for good, everywhere', () => {
    const rules = [
      { id: 'a', say: 'never' as const, type: 'overshirt' as const, at: 1 },
      { id: 'b', say: 'never' as const, slot: 'mid' as const, tone: 'navy' as const, at: 1 },
    ];
    const w = who({ rules });
    const g = gaps(
      { items: S.items, settings: w.settings },
      ideasFor({ items: S.items, settings: w.settings }),
    ).ideas;
    expect(g.length).toBeGreaterThan(3);
    expect(g.some(i => i.item.type === 'overshirt')).toBe(false);
    expect(g.some(i => slot(i.item) === 'mid' && toneOf(i.item.hex) === 'navy')).toBe(false);
  });
  it('names a rule in plain words', () => {
    expect([
      ruleName({ slot: 'bottom', tone: 'white' }),
      ruleName({ type: 'jeans', cut: 'slim' }),
      ruleName({ type: 'hoodie' }),
      ruleName({ tone: 'yellow' }),
      ruleName({ slot: 'top', pattern: 'print' }),
    ]).toEqual(['White trousers', 'Slim jeans', 'Hoodies', 'Yellow', 'Printed tops']);
  });
});

describe('the whole thing', () => {
  it('suggests different pieces to different people, each with a reason about them', () => {
    const a = who(
      { eyes: '#5f83a6', skin: '#f3e7db', hair: '#c9a873', born: 2002, seems: 'younger' },
      slim,
    );
    const b = who(
      { eyes: '#3b2418', skin: '#825c43', hair: '#1d1a19', born: 1980 },
      { ...full, height: 168 },
    );
    const top = (w: ReturnType<typeof who>) =>
      gaps(
        { items: S.items, settings: w.settings },
        ideasFor({ items: S.items, settings: w.settings }),
      ).ideas.slice(0, 6);
    const A = top(a);
    const B = top(b);
    const key = (x: typeof A) =>
      x.map(i => `${i.item.type} ${toneOf(i.item.hex)} ${cutOf(i.item) ?? ''}`);
    expect(key(A)).not.toEqual(key(B));
    for (const i of [...A, ...B]) {
      for (const w of i.why) {
        expect(w).not.toMatch(/You (wear|own)/);
      }
    }
    expect(A.filter(i => i.why.length).length).toBeGreaterThan(2);
    for (const i of A) {
      expect(i.item.type).not.toBe('gilet');
    }
  });
  it('changes which outfit comes first, without breaking weather and occasion', () => {
    const w = who({ eyes: '#3b2418', skin: '#825c43', hair: '#1d1a19' }, slim);
    const ctx = { occ: 'casual' as const, now, temp: 9, rain: false };
    const plain = outfits(S.items, ctx, { n: 5 });
    const mine = outfits(S.items, { ...ctx, person: w.p }, { n: 5 });
    expect(mine.map(x => x.ids.join())).not.toEqual(plain.map(x => x.ids.join()));
    for (const x of mine) {
      expect(x.o.bottom && x.o.top && x.o.shoes).toBeTruthy();
    }
    for (const x of mine) {
      expect(plain[0].score - outfits(S.items, ctx, { n: 1, lock: x.o })[0].score).toBeLessThan(
        2.2,
      );
    }
  });
  it('says why an outfit works on the person, and nothing without a profile', () => {
    const w = who({ eyes: '#5f83a6', skin: '#f3e7db', hair: '#c9a873' }, slim);
    const ctx = { occ: 'casual' as const, now, temp: 9, rain: false };
    const best = outfits(S.items, { ...ctx, person: w.p }, { n: 1 })[0].o;
    expect(forYou(best, { ...ctx, person: w.p })).toMatch(/eyes|skin|build|leg|shoulders|liked/);
    expect(forYou(best, ctx)).toBeUndefined();
    expect(forYou(best, { ...ctx, person: who().p })).toBeUndefined();
  });
  it('has nothing to say, and changes nothing, for an empty profile', () => {
    const ctx = { occ: 'smartcasual' as const, now, temp: 9, rain: false };
    expect(outfits(S.items, { ...ctx, person: who().p }, { n: 5 }).map(x => x.ids)).toEqual(
      outfits(S.items, ctx, { n: 5 }).map(x => x.ids),
    );
    expect(whyNotes({ v: 0, notes: [] })).toEqual([]);
  });
});

it('the same colour is judged by hue as well as lightness', () => {
  expect(sameColour('#1f2a44', '#4a1a26'), 'navy and burgundy').toBe(false);
  expect(sameColour('#1f2a44', '#1b1b1d'), 'navy and black').toBe(false);
  expect(sameColour('#ffffff', '#f4f1ea'), 'white and off-white').toBe(true);
  expect(sameColour('#1f2a44', '#232f4b'), 'two navies').toBe(true);
});
