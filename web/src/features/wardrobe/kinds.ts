// The kinds of clothes as the wardrobe and the pickers name them, in the order they stand in.
import type { Slot } from '../../../../shared/types.ts';

export const KIND_NAMES: Record<Slot, string> = {
  top: 'Tops',
  mid: 'Knitwear',
  outer: 'Coats',
  full: 'Dresses',
  bottom: 'Trousers',
  shoes: 'Shoes',
  extra: 'Accessories',
  base: 'Sleep and swim',
};
export const KIND_ORDER = Object.keys(KIND_NAMES) as Slot[];
