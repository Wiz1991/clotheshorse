import type { Dresser } from '../../../core/context.ts';
import type { Turn } from '../turn.ts';

/** Takes a trip or an event away, with a way back. An event out of a calendar is only hidden. */
export function deleteTripOrEvent(turn: Turn, wantedId: string): { title: string } {
  const { store } = turn.r;
  const trip = store.get('trip', wantedId);
  const plan = trip ? undefined : store.need('plan', wantedId);
  const { undo } = store.change(() => {
    if (trip) {
      if (trip.state === 'away') {
        unpack(turn.r, trip.packed);
      }
      store.del('trip', trip.id);
    } else if (plan!.source === 'calendar') {
      store.put('plan', { ...plan!, hidden: true });
    } else {
      store.del('plan', plan!.id);
    }
  }, 'Deleted');
  const title = trip?.place ?? plan!.title;
  turn.done({ id: wantedId, title, text: 'Deleted', undo });
  return { title };
}

function unpack({ store }: Dresser, packed: string[]) {
  for (const itemId of packed) {
    const item = store.get('item', itemId);
    if (item?.status === 'packed') {
      store.put('item', { ...item, status: 'ready', updated: Date.now() });
    }
  }
}
