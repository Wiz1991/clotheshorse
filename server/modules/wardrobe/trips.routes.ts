// Trips: packing, leaving and coming back.

import { z } from 'zod';
import { dayOf } from '../../../shared/day/day.ts';
import { withoutEmpty } from '../../../shared/day/patch.ts';
import { changeTrip, deleteTrip } from '../../../shared/day/trips.ts';
import type { Dresser } from '../../core/context.ts';
import { id } from '../../core/store.ts';
import { type ById, itemIds, number, occasion, text } from './input.ts';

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
      () => changeTrip(store, day, request.params.id, patch),
      patch.state ? SAID[patch.state] : 'Changed',
    );
  });
  app.delete<ById>('/api/trips/:id', async request =>
    store.change(() => deleteTrip(store, day, request.params.id), 'Removed'),
  );
}
