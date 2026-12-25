// Clothes that are not owned yet: finds from a search, and prices being watched.

import { DAY, HOUR } from '../../../shared/logic.ts';
import { type Deal } from '../../../shared/types.ts';
import type { Module } from '../../core/context.ts';
import { type Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import { findClothes, RUNNING } from './finds/finds.agent.ts';
import { findsRoutes } from './finds.routes.ts';
import { checkWatch } from './price-watch.ts';
import { dropPicture, isGone, type ProductPage, readProductPage } from './product-page.ts';
import { watchRoutes } from './watches.routes.ts';

// Work in the background: a search somebody asked for, and the daily look at prices. Nothing here starts a search, because a search costs money.

// Once a day: is a find still there, in this size, at this price? Old finds make room for new ones.

const KEEP = 21 * DAY;
const MOST_PAGES = 15;

function removeFind(dresser: Dresser, deal: Deal) {
  dresser.store.change(() => {
    dropPicture(dresser, deal);
    dresser.store.del('deal', deal.id);
  });
}

/** The find with what its page says now. */
function withPage(deal: Deal, page: ProductPage, now: number): Deal {
  const price = page.currency === deal.currency ? page.price : undefined;
  const priceConfirmed = price !== undefined;
  return {
    ...deal,
    checked: now,
    inStock: page.inStock,
    priceConfirmed,
    verified: priceConfirmed && page.inStock === true,
    price: price ?? deal.price,
    was: price !== undefined && page.was && page.was > price ? page.was : undefined,
  };
}

async function recheckFind(dresser: Dresser, asked: Deal) {
  const { store } = dresser;
  const now = Date.now();
  let page: ProductPage;
  try {
    page = await readProductPage(dresser, asked.url, asked.size);
  } catch (error) {
    const deal = store.get('deal', asked.id);
    if (deal && isGone(error) && deal.state === 'new') {
      removeFind(dresser, deal);
    } else if (deal) {
      store.put('deal', { ...deal, checked: now, verified: false, priceConfirmed: false });
    }
    return;
  }
  const deal = store.get('deal', asked.id);
  if (!deal || deal.state !== asked.state) {
    return; // changed by the person in the meantime
  }
  if (page.inStock === false && deal.state === 'new') {
    removeFind(dresser, deal);
    return;
  }
  store.change(() => store.put('deal', withPage(deal, page, now)));
}

const aMoment = () => new Promise(done => setTimeout(done, 1500 + Math.random() * 2500));

/** Discarded finds are left alone: they are kept for good, and never read again. */
export async function recheckFinds(dresser: Dresser) {
  const now = Date.now();
  const all = dresser.store.all('deal');
  const isOld = (deal: Deal) => deal.state === 'new' && (deal.found ?? deal.checked) < now - KEEP;
  all.filter(isOld).forEach(deal => removeFind(dresser, deal));
  const due = all
    .filter(deal => !isOld(deal) && (deal.state === 'new' || deal.state === 'saved'))
    .filter(deal => deal.checked < now - 20 * HOUR)
    .sort((a, b) => a.checked - b.checked)
    .slice(0, MOST_PAGES);
  for (const deal of due) {
    await recheckFind(dresser, deal);
    if (!process.env.VITEST) {
      await aMoment();
    }
  }
}

const CHECKED = 'deals:checked';
const MINUTE = 60_000;

interface SearchJob {
  /** Asked for by a person. */
  manual?: boolean;
  askedAt?: number;
  only?: string;
}

/** Only a service that did not answer is worth another try. */
const asFinal = (error: unknown) =>
  error instanceof Fail && error.code !== 'ai_down' ? Object.assign(error, { final: true }) : error;

function onSearch(dresser: Dresser) {
  // Its own lane: a search takes minutes, and a photo that someone is waiting for must not stand behind it.
  dresser.jobs.on(
    'deals.run',
    async ({ manual, only, askedAt }: SearchJob) => {
      if (!manual) {
        return; // queued by a version that searched by itself
      }
      try {
        await findClothes(dresser, { only, askedAt });
      } catch (error) {
        throw asFinal(error);
      }
    },
    {
      tries: 2,
      lane: 'deals',
      dead: (_job: SearchJob, reason) => {
        unnotify(dresser, RUNNING);
        notify(dresser, {
          key: 'deals',
          kind: 'deal',
          title: 'The search did not finish',
          body: reason,
          link: '#wardrobe-wanted',
        }).catch(() => {});
      },
    },
  );
}

function queueDailyChecks({ store, jobs }: Dresser) {
  const now = Date.now();
  if (now - (store.kv<number>(CHECKED) ?? 0) > 22 * HOUR && store.all('deal').length) {
    store.setKv(CHECKED, now);
    jobs.add('deals.check', {}, { key: 'deals.check' });
  }
  for (const watch of store.all('watch')) {
    if (watch.state === 'on' && (watch.next ?? 0) <= now) {
      // at no fixed minute, so that shops are not all asked at once
      const at = now + Math.random() * 20 * MINUTE;
      jobs.add('watch.check', { id: watch.id }, { key: `watch:${watch.id}`, at });
    }
  }
}

function shopJobs(dresser: Dresser) {
  onSearch(dresser);
  dresser.jobs.on('deals.check', () => recheckFinds(dresser), { tries: 1, lane: 'deals' });
  dresser.jobs.on('watch.check', ({ id }: { id: string }) => checkWatch(dresser, id), {
    tries: 1,
    lane: 'net',
  });
  dresser.jobs.every(HOUR, () => queueDailyChecks(dresser), 15_000);
}

export const deals: Module = dresser => {
  shopJobs(dresser);
  findsRoutes(dresser);
  watchRoutes(dresser);
};
