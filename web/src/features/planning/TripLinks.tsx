import { DAY } from '../../../../shared/logic.ts';
import type { State, Trip } from '../../../../shared/types.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { date } from '../../lib/words.ts';
import { describeWashBy, formatDateSpan, isDueSoon } from './plan-words.ts';
import { fillSuitcase } from './suitcase.ts';

/** How far it is with packing, or what has to be washed for it now. */
function describeProgress(trip: Trip, state: State) {
  if (trip.state === 'done') {
    return '';
  }
  if (trip.state === 'away') {
    return `Until ${date(trip.from + (trip.days - 1) * DAY)}`;
  }
  const { tickedCount, totalCount, loads } = fillSuitcase(state, trip);
  const [next] = loads;
  if (next && isDueSoon(next.by, state.now)) {
    return describeWashBy(next.wash.items[0], next.by);
  }
  return `${tickedCount} of ${totalCount} packed`;
}

/** The trips under the week, each with a link to its page. */
export function TripLinks({ trips, state }: { trips: Trip[]; state: State }) {
  return (
    <MovingList aria-label="Trips" className="divide-y border-t">
      {trips.map(trip => (
        <li key={trip.id}>
          <a
            href={'#trip-' + encodeURIComponent(trip.id)}
            className="flex min-h-14 press-row items-center gap-3 text-sm no-underline"
          >
            <span className="font-medium">{trip.place}</span>
            <span className="mr-auto truncate text-muted-foreground">
              {formatDateSpan(trip.from, trip.days)}
            </span>
            <span className="shrink-0 text-muted-foreground">{describeProgress(trip, state)}</span>
            <Icon name="next" size={18} />
          </a>
        </li>
      ))}
    </MovingList>
  );
}
