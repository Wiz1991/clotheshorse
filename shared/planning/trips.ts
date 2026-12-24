// The suitcase of a trip, after everything that comes before it.
import type { State, Trip } from '../types.ts';
import { knownPacking, type Packing, packFor, packOnce } from './packing.ts';
import { usedBy } from './timeline.ts';
import type { Fix } from './trip-mend.ts';

export const pack = (state: State, trip: Trip): Packing =>
  knownPacking(state, trip) ?? packOnce(state, trip, usedBy(state, trip.from, trip.id));

/** The outfits somebody chose for a trip (`swaps`), put right where they break a rule, with a list of what was changed. */
export function mend(
  state: State,
  trip: Trip,
): { k: Packing; fixes: Fix[]; swaps: Record<number, string[]> } {
  const fixes: Fix[] = [];
  const packing = packFor(state, trip, usedBy(state, trip.from, trip.id), fixes);
  return {
    k: packing,
    fixes,
    swaps: Object.fromEntries(
      packing.days.flatMap(({ d, outfit }) => (outfit ? [[d, outfit.ids]] : [])),
    ),
  };
}
