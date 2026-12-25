// Putting something on, outside and at home.
import type { Occasion } from '../types.ts';
import type { Day } from './day.ts';
import type { DayStore } from './day-store.ts';

export interface OutfitWorn {
  ids: string[];
  occ: Occasion;
  planId?: string;
  /** Other pieces in the outfit that is on now, instead of a new one. */
  change?: boolean;
}

export function wearOutfit(day: Day, { ids, occ, planId, change }: OutfitWorn) {
  const isChanged = change && day.change(ids);
  if (!isChanged) {
    day.wear(ids, occ, planId);
  }
}

export interface HomeOutfit {
  /** False: the clothes for at home come off. */
  on?: boolean;
  /** What is worn at home from now on. */
  ids?: string[];
  /** What belongs to it, with what is in the laundry. */
  set?: string[];
  /** One piece on top of the rest. */
  add?: string;
}

export function wearAtHome(
  store: DayStore,
  day: Day,
  { on = true, ids, set, add }: HomeOutfit = {},
) {
  if (add) {
    day.addHome(add);
  } else if (on) {
    day.home(ids, set?.filter(itemId => store.get('item', itemId)) ?? ids);
  } else {
    day.endHome();
  }
}
