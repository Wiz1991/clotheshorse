// The wash basket, and loads in the machine. The machines themselves are in modules/laundry.

import { z } from 'zod';
import { dayOf } from '../../../shared/day/day.ts';
import {
  emptyMachine,
  markClean,
  setBasket,
  setStain,
  startWash,
} from '../../../shared/day/laundry.ts';
import { STAIN_NAMES } from '../../../shared/washing.ts';
import type { Dresser } from '../../core/context.ts';
import { ALSO_TABLETS } from '../../core/route-options.ts';
import { itemIds, number } from './input.ts';

const basketChange = z.object({ ids: itemIds(200).min(1), on: z.boolean() });
const stainChange = z.object({
  id: z.string(),
  stain: z.enum(STAIN_NAMES).nullable(),
  basket: z.boolean().optional(),
});
const washStart = z.object({
  load: z.enum(['dark', 'light', 'delicate', 'wool', 'hand', 'clean', 'wipe']).optional(),
  ids: itemIds(200).optional(),
  minutesAgo: number.min(0).max(1440).default(0),
  /** how long the programme runs */
  minutes: number.min(5).max(600).optional(),
});

export function addLaundryRoutes({ app, store }: Dresser) {
  const day = dayOf(store);

  app.post('/api/laundry/basket', ALSO_TABLETS, async request => {
    const change = basketChange.parse(request.body);
    return store.change(
      () => setBasket(store, day, change),
      change.on ? 'In the wash basket' : 'Out of the basket',
    );
  });
  app.post('/api/laundry/stain', ALSO_TABLETS, async request => {
    const change = stainChange.parse(request.body);
    return store.change(() => setStain(store, day, change), change.stain ? 'Stain' : 'Stain gone');
  });
  app.post('/api/laundry/start', ALSO_TABLETS, async request => {
    const wash = washStart.parse(request.body);
    return store.change(() => startWash(store, day, wash), 'Wash started');
  });
  app.post('/api/laundry/empty', ALSO_TABLETS, async request => {
    const run = z.object({ load: z.string().max(60) }).parse(request.body);
    return store.change(() => emptyMachine(store, day, run), 'Emptied');
  });
  app.post('/api/laundry/dry', ALSO_TABLETS, async request => {
    const pieces = z.object({ ids: itemIds(200).min(1) }).parse(request.body);
    return store.change(() => markClean(store, day, pieces), 'Clean and put away');
  });
}
