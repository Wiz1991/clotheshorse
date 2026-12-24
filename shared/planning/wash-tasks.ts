// What has to be washed for plans and trips, and by when.
import { DAY } from '../time.ts';
import type { Item, State } from '../types.ts';
import { availFor, upcoming, usedBy } from './timeline.ts';
import { pack } from './trips.ts';

export interface WashTask {
  items: Item[];
  by: number;
  title: string;
  at: number;
  link: string;
  must: boolean;
}
type Reason = Omit<WashTask, 'items' | 'by'>;

/** What is still to be worn before that joins once it has been worn. */
function taskFor(state: State, id: string, need: Item[], reason: Reason): WashTask | null {
  const used = usedBy(state, reason.at, id);
  const availOf = availFor(state, reason.at, id);
  const items = need.filter(item => (used.get(item.id)?.end ?? 0) <= state.now);
  const by = Math.min(...items.map(item => availOf(item).by ?? Infinity));
  return by < Infinity ? { ...reason, items, by } : null;
}

/** Everything that has to be washed for something coming up, earliest deadline first. */
export function washTasks(state: State, days = 10, planned = upcoming(state, days)): WashTask[] {
  const forPlans = planned.map(({ plan, answer }) =>
    answer.wash
      ? taskFor(state, plan.id, answer.wash.need, {
          title: plan.title,
          at: plan.at,
          link: '#plan',
          must: !answer.ready.length || !!plan.ids?.length,
        })
      : null,
  );
  const until = state.now + (days + 4) * DAY;
  const forTrips = state.trips
    .filter(
      trip => (trip.state ?? 'planned') === 'planned' && trip.from > state.now && trip.from < until,
    )
    .map(trip => {
      const { wash, by } = pack(state, trip);
      return by
        ? taskFor(
            state,
            trip.id,
            wash.map(({ i }) => i),
            { title: trip.place, at: trip.from, link: `#trip-${trip.id}`, must: true },
          )
        : null;
    });
  return [...forPlans, ...forTrips]
    .filter(task => task !== null)
    .sort((one, other) => one.by - other.by);
}
