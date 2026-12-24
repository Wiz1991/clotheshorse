// What can be worn on one day of a trip, after what the days before it wore.
import { slot } from '../clothes/kinds.ts';
import type { Avail } from '../laundry/where.ts';
import type { Lock } from '../outfits/candidates.ts';
import { outfits } from '../outfits/choose.ts';
import type { Ctx } from '../outfits/context.ts';
import type { Scored } from '../outfits/outfit.ts';
import { forOcc } from '../outfits/style-match.ts';
import { DAY } from '../time.ts';
import type { Item, Slot } from '../types.ts';
import type { Suitcase } from './packing.ts';
import { isOnSkin, lasts, skyOn, sweatOn, takes } from './trip-rules.ts';
import { ctxOf } from './weather.ts';

/** How many ordinary days are left in a piece. */
export const wearsLeft = ({ usedUp }: Suitcase, item: Item) =>
  lasts(item) - (usedUp.get(item.id) ?? 0);
export const isWet = ({ dryFrom }: Suitcase, item: Item, day: number) =>
  (dryFrom.get(item.id) ?? 0) > day;
export const isFresh = (suitcase: Suitcase, item: Item, day: number) =>
  !isWet(suitcase, item, day) &&
  wearsLeft(suitcase, item) >= (isOnSkin(item) ? takes(item, sweatOn(suitcase.trip, day)) : 1);

export function contextOn({ state, trip, days, packed }: Suitcase, day: number): Ctx {
  // rain or not, and how warm, on that day where the forecast knows
  const weather = skyOn(trip, day) ?? { temp: trip.temp ?? 15, rain: !!trip.rain };
  return {
    ...ctxOf(state, trip.acts[day] ?? 'casual', trip.from + day * DAY, weather),
    // the same clothes twice only when there is a reason
    log: days.flatMap(({ at, outfit, occ }) =>
      outfit ? [{ id: '', at, ids: outfit.ids, occ }] : [],
    ),
    packed: packed.size ? packed : null,
    light: trip.how?.bag === 'hand',
  };
}

type Test = (item: Item, avail: Avail) => boolean;
/** The best outfit there is: clean things first, then what is washed before the trip, and only when a kind has run out something that was worn already. */
export function bestFor(suitcase: Suitcase, day: number, context: Ctx, lock?: Lock): Scored | null {
  const { items, avail, usedBefore } = suitcase;
  const bestOf = (test: Test): Scored | null =>
    outfits(items, context, {
      n: 1,
      lock,
      usable: item => test(item, avail.get(item.id)!),
    })[0] ?? null;

  const isThere: Test = (_, { k }) => k !== 'no';
  const isFreshThen = (item: Item) => isFresh(suitcase, item, day);
  const tests: Test[] = [
    (item, at) => isThere(item, at) && !usedBefore.has(item.id) && isFreshThen(item),
  ];
  if (usedBefore.size) {
    tests.push(
      (item, at) => isThere(item, at) && isFreshThen(item),
      (item, at) =>
        (isThere(item, at) || (usedBefore.has(item.id) && !!at.from)) && isFreshThen(item),
    );
  }
  tests.push(leastWorn(suitcase, day, context), isThere); // better unwashed than without trousers
  for (const test of tests) {
    const best = bestOf(test);
    if (best) {
      return best;
    }
  }
  return null;
}
/** Fresh pieces, and of the kinds that have none left the ones worn on the fewest days. */
function leastWorn(suitcase: Suitcase, day: number, context: Ctx): Test {
  const { items, avail, worn } = suitcase;
  const isThere = (item: Item) => avail.get(item.id)!.k !== 'no' && !isWet(suitcase, item, day);
  const wearsOf = (item: Item) => worn[item.id] ?? 0;
  const possible = items.filter(item => isThere(item) && forOcc(item, context.occ));
  const hasFresh = new Set(possible.filter(item => isFresh(suitcase, item, day)).map(slot));
  const fewest = new Map<Slot, number>();
  for (const item of possible) {
    fewest.set(slot(item), Math.min(fewest.get(slot(item)) ?? Infinity, wearsOf(item)));
  }
  return item =>
    isThere(item) &&
    (isFresh(suitcase, item, day) ||
      (!hasFresh.has(slot(item)) && wearsOf(item) <= fewest.get(slot(item))!));
}
