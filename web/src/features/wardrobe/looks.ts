// Whole outfits: what one is called and whether it can be worn now.
import {
  kindOf,
  OCCASIONS,
  outfitOf,
  slot,
  stylesOf,
  upper,
  where,
} from '../../../../shared/logic.ts';
import type { Item, Occasion, SavedOutfit, Slot, State } from '../../../../shared/types.ts';
import { cap, n as count } from '../../lib/words.ts';

export interface Look {
  items: Item[];
  occ: Occasion;
  saved?: SavedOutfit;
}
type Clock = Pick<State, 'now' | 'settings'>;

const COAT_DOWN: Slot[] = ['outer', 'mid', 'top', 'full', 'bottom', 'shoes', 'extra', 'base'];
const LAUNDRY = ['basket', 'washing', 'drying'];

const placeOf = (item: Item, state: Clock) => where(item, state.now, state.settings).k;
export const isInLaundry = (item: Item, state: Clock) => LAUNDRY.includes(placeOf(item, state));

/** Pieces that cannot be put on now, because they are in the laundry or away. */
export const findNotReady = (items: Item[], state: Clock) =>
  items.filter(item => placeOf(item, state) !== 'ready');

/** "All clean", "Slim jeans in laundry", "2 in laundry". */
export function describeLook(items: Item[], state: Clock): string {
  const missing = findNotReady(items, state);
  if (!missing.length) {
    return 'All clean';
  }
  const place = missing.every(item => isInLaundry(item, state)) ? 'in laundry' : 'not here';
  return missing.length === 1 ? `${missing[0].name} ${place}` : `${missing.length} ${place}`;
}

/** The style most of its pieces belong to. */
export function findStyle(items: Item[]): Occasion {
  const countVotes = (style: Occasion) =>
    items.filter(item => stylesOf(item).includes(style)).length;
  return [...OCCASIONS].sort((one, other) => countVotes(other) - countVotes(one))[0];
}

export const isSameLook = (one: string[], other: string[]) =>
  one.length === other.length && one.every(id => other.includes(id));

/** "Worn 52 times, 2 since washing". */
export function describeWear(item: Item): string {
  if (!item.total) {
    return 'Never worn';
  }
  const isWashed = item.status === 'washing';
  const sinceWash = item.wears && !isWashed ? `, ${item.wears} since washing` : '';
  return `Worn ${count(item.total, 'time')}${sinceWash}`;
}

/** What to call an outfit before somebody gives it a name. */
export const suggestName = (items: Item[]) => cap(kindOf(upper(outfitOf(items)) ?? items[0]));

/** From the coat down to the shoes. */
export const sortCoatDown = (items: Item[]) =>
  [...items].sort((one, other) => COAT_DOWN.indexOf(slot(one)) - COAT_DOWN.indexOf(slot(other)));
