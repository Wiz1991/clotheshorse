// Trips: packing, leaving and coming back.
import { z } from 'zod';
import { after } from '../../../shared/logic.ts';
import type { Item, Trip } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { id, type Store } from '../../core/store.ts';
import { type Day, dayOf } from './day.ts';
import { type ById, itemIds, number, occasion, text, withoutEmpty } from './input.ts';

const tripPatch = z
  .object({
    place: text(80).min(1),
    lat: number.nullable(),
    lon: number.nullable(),
    from: number,
    days: z.number().int().min(1).max(60),
    temp: number.min(-40).max(50).nullable(),
    rain: z.boolean().nullable(),
    acts: z.array(occasion).max(60),
    packed: itemIds(200),
    swaps: z.record(z.string(), itemIds(12)).nullable(),
    laundry: z.boolean(),
    state: z.enum(['planned', 'away', 'done']),
  })
  .partial();
const newTrip = tripPatch.required({ place: true, from: true, days: true });
const SAID = { planned: 'Changed', away: 'Have a good trip', done: 'Welcome back' };

export function addTripRoutes({ app, store }: Dresser) {
  const day = dayOf(store);

  app.post('/api/trips', async request => {
    const fields = newTrip.parse(request.body);
    return store.change(
      () =>
        store.put('trip', {
          id: id('t'),
          acts: [],
          packed: [],
          state: 'planned',
          ...withoutEmpty(fields),
        }),
      'Trip added',
    );
  });
  app.patch<ById>('/api/trips/:id', async request => {
    const patch = tripPatch.parse(request.body);
    return store.change(
      () => {
        const trip = store.need('trip', request.params.id);
        const next = withoutEmpty({ ...trip, ...patch }) as Trip;
        const isLeaving = patch.state === 'away' && trip.state !== 'away';
        const isBack = patch.state === 'done' && trip.state === 'away';
        if (isLeaving) {
          day.endHome();
          pack(store, day, next.packed);
        }
        if (isBack) {
          for (const item of stillPacked(store, next.packed)) {
            day.save(wornOnTrip(item));
          }
        }
        const saved = store.put('trip', next);
        if (isBack) {
          dressForHome(day);
        }
        return saved;
      },
      patch.state ? SAID[patch.state] : 'Changed',
    );
  });
  app.delete<ById>('/api/trips/:id', async request =>
    store.change(() => {
      const trip = store.need('trip', request.params.id);
      const isAway = trip.state === 'away';
      if (isAway) {
        for (const item of stillPacked(store, trip.packed)) {
          day.save({ ...item, status: 'ready' });
        }
      }
      store.del('trip', trip.id);
      if (isAway) {
        dressForHome(day);
      }
    }, 'Removed'),
  );
}

function pack(store: Store, day: Day, itemIds: string[]) {
  for (const itemId of itemIds) {
    const item = store.get('item', itemId);
    if (item) {
      day.save({ ...day.settle(item), status: 'packed' });
    }
  }
}

/** One at a time, because each is saved before the next is looked at. */
function* stillPacked(store: Store, itemIds: string[]) {
  for (const itemId of itemIds) {
    const item = store.get('item', itemId);
    if (item?.status === 'packed') {
      yield item;
    }
  }
}

/** Whatever was in the suitcase counts as worn once. */
function wornOnTrip(item: Item): Item {
  const goesTo = after(item);
  return {
    ...item,
    status: goesTo === 'laundry' ? 'basket' : 'ready',
    wears: goesTo === 'wardrobe' ? 0 : item.wears + 1,
    total: item.total + 1,
    last: Date.now(),
  };
}

function dressForHome(day: Day) {
  if (!day.current(day.today())) {
    day.home();
  }
}
