// Offers and price watches. Both live on the Shop screen and work in the background.
import { z } from 'zod';
import { HOUR } from '../../../shared/logic.ts';
import type { Watch } from '../../../shared/types.ts';
import { plainTry } from '../../ai/abilities.ts';
import { hasSearch, NOT_HERE, needBudget } from '../../ai/language.ts';
import type { Module } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { shopOf, tidyUrl } from '../imports/product.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import { tryFind } from '../pictures/try-on.ts';
import { checkWatch, nextRun, recheckDeals, runDeals } from './deals.ts';

export const deals: Module = r => {
  const { app, store, jobs } = r;
  const ok = () => ({ ok: true as const, rev: store.rev() });
  const final = (e: unknown) =>
    e instanceof Fail && e.code !== 'ai_down' ? Object.assign(e, { final: true }) : e;
  // Its own lane: a search takes minutes, and a photo that someone is waiting for must not stand behind it.
  jobs.on(
    'deals.run',
    async (p: { manual?: boolean; only?: string }) => {
      try {
        await runDeals(r, p);
      } catch (e) {
        throw final(e);
      }
    },
    {
      tries: 2,
      lane: 'deals',
      dead: (p: { manual?: boolean }, why) => {
        unnotify(r, 'deals:running');
        if (p.manual) {
          notify(r, {
            key: 'deals',
            kind: 'deal',
            title: 'The search did not finish',
            body: why,
            link: '#shop',
          }).catch(() => {});
        }
      },
    },
  );
  jobs.on(
    'deals.check',
    async () => {
      await recheckDeals(r);
    },
    { tries: 1, lane: 'deals' },
  );
  jobs.on(
    'watch.check',
    async (p: { id: string }) => {
      await checkWatch(r, p.id);
    },
    { tries: 1, lane: 'net' },
  );
  const plan = () => {
    const every = store.settings().dealsEvery;
    const was = store.kv<{ every: string; at: number }>('deals:next');
    if (every === 'never') {
      if (was) {
        store.setKv('deals:next', null);
      }
      return;
    }
    if (was?.every !== every) {
      store.setKv('deals:next', { every, at: nextRun(every, store.kv<number>('deals:last')) });
    }
  };
  jobs.every(
    HOUR,
    () => {
      const now = Date.now();
      plan();
      const every = store.settings().dealsEvery;
      const next = store.kv<{ at: number }>('deals:next');
      if (every !== 'never' && next && next.at <= now && hasSearch()) {
        store.setKv('deals:last', now);
        store.setKv('deals:next', { every, at: nextRun(every, now) });
        jobs.add('deals.run', {}, { key: 'deals.run' });
      }
      if (now - (store.kv<number>('deals:checked') ?? 0) > 22 * HOUR && store.all('deal').length) {
        store.setKv('deals:checked', now);
        jobs.add('deals.check', {}, { key: 'deals.check' });
      }
      for (const w of store.all('watch')) {
        if (w.state === 'on' && (w.next ?? 0) <= now) {
          jobs.add(
            'watch.check',
            { id: w.id },
            { key: 'watch:' + w.id, at: now + Math.random() * 20 * 6e4 },
          );
        }
      }
    },
    15_000,
  );
  app.server.on('dresser:settings', (b: Record<string, unknown>) => {
    if ('dealsEvery' in b) {
      plan();
    }
  });

  app.post(
    '/api/deals/run',
    { config: { rateLimit: { max: 6, timeWindow: '10 minutes' } } },
    async req => {
      const { only } = z.object({ only: z.string().max(60).optional() }).parse(req.body ?? {});
      if (!hasSearch()) {
        throw new Fail(409, 'no_ai', NOT_HERE);
      }
      needBudget(r);
      if (jobs.open('deals.run').length) {
        throw new Fail(409, 'busy', 'Dresser is already looking.');
      }
      store.setKv('deals:last', Date.now());
      jobs.add('deals.run', { manual: true, ...(only && { only }) }, { key: 'deals.run' });
      return ok();
    },
  );
  /** 'hidden' is discarded. The whole record stays, so that it can say something about taste one day; nothing reads it for that yet. */
  app.patch<{ Params: { id: string } }>('/api/deals/:id', async req => {
    const { state } = z
      .object({ state: z.enum(['new', 'saved', 'hidden', 'bought']) })
      .parse(req.body);
    return store.change(() => {
      const { discarded, ...d } = store.need('deal', req.params.id);
      return store.put('deal', {
        ...d,
        state,
        ...(state === 'hidden' && { discarded: discarded ?? Date.now() }),
      });
    }, { new: 'Changed', saved: 'Saved', hidden: 'Discarded', bought: 'Bought' }[state]);
  });
  /** The person wearing it. Asked for by hand: the first picture, or another one. */
  app.post<{ Params: { id: string } }>(
    '/api/deals/:id/tryon',
    { config: { rateLimit: { max: 30, timeWindow: '10 minutes' } } },
    async req => ({ data: plainTry((await tryFind(r, req.params.id)).t) }),
  );

  const size = z.string().trim().max(40);
  const target = z.number().finite().positive().max(1e6);
  const check = (w: Watch) => {
    jobs.add('watch.check', { id: w.id });
  };
  app.post('/api/watches', async req => {
    const b = z
      .object({ url: z.string().trim().max(2000), size: size.nullish(), target: target.nullish() })
      .parse(req.body);
    const url = tidyUrl(/^[a-z]+:/i.test(b.url) ? b.url : 'https://' + b.url);
    const all = store.all('watch');
    const old = all.find(w => w.url === url && (w.size ?? '') === (b.size || ''));
    if (!old && all.length >= 100) {
      throw new Fail(409, 'full', 'That is a hundred prices already. Stop watching one first.');
    }
    const d = store.all('deal').find(d => d.url === url);
    const w: Watch = old
      ? {
          ...old,
          state: 'on',
          ...(b.target != null && { target: b.target }),
          fails: undefined,
          error: undefined,
        }
      : {
          id: id('w'),
          url,
          title: d?.title ?? `Something from ${shopOf(new URL(url).hostname).name}`,
          state: 'on',
          created: Date.now(),
          ...(b.size && { size: b.size }),
          ...(b.target != null && { target: b.target }),
        };
    const c = store.change(() => {
      store.put('watch', w);
      if (d) {
        store.put('deal', { ...d, watchId: w.id, state: d.state === 'new' ? 'saved' : d.state });
      }
      return w;
    }, 'Watching the price');
    check(w);
    return c;
  });
  app.patch<{ Params: { id: string } }>('/api/watches/:id', async req => {
    const b = z
      .object({ size: size.nullable(), target: target.nullable(), state: z.enum(['on', 'off']) })
      .partial()
      .parse(req.body);
    const c = store.change(
      () => {
        const w = { ...store.need('watch', req.params.id) };
        if (b.size !== undefined) {
          w.size = b.size || undefined;
          w.inStock = undefined;
        }
        if (b.target !== undefined) {
          w.target = b.target ?? undefined;
        }
        if (b.state) {
          w.state = b.state;
          w.fails = undefined;
          w.error = undefined;
        }
        return store.put('watch', w);
      },
      b.state === 'off' ? 'Stopped' : 'Changed',
    );
    if (b.state === 'on' || (b.size !== undefined && c.data!.state === 'on')) {
      check(c.data!);
    }
    return c;
  });
  app.delete<{ Params: { id: string } }>('/api/watches/:id', async req => {
    const c = store.change(() => {
      store.need('watch', req.params.id);
      store.del('watch', req.params.id);
      for (const d of store.all('deal')) {
        if (d.watchId === req.params.id) {
          store.put('deal', { ...d, watchId: undefined });
        }
      }
    }, 'Stopped watching');
    for (const n of store.all('notice')) {
      if (n.key.startsWith(`watch:${req.params.id}:`)) {
        unnotify(r, n.key);
      }
    }
    return c;
  });
};
