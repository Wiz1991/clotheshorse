// The wash basket, and loads in the machine. The machines themselves are in modules/laundry.
import { z } from 'zod';
import { type LoadKey, loadOf, where } from '../../../shared/logic.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { dayOf } from './day.ts';
import { ALSO_TABLETS, itemIds, number } from './input.ts';

const MINUTE = 60_000;
/** How many emptied loads are remembered. */
const MOST_EMPTIED = 20;
const NOT_IN_A_WASH = { washAt: undefined, load: undefined };

const basketChange = z.object({ ids: itemIds(200).min(1), on: z.boolean() });
const washStart = z.object({
  load: z.enum(['dark', 'light', 'delicate', 'wool', 'hand', 'clean', 'wipe']).optional(),
  ids: itemIds(200).optional(),
  minutesAgo: number.min(0).max(1440).default(0),
  /** how long the programme runs */
  minutes: number.min(5).max(600).optional(),
});
const emptyLoad = () => new Fail(409, 'empty', 'There is nothing in that load.');

export function addLaundryRoutes({ app, store }: Dresser) {
  const day = dayOf(store);

  app.post('/api/laundry/basket', ALSO_TABLETS, async request => {
    const { ids, on } = basketChange.parse(request.body);
    return store.change(
      () => {
        const home = day.today().findLast(outing => outing.home && !outing.end);
        for (const itemId of ids) {
          if (on && home?.ids.includes(itemId) && !home.did[itemId]) {
            // it is worn at home, so a clean one goes on
            day.piece(itemId, 'basket', home.id);
            continue;
          }
          const item = day.settle(store.need('item', itemId));
          day.save({ ...item, status: on ? 'basket' : 'ready', ...NOT_IN_A_WASH });
        }
      },
      on ? 'In the wash basket' : 'Out of the basket',
    );
  });
  app.post('/api/laundry/start', ALSO_TABLETS, async request => {
    const { ids, load, minutes, minutesAgo } = washStart.parse(request.body);
    const runId = id('l');
    return store.change(() => {
      const washed = store
        .all('item')
        .filter(item =>
          ids
            ? ids.includes(item.id)
            : item.status === 'basket' && loadOf(item) === (load as LoadKey),
        );
      if (!washed.length) {
        throw emptyLoad();
      }
      for (const item of washed) {
        const washAt = Date.now() - minutesAgo * MINUTE;
        day.save({ ...item, status: 'washing', washAt, washMin: minutes, load: runId });
      }
      return { n: washed.length };
    }, 'Wash started');
  });
  /** Taken out of the machine. The clock says when a wash is over, but not whether somebody was there. Taken out early, it dries from now on. `load` is the id of the run. */
  app.post('/api/laundry/empty', ALSO_TABLETS, async request => {
    const { load } = z.object({ load: z.string().max(40) }).parse(request.body);
    return store.change(() => {
      const taken = store
        .all('item')
        .filter(item => item.status === 'washing' && (item.load ?? String(item.washAt)) === load);
      if (!taken.length) {
        throw emptyLoad();
      }
      const now = Date.now();
      for (const item of taken) {
        if (where(item, now, store.settings()).k === 'washing') {
          day.save({ ...item, washMin: Math.floor((now - item.washAt!) / MINUTE) });
        }
      }
      const emptiedBefore = (store.kv<string[]>('emptied') ?? []).filter(run => run !== load);
      store.setKv('emptied', [...emptiedBefore, load].slice(-MOST_EMPTIED));
    }, 'Emptied');
  });
  app.post('/api/laundry/dry', ALSO_TABLETS, async request => {
    const { ids } = z.object({ ids: itemIds(200).min(1) }).parse(request.body);
    return store.change(() => {
      for (const itemId of ids) {
        const item = store.need('item', itemId);
        day.save({ ...item, status: 'ready', wears: 0, ...NOT_IN_A_WASH });
      }
    }, 'Clean and put away');
  });
}
