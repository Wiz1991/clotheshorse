import { describe, expect, it } from 'vitest';
import {
  goesAgainst,
  lessonsFrom,
  productKey,
  refusedProducts,
} from '../../../server/modules/shop/finds/lessons.ts';
import type { Deal } from '../../../shared/types.ts';
import { aFind } from '../../fixtures/shop.ts';
import { anItem, NOW } from '../../fixtures/wardrobe.ts';

const hoodie = anItem({ type: 'hoodie', name: 'Zip hoodie', colour: 'Burgundy', hex: '#642331' });
const refusedHoodie = (refused: Deal['refused'], details: Partial<Deal> = {}) =>
  aFind({ state: 'hidden', discarded: NOW, refused, item: hoodie, ...details });
const words = (deals: Deal[]) => lessonsFrom(deals).map(lesson => lesson.words);

describe('what "Not this" teaches', () => {
  it('learns nothing from one answer', () => {
    expect(lessonsFrom([refusedHoodie('style')])).toEqual([]);
  });
  it('learns nothing from two answers for different reasons', () => {
    expect(lessonsFrom([refusedHoodie('style'), refusedHoodie('colour')])).toEqual([]);
  });
  it('learns a kind of garment from two answers about style', () => {
    expect(words([refusedHoodie('style'), refusedHoodie('style')])).toEqual(['Hoodies']);
  });
  it('learns a colour from two answers about colour', () => {
    expect(words([refusedHoodie('colour'), refusedHoodie('colour')])).toEqual(['Burgundy']);
  });
  it('learns the lower price, and nothing about style, from two answers about price', () => {
    const lessons = lessonsFrom([
      refusedHoodie('price', { price: 90 }),
      refusedHoodie('price', { price: 70 }),
    ]);

    expect(lessons.map(lesson => lesson.words)).toEqual(['Hoodies from £70']);
    expect(goesAgainst(lessons[0], hoodie, 80)).toBe(true);
    expect(goesAgainst(lessons[0], hoodie, 60)).toBe(false);
  });
  it('learns nothing from "Have one"', () => {
    expect(lessonsFrom([refusedHoodie('have'), refusedHoodie('have')])).toEqual([]);
  });
  it('forgets a lesson that was taken back, until there are two new answers', () => {
    const old = [refusedHoodie('style'), refusedHoodie('style')];
    const later = [1, 2].map(day => refusedHoodie('style', { discarded: NOW + day }));
    const forgotten = { 'style:hoodie': NOW };

    expect(lessonsFrom(old, forgotten)).toEqual([]);
    expect(lessonsFrom([...old, later[0]], forgotten)).toEqual([]);
    expect(lessonsFrom([...old, ...later], forgotten)).toHaveLength(1);
  });
});

describe('a product that was turned down', () => {
  it('is the same product in every colour', () => {
    const refused = refusedProducts([
      aFind({
        state: 'hidden',
        shop: 'Arket',
        title: 'Wool overshirt navy',
        item: anItem({ colour: 'Navy' }),
      }),
    ]);

    expect(refused.has(productKey('Arket', 'Wool Overshirt - Olive', 'Olive'))).toBe(true);
    expect(refused.has(productKey('Arket', 'Cotton overshirt', 'Navy'))).toBe(false);
  });
});
