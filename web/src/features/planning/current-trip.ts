import { DAY } from '../../../../shared/logic.ts';
import type { State, Trip } from '../../../../shared/types.ts';

/** The trip somebody is on right now. */
export const findCurrentTrip = (state: State): Trip | null =>
  state.trips.find(
    trip => trip.state === 'away' && state.now < trip.from + (trip.days + 1) * DAY,
  ) ?? null;
