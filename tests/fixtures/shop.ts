// Finds from shops for tests. Name only what the test is about.
import type { Deal } from '../../shared/types.ts';
import { anItem, NOW } from './wardrobe.ts';

let count = 0;

/** A find with a price and a size that the shop's page confirmed. */
export const aFind = (details: Partial<Deal> = {}): Deal => {
  const id = `find${++count}`;
  return {
    id,
    title: 'Wool overshirt',
    shop: 'Arket',
    url: `https://shop.example/products/${id}`,
    price: 60,
    currency: 'GBP',
    size: 'M',
    inStock: true,
    verified: true,
    priceConfirmed: true,
    checked: NOW,
    found: NOW,
    why: 'Goes with your navy chinos.',
    state: 'new',
    item: anItem({ type: 'overshirt', name: 'Wool overshirt' }),
    ...details,
  };
};
