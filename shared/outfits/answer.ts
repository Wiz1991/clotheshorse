// What to wear now, and whether a wash would make it better.
import { slot } from '../clothes/kinds.ts';
import { type Avail, availability } from '../laundry/where.ts';
import type { Item, Slot } from '../types.ts';
import type { Opts } from './candidates.ts';
import { outfits } from './choose.ts';
import type { Ctx } from './context.ts';
import { pieces, type Scored } from './outfit.ts';
import { forOcc, isDressedFor } from './style-match.ts';

export interface WashNeed {
  need: Item[];
  by: number;
  outfit: Scored;
  gain: number;
}
export interface Answer {
  ready: Scored[];
  wash: WashNeed | null;
  soonest: number | null;
  missing: Slot[];
}
/** The value of a wash when nothing at all is ready. */
export const GAIN_FROM_NOTHING = 9;
const WORTH_A_WASH = 0.3;

/** The answer for one occasion: what to wear from what is ready, and whether a wash would make it clearly better or possible at all. */
export function answer(items: Item[], context: Ctx, options: Opts = {}): Answer {
  const { now } = context;
  const at = context.at ?? now;
  const dryer = { dryer: !!context.dryer, dries: context.dries };
  const known = new Map(
    items.map(item => [item.id, options.avail?.(item) ?? availability(item, at, now, dryer)]),
  );
  const availOf = (item: Item) => known.get(item.id)!;
  const bestOf = (usable: (item: Item) => boolean): Scored | undefined =>
    outfits(items, context, { ...options, n: 1, usable })[0];

  const ready = outfits(items, context, {
    ...options,
    usable: item => availOf(item).k === 'yes',
  });
  const canWash = items.some(item => availOf(item).k === 'wash');
  const withWash = canWash ? bestOf(item => availOf(item).k !== 'no') : ready[0];
  let soonest: number | null = null;
  if (!ready[0] && !withWash) {
    const later = bestOf(item => availOf(item).k !== 'no' || !!availOf(item).from);
    soonest = later ? Math.max(...pieces(later.o).map(item => availOf(item).from ?? now)) : null;
  }
  return {
    ready,
    wash: withWash ? washNeed(withWash, ready[0], availOf) : null,
    soonest,
    missing: missingSlots(items, context),
  };
}
function washNeed(
  outfit: Scored,
  ready: Scored | undefined,
  availOf: (item: Item) => Avail,
): WashNeed | null {
  const need = pieces(outfit.o).filter(item => availOf(item).k === 'wash');
  const gain = ready ? outfit.score - ready.score : GAIN_FROM_NOTHING;
  if (!need.length || gain <= WORTH_A_WASH) {
    return null;
  }
  return { need, by: Math.min(...need.map(item => availOf(item).by!)), outfit, gain };
}
/** Slots with nothing at all for this occasion, clean or not. */
function missingSlots(items: Item[], context: Ctx): Slot[] {
  const own = new Set(
    items
      .filter(
        item =>
          forOcc(item, context.occ) && slot(item) !== 'extra' && isDressedFor(item, context.occ, 2),
      )
      .map(slot),
  );
  return (['top', 'bottom', 'shoes'] as Slot[]).filter(
    place => !own.has(place) && !(own.has('full') && place !== 'shoes'),
  );
}
