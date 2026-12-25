import type { Item } from '../types.ts';

/** A whole garment out of what is known about one, so that it can be drawn and judged. */
export const itemFrom = (known: Partial<Item>, now = 0): Item => ({
  id: '',
  type: 'tee',
  name: '',
  brand: '',
  colour: '',
  hex: '#8a8d94',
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
  created: now,
  updated: now,
  ...known,
});
