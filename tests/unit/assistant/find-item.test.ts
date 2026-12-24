// "The green shirt": which piece is meant, and when nobody can be sure.
import { describe, expect, it } from 'vitest';
import { find } from '../../../shared/find.ts';
import { kindOnly } from '../../../shared/language/garment-words.ts';
import type { Item } from '../../../shared/types.ts';

const it1 = (
  id: string,
  type: Item['type'],
  colour: string,
  hex: string,
  o: Partial<Item> = {},
): Item => ({
  id,
  type,
  name: id,
  brand: '',
  colour,
  hex,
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
  created: 0,
  updated: 0,
  ...o,
});
const W = [
  it1('greenshirt', 'shirt', 'Moss', '#4d6b3c', { name: 'Linen shirt', brand: 'Arket' }),
  it1('greentee', 'tee', 'Forest green', '#2f5d3a', { name: 'Pocket tee' }),
  it1('whiteshirt', 'shirt', 'White', '#f7f8fa', { name: 'Oxford shirt', brand: 'Uniqlo' }),
  it1('rock', 'tee', 'Dark grey', '#4a4a4d', {
    name: 'Tour tee',
    look: 'Dark, washed-out grey T-shirt with the name of a rock band on the chest',
    pattern: 'print',
  }),
  it1('greytee', 'tee', 'Grey', '#8f9194', { name: 'Supima tee', brand: 'Uniqlo' }),
  it1('whitetee1', 'tee', 'White', '#f8f8f6', {
    name: 'Heavyweight tee',
    home: true,
    tags: ['old'],
  }),
  it1('whitetee2', 'tee', 'Off-white', '#f2efe6', { name: 'Boxy tee' }),
  it1('sweats', 'sweats', 'Grey marl', '#9b9da1', { name: 'Sweatpants', brand: 'Uniqlo' }),
  it1('chinos', 'chinos', 'Stone', '#cdbf9f', { name: 'Chinos' }),
  it1('jeans', 'jeans', 'Black', '#16171a', { name: 'Slim jeans', brand: "Levi's" }),
  it1('boots', 'boot', 'Brown', '#5a3a22', { name: 'Chelsea boots' }),
];
const best = (w: string, o?: Parameters<typeof find>[2]) => {
  const f = find(w, W, o);
  return [f.hits[0]?.item.id, f.sure];
};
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
  ])('%s', (w, id) => {
    expect(best(w)).toEqual([id, true]);
  });
  it('what is worn at home speaks for home clothes, when they say so', () => {
    expect(best('the white t-shirt', { home: [] })).toEqual(['whitetee1', true]);
  });
  it('two of the same are one', () => {
    const two = [W[0], { ...W[0], id: 'twin' }];
    expect(find('green shirt', two).sure).toBe(true);
  });
});
describe('nobody can be sure', () => {
  it('several fit', () => {
    const f = find('the white t-shirt', W);
    expect(f.sure).toBe(false);
    expect(f.hits.map(h => h.item.id).sort()).toEqual(['whitetee1', 'whitetee2']);
  });
  it('something else than what was said', () => {
    const f = find(
      'the green shirt',
      W.filter(i => i.id !== 'greenshirt'),
    );
    expect(f.sure).toBe(false);
    expect(f.hits[0].item.id).toBe('greentee');
  });
  it('a word that nothing explains', () => {
    const f = find('the pirate t-shirt', W);
    expect(f.sure).toBe(false);
    expect(f.missed).toEqual(['pirate']);
    expect(f.hits.length).toBeGreaterThan(2);
  });
  it('only the kind', () => {
    expect(find('the t-shirt', W).sure).toBe(false);
    expect(find('the boots', W).sure).toBe(true);
  });
  it('nothing of the sort', () => {
    expect(find('the purple ski helmet', W).sure).toBe(false);
    expect(find('a scarf', W).hits).toEqual([]);
    expect(find('that one', W).hits).toEqual([]);
  });
});
it('knows a kind on its own', () => {
  expect(kindOnly('boots')).toEqual(['boot']);
  expect(kindOnly('the jackets')).toEqual(['jacket', 'shell']);
  expect(kindOnly('black jeans')).toBeNull();
  expect(kindOnly('tuba')).toBeNull();
});
