// Whole outfits: what one is called and whether it can be worn now.
import { kindOf, OCCASIONS, outfitOf, stylesOf, upper, where } from '../../../shared/logic.ts';
import type { Item, Occasion, SavedOutfit, State } from '../../../shared/types.ts';
import { cap, n } from './words.ts';

export interface Look {
  items: Item[];
  occ: Occasion;
  saved?: SavedOutfit;
}
/** Pieces that cannot be put on now, because they are in the laundry or away. */
export const notReady = (items: Item[], s: Pick<State, 'now' | 'settings'>) =>
  items.filter(item => where(item, s.now, s.settings).k !== 'ready');
const isWet = (item: Item, s: Pick<State, 'now' | 'settings'>) =>
  ['basket', 'washing', 'drying'].includes(where(item, s.now, s.settings).k);
/** "All clean", "Slim jeans in laundry", "2 in laundry". */
export function lookState(items: Item[], s: Pick<State, 'now' | 'settings'>): string {
  const missing = notReady(items, s);
  if (!missing.length) return 'All clean';
  const place = missing.every(item => isWet(item, s)) ? 'in laundry' : 'not here';
  return missing.length === 1 ? `${missing[0].name} ${place}` : `${missing.length} ${place}`;
}
/** The style most of its pieces belong to. */
export function styleOf(items: Item[]): Occasion {
  const votes = (occ: Occasion) => items.filter(item => stylesOf(item).includes(occ)).length;
  return [...OCCASIONS].sort((a, b) => votes(b) - votes(a))[0];
}
export const sameLook = (a: string[], b: string[]) => a.length === b.length && a.every(id => b.includes(id));

/** "Worn 52 times, 2 since washing". */
export const wornText = (item: Item) =>
  !item.total ? 'Never worn' : `Worn ${n(item.total, 'time')}${item.wears ? `, ${item.wears} since washing` : ''}`;
/** What to call an outfit before somebody gives it a name. */
export const lookName = (items: Item[]) => { const main = upper(outfitOf(items)) ?? items[0]; return cap(kindOf(main)); };
