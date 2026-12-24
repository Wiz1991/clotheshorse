// "The green shirt": which piece is meant, and when nobody can be sure.
import { describe, expect, it } from 'vitest';
import { find } from '../../../shared/find.ts';
import { kindOnly } from '../../../shared/language/garment-words.ts';
import type { Item } from '../../../shared/types.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

/** Without a fabric, so that only what a test names can be found. */
const aPiece = (details: Partial<Item>) => anItem({ size: '', comp: [], ...details });
const WARDROBE = [
  aPiece({
    id: 'greenshirt',
    type: 'shirt',
    colour: 'Moss',
    hex: '#4d6b3c',
    name: 'Linen shirt',
    brand: 'Arket',
  }),
  aPiece({
    id: 'greentee',
    type: 'tee',
    colour: 'Forest green',
    hex: '#2f5d3a',
    name: 'Pocket tee',
  }),
  aPiece({
    id: 'whiteshirt',
    type: 'shirt',
    colour: 'White',
    hex: '#f7f8fa',
    name: 'Oxford shirt',
    brand: 'Uniqlo',
  }),
  aPiece({
    id: 'rock',
    type: 'tee',
    colour: 'Dark grey',
    hex: '#4a4a4d',
    name: 'Tour tee',
    look: 'Dark, washed-out grey T-shirt with the name of a rock band on the chest',
    pattern: 'print',
  }),
  aPiece({
    id: 'greytee',
    type: 'tee',
    colour: 'Grey',
    hex: '#8f9194',
    name: 'Supima tee',
    brand: 'Uniqlo',
  }),
  aPiece({
    id: 'whitetee1',
    type: 'tee',
    colour: 'White',
    hex: '#f8f8f6',
    name: 'Heavyweight tee',
    home: true,
    tags: ['old'],
  }),
  aPiece({ id: 'whitetee2', type: 'tee', colour: 'Off-white', hex: '#f2efe6', name: 'Boxy tee' }),
  aPiece({
    id: 'sweats',
    type: 'sweats',
    colour: 'Grey marl',
    hex: '#9b9da1',
    name: 'Sweatpants',
    brand: 'Uniqlo',
  }),
  aPiece({ id: 'chinos', type: 'chinos', colour: 'Stone', hex: '#cdbf9f', name: 'Chinos' }),
  aPiece({
    id: 'jeans',
    type: 'jeans',
    colour: 'Black',
    hex: '#16171a',
    name: 'Slim jeans',
    brand: "Levi's",
  }),
  aPiece({ id: 'boots', type: 'boot', colour: 'Brown', hex: '#5a3a22', name: 'Chelsea boots' }),
];
const idsOf = (found: ReturnType<typeof find>) => found.hits.map(hit => hit.item.id);

describe('one piece clearly fits', () => {
  it.each([
    ['the Uniqlo grey sweatpants', 'sweats'],
    ['the gray sweatpants', 'sweats'],
    ['rock t-shirt', 'rock'],
    ['that dark washed out gray t-shirt with rock band text on it', 'rock'],
    ['the green shirt', 'greenshirt'],
    ['my brown boots', 'boots'],
    ['black jeans', 'jeans'],
    ['levis jeans', 'jeans'],
    ['the unqlo oxford shirt', 'whiteshirt'],
    ['linen shirt', 'greenshirt'],
    ['stone chinos', 'chinos'],
  ])('%s', (words, id) => {
    const found = find(words, WARDROBE);

    expect(idsOf(found)[0]).toBe(id);
    expect(found.sure).toBe(true);
  });

  it('when they are at home, and one of two is for at home', () => {
    const found = find('the white t-shirt', WARDROBE, { home: [] });

    expect(idsOf(found)[0]).toBe('whitetee1');
    expect(found.sure).toBe(true);
  });

  it('when there are two of the same', () => {
    const [shirt] = WARDROBE;

    const found = find('green shirt', [shirt, { ...shirt, id: 'twin' }]);

    expect(found.sure).toBe(true);
  });

  it('when they say only the kind, and there is one of it', () => {
    expect(find('the boots', WARDROBE).sure).toBe(true);
  });
});

describe('nobody can be sure', () => {
  it('when several fit', () => {
    const found = find('the white t-shirt', WARDROBE);

    expect(found.sure).toBe(false);
    expect(idsOf(found).sort()).toEqual(['whitetee1', 'whitetee2']);
  });

  it('when the nearest is something else than what was said', () => {
    const withoutIt = WARDROBE.filter(item => item.id !== 'greenshirt');

    const found = find('the green shirt', withoutIt);

    expect(found.sure).toBe(false);
    expect(idsOf(found)[0]).toBe('greentee');
  });

  it('when nothing explains one of the words', () => {
    const found = find('the pirate t-shirt', WARDROBE);

    expect(found.sure).toBe(false);
    expect(found.missed).toEqual(['pirate']);
    expect(found.hits.length).toBeGreaterThan(2);
  });

  it('when they say only the kind, and there are several of it', () => {
    expect(find('the t-shirt', WARDROBE).sure).toBe(false);
  });

  it('when there is nothing of the sort', () => {
    expect(find('the purple ski helmet', WARDROBE).sure).toBe(false);
  });

  it.each(['a scarf', 'that one'])('and finds nothing for "%s"', words => {
    expect(find(words, WARDROBE).hits).toEqual([]);
  });
});

describe('a kind on its own', () => {
  it.each([
    ['boots', ['boot']],
    ['the jackets', ['jacket', 'shell']],
  ])('is known: %s', (words, kinds) => {
    expect(kindOnly(words)).toEqual(kinds);
  });

  it.each(['black jeans', 'tuba'])('is not "%s"', words => {
    expect(kindOnly(words)).toBeNull();
  });
});

describe('a word that every object in JavaScript knows', () => {
  it('is an ordinary word', () => {
    expect(() => find('the constructor shirt', WARDROBE)).not.toThrow();
  });
});
