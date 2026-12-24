// What to iron, sorted by heat.
import type { GarmentType, Item } from '../types.ts';
import { care } from './care.ts';
import { isDenim } from './cloths.ts';

/** What is usually ironed. */
const PRESSED: GarmentType[] = [
  'shirt',
  'chinos',
  'trousers',
  'skirt',
  'dress',
  'jumpsuit',
  'overshirt',
];
/** By the heat its label allows: one dot is 110°, two are 150°. 0: the label forbids it. */
export function ironing(items: Item[]): { heat: 0 | 1 | 2; items: Item[] }[] {
  const pressed = items.filter(item => PRESSED.includes(item.type) && !isDenim(item));
  return ([2, 1, 0] as const)
    .map(heat => ({ heat, items: pressed.filter(item => care(item).iron === heat) }))
    .filter(group => group.items.length);
}
export const IRON = { 0: 'Do not iron', 1: 'Cool · 110°', 2: 'Medium · 150°' } as const;
