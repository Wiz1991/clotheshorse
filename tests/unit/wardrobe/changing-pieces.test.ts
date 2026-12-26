// What stays on when one piece is changed, added or taken off.
import { expect, test } from 'vitest';
import { exchange } from '../../../shared/logic.ts';
import type { GarmentType } from '../../../shared/types.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

const piece = (id: string, type: GarmentType) => anItem({ id, type });
const tee = piece('tee', 'tee');
const jeans = piece('jeans', 'jeans');
const dress = piece('dress', 'dress');
const scarf = piece('scarf', 'scarf');
const beanie = piece('beanie', 'beanie');

const idsOf = (...given: Parameters<typeof exchange>) => exchange(...given).map(item => item.id);

test('changing one piece keeps both accessories', () => {
  const shirt = piece('shirt', 'shirt');
  expect(idsOf([tee, jeans, scarf, beanie], tee, shirt)).toEqual([
    'shirt',
    'jeans',
    'scarf',
    'beanie',
  ]);
});

test('of two accessories only the one that was tapped is changed or taken off', () => {
  const cap = piece('cap', 'cap');
  expect(idsOf([tee, jeans, scarf, beanie], scarf, cap)).toEqual(['tee', 'jeans', 'cap', 'beanie']);
  expect(idsOf([tee, jeans, scarf, beanie], beanie, undefined)).toEqual(['tee', 'jeans', 'scarf']);
});

test('one more accessory joins the others, a second scarf takes the place of the first', () => {
  const other = piece('other', 'scarf');
  expect(idsOf([tee, jeans, scarf], undefined, beanie)).toEqual([
    'tee',
    'jeans',
    'scarf',
    'beanie',
  ]);
  expect(idsOf([tee, jeans, scarf], undefined, other)).toEqual(['tee', 'jeans', 'other']);
});

test('a dress takes the place of top and trousers, and the other way round', () => {
  expect(idsOf([tee, jeans, scarf], undefined, dress)).toEqual(['scarf', 'dress']);
  expect(idsOf([dress, scarf], undefined, tee)).toEqual(['scarf', 'tee']);
});
