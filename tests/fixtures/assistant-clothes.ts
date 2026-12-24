// The two wardrobes that the tests of a conversation talk about.
import type { GarmentType, Item } from '../../shared/types.ts';
import { anItem } from './wardrobe.ts';

const aGarment = (id: string, type: GarmentType, details: Partial<Item> = {}) =>
  anItem({ id, type, name: id, total: 3, created: 1, updated: 1, ...details });

const aNamedGarment = (
  id: string,
  type: GarmentType,
  colour: string,
  hex: string,
  details: Partial<Item>,
) => aGarment(id, type, { colour, hex, comp: [], ...details });

/** Clothes to be described in words: two white T-shirts and two green tops are easily mixed up. */
export const DESCRIBED_CLOTHES: Item[] = [
  aNamedGarment('sweats', 'sweats', 'Grey', '#9b9da1', { name: 'Sweatpants', brand: 'Uniqlo' }),
  aNamedGarment('rock', 'tee', 'Dark grey', '#4a4a4d', {
    name: 'Tour tee',
    look: 'Dark, washed-out grey T-shirt with the name of a rock band on it',
  }),
  aNamedGarment('white1', 'tee', 'White', '#ffffff', { name: 'Supima tee', brand: 'Uniqlo' }),
  aNamedGarment('white2', 'tee', 'White', '#fdfdfd', { name: 'Boxy tee', brand: 'Arket' }),
  aNamedGarment('greenshirt', 'shirt', 'Green', '#3f6b46', { name: 'Linen shirt' }),
  aNamedGarment('greenpolo', 'polo', 'Green', '#2f5d3a', { name: 'Pique polo' }),
  aNamedGarment('chinos', 'chinos', 'Beige', '#cdbf9f', { name: 'Chinos' }),
  aNamedGarment('jeans', 'jeans', 'Black', '#16171a', { name: 'Slim jeans' }),
  aNamedGarment('boots', 'boot', 'Brown', '#5a3a22', { name: 'Chelsea boots' }),
  aNamedGarment('trainers', 'sneaker', 'White', '#fafafa', { name: 'Court trainers' }),
  aNamedGarment('hoodie', 'hoodie', 'Navy', '#1e2a44', { name: 'Zip hoodie' }),
];

/** A grey cotton garment that is called what its id is. */
export const aPlainGarment = (id: string, type: GarmentType, details: Partial<Item> = {}) =>
  aGarment(id, type, {
    colour: 'grey',
    hex: '#666666',
    size: '',
    comp: [{ fibre: 'Cotton', pct: 100 }],
    ...details,
  });

/** Enough to pack for a trip with hiking and a dinner. */
export const TRAVEL_CLOTHES: Item[] = [
  ...[1, 2, 3, 4, 5, 6].map(number => aPlainGarment(`tee${number}`, 'tee')),
  aPlainGarment('merino', 'tee', { comp: [{ fibre: 'Merino wool', pct: 100 }], sport: true }),
  aPlainGarment('jeans', 'jeans'),
  aPlainGarment('chinos', 'chinos'),
  aPlainGarment('hikers', 'sweats', { sport: true }),
  aPlainGarment('knit', 'knit'),
  aPlainGarment('coat', 'coat'),
  aPlainGarment('shell', 'shell', { rain: true, sport: true }),
  aPlainGarment('trainers', 'sneaker'),
  aPlainGarment('boots', 'boot'),
  aPlainGarment('shirt', 'shirt'),
  aPlainGarment('loafers', 'loafer'),
];
