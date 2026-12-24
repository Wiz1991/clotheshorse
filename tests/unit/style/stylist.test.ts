// What the stylist says about one garment on one person: colour, build, age, and what they told it.
import { describe, expect, it } from 'vitest';
import { ideas } from '../../../shared/sample.ts';
import {
  contrastOf,
  cutOf,
  depthOf,
  dressAge,
  eyesOf,
  guide,
  judge,
  type Person,
  registerOf,
  ruleName,
  sameColour,
  shapeOf,
  TONES,
  tailored,
  toneOf,
} from '../../../shared/stylist.ts';
import type { Item, Settings } from '../../../shared/types.ts';
import {
  aPerson,
  FULL_BODY,
  SAMPLE_CLOTHES,
  SHORT_BODY,
  SLIM_BODY,
} from '../../fixtures/profile.ts';
import { someSettings } from '../../fixtures/state.ts';
import { anItem, NOW } from '../../fixtures/wardrobe.ts';

/** Without a name or a fabric, so that only what a test names is judged. */
const aPiece = (details: Partial<Item>) => anItem({ name: '', colour: '', comp: [], ...details });
/** Judged as something the person has already, not as something to buy. */
const judgeOwned = (item: Item, person: Person) => judge(item, person, { owned: true });

describe('the name of a colour', () => {
  it.each([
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
  ])('%s is what a person would call %s', (hex, tone) => {
    expect(toneOf(hex)).toBe(tone);
  });

  it.each(Object.entries(TONES))('%s is found again from its own shade', (tone, { hex }) => {
    expect(toneOf(hex)).toBe(tone);
  });
});

describe('the same colour', () => {
  it.each([
    ['navy and burgundy', '#1f2a44', '#4a1a26', false],
    ['navy and black', '#1f2a44', '#1b1b1d', false],
    ['white and off-white', '#ffffff', '#f4f1ea', true],
    ['two navies', '#1f2a44', '#232f4b', true],
  ])('is judged by hue as well as lightness: %s', (_, one, other, same) => {
    expect(sameColour(one, other)).toBe(same);
  });
});

describe('the colours of a person', () => {
  it('has skin and eyes in steps no finer than a phone photo allows', () => {
    expect(['#f6ede4', '#d7bd96', '#604134'].map(depthOf)).toEqual(['fair', 'medium', 'deep']);
    expect(['#3b2418', '#5f83a6'].map(eyesOf)).toEqual(['dark', 'light']);
  });

  it('has a contrast between skin and hair, when there is hair', () => {
    expect(contrastOf({ skin: '#f3e7db', hair: '#1d1a19' })).toBe('high');
    expect(contrastOf({ skin: '#eadaba', hair: '#c9a873' })).toBe('low');
    expect(contrastOf({ skin: '#eadaba', hair: '#1d1a19', bald: true })).toBeUndefined();
  });

  it('gives different people different colours', () => {
    const blueEyed = guide(
      aPerson({ look: { eyes: '#5f83a6', skin: '#f3e7db', hair: '#c9a873' } }),
    );
    const darkEyed = guide(
      aPerson({ look: { eyes: '#3b2418', skin: '#a07e56', hair: '#1d1a19' } }),
    );

    expect(blueEyed.best).toContain('navy');
    expect(blueEyed.best).not.toContain('orange');
    expect(darkEyed.best).toContain('orange');
    expect(darkEyed.best).not.toContain('sky');
  });
});

describe('a colour on a person', () => {
  it('comes with a warning when it is nearly the skin itself', () => {
    const person = aPerson({ look: { skin: '#bda27c' } });

    const { notes } = judgeOwned(aPiece({ type: 'knit', hex: '#bfa67f' }), person);

    expect(notes[0].text).toBe('Beige is too close to your skin colour');
  });

  it('is liked or not as the person says, over every theory', () => {
    const person = aPerson({
      look: { eyes: '#5f83a6', skin: '#f3e7db', tones: { navy: -0.8, orange: 0.9 } },
    });

    const navy = judgeOwned(aPiece({ type: 'knit', hex: TONES.navy.hex }), person);
    const orange = judgeOwned(aPiece({ type: 'knit', hex: TONES.orange.hex }), person);

    expect(navy.v).toBeLessThan(0);
    expect(orange.v).toBeGreaterThan(0.5);
  });

  it('does not matter for trousers, which are far from the face', () => {
    const person = aPerson({ look: { skin: '#bda27c', eyes: '#3b2418' } });

    const { notes } = judgeOwned(aPiece({ type: 'chinos', hex: '#bfa67f' }), person);

    expect(notes.filter(note => note.k === 'colour')).toEqual([]);
  });
});

