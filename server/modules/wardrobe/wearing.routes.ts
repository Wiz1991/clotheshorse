// Today: one or more outfits, and what happens to each piece afterwards. How a day works is in day.ts.
import { z } from 'zod';
import { after } from '../../../shared/logic.ts';
import type { Did, Outing, Settings } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, type Store } from '../../core/store.ts';
import { type Day, DID, dayOf } from './day.ts';
import { ALSO_TABLETS, itemIds, occasion } from './input.ts';

const MINUTE = 60_000;
/** How far one evening moves what counts as warm enough, and how far it can get. */
const WARMTH_STEP = 0.08;
const MOST_WARMTH = 0.6;
const MOST_LIKES = 4;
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
  /** other pieces in the outfit that is on now, instead of a new one */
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
type ComingHome = z.infer<typeof comingHome>;
/** `ids`: what is worn at home from now on. `set`: what belongs to it, with what is in the laundry. `add`: one piece on top of the rest. */
const homeOutfit = z.object({
  on: z.boolean().default(true),
  ids: itemIds(12).optional(),
  set: itemIds(12).optional(),
  add: z.string().optional(),
});

export function addWearingRoutes({ app, store, jobs }: Dresser) {
  const day = dayOf(store);

  app.post('/api/wear', ALSO_TABLETS, async request => {
    const { ids, occ, planId, change } = outfitWorn.parse(request.body);
    return store.change(
      () => {
        const isChanged = change && day.change(ids);
        if (!isChanged) {
          day.wear(ids, occ, planId);
        }
      },
      change ? 'Changed' : 'Wearing it',
    );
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
    const { on, ids, set, add } = homeOutfit.parse(request.body);
    return store.change(
      () => {
        if (add) {
          day.addHome(add);
        } else if (on) {
          day.home(ids, set?.filter(itemId => store.get('item', itemId)) ?? ids);
        } else {
          day.endHome();
        }
      },
      on ? 'At home' : 'Put away',
    );
  });
  jobs.every(5 * MINUTE, () => day.turn(), 3000);
  app.post('/api/feedback', ALSO_TABLETS, async request => {
    const { ids, like } = z.object({ ids: itemIds(12), like: thumb }).parse(request.body);
    return store.change(() => {
      store.setSettings({ likes: withLikes(store.settings().likes, ids, like) });
    }, 'Noted');
  });
}

/** An outfit comes off: every piece goes where the person says, or where it usually goes, and the app learns from the answers. */
function comeHome(store: Store, day: Day, { outing: outingId, to, feel, like }: ComingHome) {
  const today = day.today();
  const outing = outingId ? today.find(({ id }) => id === outingId) : day.current(today);
  if (!outing) {
    throw new Fail(409, 'not_out', 'Nothing is being worn right now.');
  }
  for (const itemId of outing.ids) {
    if (!outing.did[itemId]) {
      putAwayAsTold(store, day, outing, itemId, to[itemId]);
    }
  }
  day.finish(outing, { ...(feel && { feel }), ...(like && { like }) });
  day.saveToday(today);
  learnFrom(store, outing.ids, { feel, like });
  if (!day.current(today)) {
    day.home();
  }
}

function putAwayAsTold(
  store: Store,
  day: Day,
  outing: Outing,
  itemId: string,
  told?: Did | 'wash',
) {
  if (!told) {
    day.putAwayAsUsual(outing, itemId);
    return;
  }
  if (told === 'wash') {
    day.putAway(outing, itemId, 'basket', true);
    return;
  }
  // a coat or a bag goes back into the wardrobe anyway, so "again" says nothing about it
  const item = store.get('item', itemId);
  const isAlwaysAgain = told === 'again' && item && after(item) === 'wardrobe';
  day.putAway(outing, itemId, isAlwaysAgain ? 'worn' : told, true);
}

function learnFrom(store: Store, ids: string[], { feel, like }: Pick<ComingHome, 'feel' | 'like'>) {
  const { warm, likes } = store.settings();
  const learned: Partial<Settings> = {};
  if (feel && feel !== 'right') {
    const step = feel === 'cold' ? WARMTH_STEP : -WARMTH_STEP;
    learned.warm = within(MOST_WARMTH, warm + step);
  }
  if (like) {
    learned.likes = withLikes(likes, ids, like);
  }
  if (Object.keys(learned).length) {
    store.setSettings(learned);
  }
}

function withLikes(likes: Settings['likes'], ids: string[], like: 1 | -1) {
  const next = { ...likes };
  for (const itemId of ids) {
    next[itemId] = within(MOST_LIKES, (next[itemId] ?? 0) + like);
  }
  return next;
}

const within = (most: number, value: number) => Math.max(-most, Math.min(most, value));
