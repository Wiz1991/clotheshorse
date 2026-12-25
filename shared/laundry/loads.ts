// Which load a piece belongs to.
import { isFine, isWool } from '../clothes/cloth.ts';
import { hsl } from '../clothes/colour.ts';
import type { Item } from '../types.ts';
import { care } from './care.ts';

export type LoadKey = 'dark' | 'light' | 'delicate' | 'wool' | 'hand' | 'clean' | 'wipe';
export const LOADS: Record<LoadKey, { name: string; how: string }> = {
  dark: { name: 'Darks', how: '30°, inside out' },
  light: { name: 'Lights', how: '40°' },
  delicate: { name: 'Delicates', how: 'Gentle cycle at 30°' },
  wool: { name: 'Wool', how: 'Wool cycle at 30°, dry flat' },
  hand: { name: 'Hand wash', how: 'Cool water, press dry' },
  clean: { name: 'Dry cleaner', how: 'Drop off, allow 4 days' },
  wipe: { name: 'Wipe clean', how: 'Damp cloth, no machine' },
};
export function loadOf(item: Item): LoadKey {
  switch (care(item).wash) {
    case 'dryclean':
      return 'clean';
    case 'wool':
      return 'wool';
    case 'wipe':
      return 'wipe';
    case 'hand':
      return 'hand';
  }
  if (isWool(item)) {
    return 'wool';
  }
  if (isFine(item)) {
    return 'delicate';
  }
  return hsl(item.hex).l > 0.72 ? 'light' : 'dark';
}
