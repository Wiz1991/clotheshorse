// Today: one or more outfits, and what happens to each piece afterwards. How a day works is in shared/day/.
import { z } from 'zod';
import { comeHome, withLikes } from '../../../shared/day/come-home.ts';
import { DID, dayOf } from '../../../shared/day/day.ts';
import { wearAtHome, wearOutfit } from '../../../shared/day/wearing.ts';
import type { Did } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { ALSO_TABLETS, itemIds, occasion } from './input.ts';

const MINUTE = 60_000;
const SAID: Record<Did, string> = {
  again: 'Wear again',
  worn: 'Worn',
  basket: 'In laundry',
  washing: 'Washing',
};

const thumb = z.union([z.literal(1), z.literal(-1)]);
const outfitWorn = z.object({
  ids: itemIds(12).min(1),
  occ: occasion.default('casual'),
  planId: z.string().optional(),
  change: z.boolean().optional(),
});
const pieceMoved = z.object({
  id: z.string(),
  to: z.enum(DID),
  outing: z.string().optional(),
});
const comingHome = z.object({
  outing: z.string().optional(),
  to: z.record(z.string(), z.enum([...DID, 'wash'])).default({}),
  feel: z.enum(['cold', 'right', 'warm']).optional(),
  like: thumb.optional(),
});
const homeOutfit = z.object({
  on: z.boolean().default(true),
  ids: itemIds(12).optional(),
  set: itemIds(12).optional(),
  add: z.string().optional(),
});

export function addWearingRoutes({ app, store, jobs }: Dresser) {
  const day = dayOf(store);

  app.post('/api/wear', ALSO_TABLETS, async request => {
    const outfit = outfitWorn.parse(request.body);
    return store.change(() => wearOutfit(day, outfit), outfit.change ? 'Changed' : 'Wearing it');
  });
  app.post('/api/wear/cancel', ALSO_TABLETS, async () =>
    store.change(() => day.cancel(), 'Cancelled'),
  );
  /** One tap on one piece. It works for today's outfits, and for anything else that hangs around worn. */
  app.post('/api/piece', ALSO_TABLETS, async request => {
    const { id, to, outing } = pieceMoved.parse(request.body);
    return store.change(() => day.piece(id, to, outing), SAID[to]);
  });
  app.post('/api/return', ALSO_TABLETS, async request => {
    const answers = comingHome.parse(request.body ?? {});
    return store.change(() => comeHome(store, day, answers), 'Put away');
  });
  app.post('/api/home', ALSO_TABLETS, async request => {
    const outfit = homeOutfit.parse(request.body);
    return store.change(() => wearAtHome(store, day, outfit), outfit.on ? 'At home' : 'Put away');
  });
  jobs.every(5 * MINUTE, () => day.turn(), 3000);
  app.post('/api/feedback', ALSO_TABLETS, async request => {
    const { ids, like } = z.object({ ids: itemIds(12), like: thumb }).parse(request.body);
    return store.change(() => {
      store.setSettings({ likes: withLikes(store.settings().likes, ids, like) });
    }, 'Noted');
  });
}
