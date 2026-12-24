// Clothes, plans and trips for tests. Each builder gives something valid; name only what the test is about.
import type { Care, GarmentType, Item, Plan, Trip } from '../../shared/types.ts';

/** Tuesday 22 December 2026, 11:00. Tests that depend on the clock start here. */
export const NOW = new Date(2026, 11, 22, 11).getTime();

let count = 0;
const nextId = (prefix: string) => `${prefix}${++count}`;

export const anItem = (details: Partial<Item> & { type?: GarmentType } = {}): Item => ({
  id: nextId('item'),
  type: 'tee',
  name: 'Plain tee',
  brand: '',
  colour: 'Navy',
  hex: '#26304f',
  pattern: 'plain',
  texture: 'jersey',
  size: 'M',
  comp: [{ fibre: 'cotton', pct: 100 }],
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: {},
  src: {},
  created: 0,
  updated: 0,
  ...details,
});

/** Machine wash at 40°, no dryer, warm iron. */
export const aCareLabel = (details: Partial<Care> = {}): Care => ({
  wash: 'machine',
  temp: 40,
  tumble: false,
  iron: 1,
  bleach: false,
  ...details,
});

export const aPlan = (details: Partial<Plan> = {}): Plan => ({
  id: nextId('plan'),
  title: 'Dinner',
  occ: 'smartcasual',
  at: NOW + 8 * 36e5,
  source: 'you',
  ...details,
});

export const aTrip = (details: Partial<Trip> = {}): Trip => ({
  id: nextId('trip'),
  place: 'Lisbon',
  from: NOW + 3 * 864e5,
  days: 3,
  acts: ['casual'],
  packed: [],
  ...details,
});
