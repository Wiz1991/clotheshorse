import { expect, test } from 'vitest';
import { chooseTurn } from '../../../web/src/app/choose-turn.ts';

const onPhone = (from: string, to: string, before?: string) =>
  chooseTurn({ from, to, before, isWide: false });
const onLaptop = (from: string, to: string) => chooseTurn({ from, to, isWide: true });

test('the four tabs lie beside each other and fade', () => {
  expect(onPhone('today', 'wardrobe')).toBe('fade');
  expect(onPhone('plan', 'laundry')).toBe('fade');
});

test('on a phone a page further in comes from the right and leaves to the right', () => {
  expect(onPhone('wardrobe', 'item-s1')).toBe('push');
  expect(onPhone('item-s1', 'wardrobe', 'wardrobe')).toBe('pop');
  expect(onPhone('laundry', 'laundry-machine')).toBe('push');
  expect(onPhone('laundry-machine', 'laundry')).toBe('pop');
  expect(onPhone('you', 'you-size')).toBe('push');
  expect(onPhone('you-size', 'you', 'you')).toBe('pop');
});

test('from one garment to another it goes on, and back to the one before', () => {
  expect(onPhone('item-s1', 'item-s2', 'wardrobe')).toBe('push');
  expect(onPhone('item-s2', 'item-s1', 'item-s1')).toBe('pop');
});

test('another tab from deep inside is no way back', () => {
  expect(onPhone('item-s1', 'plan', 'wardrobe')).toBe('fade');
});

test('what only opens something in the page does not turn it', () => {
  expect(onPhone('wardrobe', 'wardrobe-outfits')).toBeUndefined();
  expect(onPhone('laundry', 'laundry-darks')).toBeUndefined();
  expect(onPhone('today', 'today')).toBeUndefined();
  expect(onLaptop('you-size', 'you-weather')).toBeUndefined();
  expect(onPhone('you', 'you-data')).toBeUndefined();
});

test('on a laptop pages fade', () => {
  expect(onLaptop('wardrobe', 'item-s1')).toBe('fade');
});

test('the tablet on the wall and the first start stand alone', () => {
  expect(onPhone('today', 'wall')).toBeUndefined();
  expect(onPhone('welcome', 'today')).toBeUndefined();
});
