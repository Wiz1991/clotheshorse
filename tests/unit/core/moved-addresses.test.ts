import { expect, test } from 'vitest';
import { moved, readRoute } from '../../../web/src/lib/route.ts';

test('an address of version 0.1 leads to the screen that took over', () => {
  for (const [from, to] of [
    ['shop', 'wardrobe-wanted'],
    ['shop-saved', 'wardrobe-wanted'],
    ['fit-check', 'wardrobe-wanted'],
    ['fit', 'you-size'],
    ['fit-style', 'you-style'],
    ['fit-tryon', 'you-photos'],
    ['fit-s5', 'item-s5/fit'],
    ['setup', 'you-settings'],
    ['setup-weather', 'you-weather'],
    ['you-photos/s1,s2', 'tryon-s1,s2'],
  ]) {
    expect(moved(from), from).toBe(to);
  }
  for (const h of [
    'today',
    'wardrobe',
    'item-s1',
    'item-fit-shirt',
    'plan-2026-12-24',
    'trip-1',
    'you',
    'you-photos',
    'tryon-s1,s2',
    'wall',
    'constructor',
    '',
  ]) {
    expect(moved(h), h).toBe(h);
  }
});

test('an address that was cut off opens its screen all the same', () => {
  expect(readRoute('item-50%')).toEqual({ name: 'item', id: '50%', part: '' });
});