describe('build', () => {
  const shapeWith = (details: Partial<Settings>) =>
    shapeOf(someSettings({ dept: 'men', ...details }));

  it('says only what the numbers clearly show', () => {
    expect(shapeWith({ body: SLIM_BODY })).toMatchObject({ tall: 'average', build: 'slim' });
    expect(shapeWith({ body: SHORT_BODY })).toMatchObject({ tall: 'short' });
    expect(shapeWith({ body: FULL_BODY }).build).toBe('full');
    expect(shapeWith({ body: {} })).toEqual({});
  });

  it('is what the person says, over the numbers', () => {
    expect(shapeWith({ body: SLIM_BODY, look: { build: 'athletic' } }).build).toBe('athletic');
  });

  it('turns a skinny leg down for a slim build and a wide one for a short one', () => {
    const jeansOn = (cut: 'slim' | 'straight' | 'wide', body: Settings['body']) => {
      const art = { type: 'jeans' as const, color: '#2b3f66', cut };
      return judgeOwned(aPiece({ type: 'jeans', hex: '#2b3f66', art }), aPerson({ body })).v;
    };

    expect(jeansOn('slim', SLIM_BODY)).toBeLessThan(0);
    expect(jeansOn('straight', SLIM_BODY)).toBeGreaterThan(0);
    expect(jeansOn('wide', SHORT_BODY)).toBeLessThan(jeansOn('straight', SHORT_BODY));
    expect(jeansOn('straight', FULL_BODY)).toBeGreaterThan(jeansOn('slim', FULL_BODY));
  });

  it('changes the cut of a piece that is suggested', () => {
    const slimTrousers = aPiece({
      type: 'trousers',
      name: 'Tapered wool trousers',
      hex: '#33353b',
      texture: 'melange',
      art: { type: 'trousers', color: '#33353b', cut: 'slim' },
    });

    const suggested = tailored(slimTrousers, aPerson({ body: SLIM_BODY }));

    expect(cutOf(suggested)).not.toBe('slim');
  });

  it('is not mentioned to somebody it knows nothing of', () => {
    const notes = ideas(NOW, 'men').map(idea => judgeOwned(idea, aPerson()).notes);

    expect(notes.length).toBeGreaterThan(0);
    expect(notes.flat()).toEqual([]);
  });
});

describe('age', () => {
  const gilet = aPiece({ type: 'gilet', name: 'Light padded gilet', hex: '#29324f' });
  const printedHoodie = aPiece({
    type: 'hoodie',
    name: 'Printed hoodie',
    hex: '#8b8f96',
    pattern: 'print',
  });

  it('does not dress a young person like a 40 year old', () => {
    const young = aPerson({ look: { born: 2001, seems: 'younger' } });

    expect(judge(gilet, young).no).toBe('Looks older than you');
    expect(dressAge(young)!).toBeLessThan(25);
  });

  it('has nothing against the same piece on somebody older', () => {
    expect(judgeOwned(gilet, aPerson({ look: { born: 1976 } })).notes).toEqual([]);
  });

  it('does not dress an adult like a teenager either', () => {
    const adult = aPerson({ look: { born: 1999, seems: 'younger' } });

    const verdict = judgeOwned(printedHoodie, adult);

    expect(verdict.v).toBeLessThan(0);
    expect(verdict.notes[0].text).toBe('Makes you look younger still');
    expect(registerOf(printedHoodie)).toBeLessThan(-0.55);
  });

  it('is not mentioned when it is not given', () => {
    expect(judgeOwned(gilet, aPerson()).notes).toEqual([]);
  });
});

describe('a colour the person does not wear', () => {
  const whiteJeans = aPiece({
    type: 'jeans',
    name: 'White jeans',
    colour: 'White',
    hex: '#f7f7f5',
    texture: 'denim',
    art: { type: 'jeans', color: '#f7f7f5', cut: 'straight' },
  });

  it('is not for them', () => {
    expect(judge(whiteJeans, aPerson()).no).toBe('You own no white trousers');
  });

  it('is fine once they own and wear it', () => {
    const items = [...SAMPLE_CLOTHES, { ...whiteJeans, id: 'mine', total: 20 }];

    const verdict = judge({ ...whiteJeans, hex: '#f1f1ee' }, aPerson({ items }));

    expect(verdict.no).toBeUndefined();
  });

  it('is fine when they say that they love it', () => {
    const loved = { id: 'a', say: 'love', slot: 'bottom', tone: 'white', at: 1 } as const;

    expect(judge(whiteJeans, aPerson({ look: { rules: [loved] } })).no).toBeUndefined();
  });

  it('is fine as long as nothing is known about their clothes', () => {
    const jeans = aPiece({ type: 'jeans', hex: '#f7f7f5' });

    expect(judge(jeans, aPerson({ items: [] })).no).toBeUndefined();
  });
});

describe('a rule of the person', () => {
  it('is never there from the start', () => {
    expect(aPerson().look.rules).toBeUndefined();
  });

  it.each([
    ['White trousers', { slot: 'bottom', tone: 'white' }],
    ['Slim jeans', { type: 'jeans', cut: 'slim' }],
    ['Hoodies', { type: 'hoodie' }],
    ['Yellow', { tone: 'yellow' }],
    ['Printed tops', { slot: 'top', pattern: 'print' }],
  ] as const)('has a name in plain words: %s', (name, rule) => {
    expect(ruleName(rule)).toBe(name);
  });
});
