// Styles: which pieces go into which, and what words ask for one.
import { describe, expect, it } from 'vitest';
import {
  answer,
  asStyle,
  eventIn,
  forOcc,
  OCC,
  OCCASIONS,
  parseAsk,
  pieces,
  styleIn,
  stylesOf,
} from '../../../shared/logic.ts';
import type { Occasion } from '../../../shared/types.ts';
import { anItem, NOW } from '../../fixtures/wardrobe.ts';

const oxfordShirt = anItem({ id: 'oxford shirt', type: 'shirt', hex: '#e8edf5' });
const hoodie = anItem({ id: 'hoodie', type: 'hoodie', hex: '#8f9499' });
const WARDROBE = [
  oxfordShirt,
  anItem({ id: 'flannel shirt', type: 'shirt', pattern: 'check', hex: '#7a2f35' }),
  anItem({ id: 'plain tee', type: 'tee', hex: '#f4f4f2' }),
  anItem({ id: 'band tee', type: 'tee', pattern: 'print', hex: '#33363b' }),
  hoodie,
  anItem({ id: 'jumper', type: 'knit' }),
  anItem({ id: 'blazer', type: 'blazer' }),
  anItem({ id: 'overshirt', type: 'overshirt', hex: '#5d6147' }),
  anItem({ id: 'jeans', type: 'jeans', hex: '#2f4a78' }),
  anItem({ id: 'chinos', type: 'chinos', hex: '#c8b08a' }),
  anItem({ id: 'wool trousers', type: 'trousers', hex: '#4b4e55' }),
  anItem({ id: 'sweatpants', type: 'sweats', hex: '#8f9499' }),
  anItem({ id: 'trainers', type: 'sneaker', hex: '#f0f0ee' }),
  anItem({ id: 'loafers', type: 'loafer', hex: '#4a3325' }),
  anItem({ id: 'boots', type: 'boot', hex: '#4a3325' }),
  anItem({ id: 'coat', type: 'coat', hex: '#2b2d31' }),
  anItem({ id: 'jacket', type: 'jacket', hex: '#33363b' }),
  anItem({ id: 'sofa tee', type: 'tee', home: true }),
];

/** The best outfits of a style, each as the ids of its pieces. */
const bestOutfits = (style: Occasion, count: number) =>
  answer(WARDROBE, { occ: style, now: NOW, temp: 13, rain: false }, { n: count }).ready.map(
    scored => pieces(scored.o).map(piece => piece.id),
  );
const bestOutfit = (style: Occasion) => bestOutfits(style, 1)[0];

describe('the outfits of a style', () => {
  it.each<{ style: Occasion; unfit: string[] }>([
    { style: 'street', unfit: ['blazer', 'loafers', 'chinos', 'oxford shirt', 'wool trousers'] },
    { style: 'smartcasual', unfit: ['hoodie', 'sweatpants'] },
    { style: 'smart', unfit: ['hoodie', 'sweatpants', 'jeans', 'band tee', 'trainers'] },
    { style: 'sporty', unfit: ['jeans', 'blazer', 'coat', 'loafers'] },
  ])('leave out what does not belong to $style', ({ style, unfit }) => {
    const worn = new Set(bestOutfits(style, 6).flat());

    for (const id of unfit) {
      expect(worn, id).not.toContain(id);
    }
  });

  it.each(OCCASIONS)('exist for %s, and never have clothes for at home in them', style => {
    expect(bestOutfits(style, 3).length).toBeGreaterThan(0);
    expect(bestOutfits(style, 6).flat()).not.toContain('sofa tee');
  });

  it('really differ from those of the other styles', () => {
    const outfits = OCCASIONS.map(style => bestOutfit(style).toSorted().join());

    expect(new Set(outfits).size).toBe(outfits.length);
  });

  it('look like street for street: trainers, and a hoodie, a print or an overshirt', () => {
    const outfit = bestOutfit('street');

    expect(outfit).toContain('trainers');
    expect(outfit.some(id => ['hoodie', 'band tee', 'overshirt'].includes(id))).toBe(true);
  });
});

describe('the styles of a piece', () => {
  it('are the ones that were chosen for it, before any rule', () => {
    const streetShirt = anItem({ type: 'shirt', styles: ['street'] });

    expect(forOcc(streetShirt, 'street')).toBe(true);
    expect(forOcc(streetShirt, 'smart')).toBe(false);
  });

  it('do not keep a rain jacket at home', () => {
    const rainJacket = anItem({ type: 'shell', rain: true, styles: ['sporty'] });

    expect(forOcc(rainJacket, 'smart')).toBe(true);
  });

  it('follow from its kind when none were chosen', () => {
    expect(stylesOf(oxfordShirt)).toEqual(['casual', 'smartcasual', 'smart']);
    expect(stylesOf(hoodie)).toEqual(['casual', 'street', 'sporty']);
  });
});

describe('words that ask for a style', () => {
  it.each([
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
  ])('"%s" asks for %s', (words, style) => {
    expect(styleIn(words)).toBe(style);
  });

  it.each(OCCASIONS)('%s is not asked for by a word that means nothing', style => {
    expect(OCC[style].words.test('zzz')).toBe(false);
  });

  it('also say what kind of event it is', () => {
    expect(eventIn('Dinner at Kiln')).toBe('evening');
  });

  it('set a usual time when none was said', () => {
    const dinner = parseAsk('dinner on friday', NOW);
    const office = parseAsk('office tomorrow', NOW);

    expect(dinner.occ).toBe('smartcasual');
    expect(new Date(dinner.at!).getHours()).toBe(19);
    expect(new Date(office.at!).getHours()).toBe(9);
  });
});

describe('an occasion in older data', () => {
  it.each([
    ['everyday', 'casual'],
    ['work', 'smartcasual'],
    ['date', 'smartcasual'],
    ['dinner', 'smartcasual'],
    ['active', 'sporty'],
    ['smart', 'smart'],
    ['casual', 'casual'],
    ['toString', 'casual'],
    [null, 'casual'],
  ])('%s is understood as %s', (stored, style) => {
    expect(asStyle(stored)).toBe(style);
  });
});
