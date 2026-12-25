// Prices somebody wants to follow.
import { z } from 'zod';
import type { Watch } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { tidyUrl } from '../imports/product/product-address.ts';
import { shopOf } from '../imports/product/shops.ts';
import { hushWatch } from './price-watch.ts';

const MOST_WATCHES = 100;
const size = z.string().trim().max(40);
const target = z.number().finite().positive().max(1e6);
const NewWatch = z.object({
  url: z.string().trim().max(2000),
  size: size.nullish(),
  target: target.nullish(),
});
const WatchChange = z
  .object({ size: size.nullable(), target: target.nullable(), state: z.enum(['on', 'off']) })
  .partial();

const startAgain = (watch: Watch, wanted?: number | null): Watch => ({
  ...watch,
  state: 'on',
  ...(wanted != null && { target: wanted }),
  fails: undefined,
  error: undefined,
});

function changed(watch: Watch, change: z.infer<typeof WatchChange>): Watch {
  return {
    ...watch,
    ...(change.size !== undefined && { size: change.size || undefined, inStock: undefined }),
    ...(change.target !== undefined && { target: change.target ?? undefined }),
    ...(change.state && { state: change.state, fails: undefined, error: undefined }),
  };
}

/** Follows the price behind this address from now on. One that is followed already goes on. */
export function followPrice(dresser: Dresser, body: z.infer<typeof NewWatch>) {
  const { store, jobs } = dresser;
  const url = tidyUrl(/^[a-z]+:/i.test(body.url) ? body.url : `https://${body.url}`);
  const all = store.all('watch');
  const existing = all.find(x => x.url === url && (x.size ?? '') === (body.size || ''));
  if (!existing && all.length >= MOST_WATCHES) {
    throw new Fail(409, 'full', 'That is a hundred prices already. Stop watching one first.');
  }
  const deal = store.all('deal').find(x => x.url === url);
  const watch: Watch = existing
    ? startAgain(existing, body.target)
    : {
        id: id('w'),
        url,
        title: deal?.title ?? `Something from ${shopOf(new URL(url).hostname).name}`,
        state: 'on',
        created: Date.now(),
        ...(body.size && { size: body.size }),
        ...(body.target != null && { target: body.target }),
      };
  const result = store.change(() => {
    store.put('watch', watch);
    if (deal) {
      const state = deal.state === 'new' ? 'saved' : deal.state;
      store.put('deal', { ...deal, watchId: watch.id, state });
    }
    return watch;
  }, 'Watching the price');
  jobs.add('watch.check', { id: watch.id });
  return result;
}

export function watchRoutes(dresser: Dresser) {
  const { app, store, jobs } = dresser;
  const checkNow = (watch: Watch) => jobs.add('watch.check', { id: watch.id });

  app.post('/api/watches', async request => followPrice(dresser, NewWatch.parse(request.body)));

  app.patch<{ Params: { id: string } }>('/api/watches/:id', async request => {
    const change = WatchChange.parse(request.body);
    const result = store.change(
      () => store.put('watch', changed(store.need('watch', request.params.id), change)),
      change.state === 'off' ? 'Stopped' : 'Changed',
    );
    const watch = result.data!;
    if (change.state === 'on' || (change.size !== undefined && watch.state === 'on')) {
      checkNow(watch);
    }
    return result;
  });

  app.delete<{ Params: { id: string } }>('/api/watches/:id', async request => {
    const { id: watchId } = request.params;
    const result = store.change(() => {
      store.need('watch', watchId);
      store.del('watch', watchId);
      store
        .all('deal')
        .filter(deal => deal.watchId === watchId)
        .forEach(deal => store.put('deal', { ...deal, watchId: undefined }));
    }, 'Stopped watching');
    hushWatch(dresser, watchId);
    return result;
  });
}
