// Keeping an eye on the price of one product. Reads the shop's own page once a day and needs no AI.

import { DAY, HOUR } from '../../../shared/logic.ts';
import { dayKey } from '../../../shared/time.ts';
import type { Watch } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { notify, unnotify } from '../notifications/notifications.ts';

import {
  copyPicture,
  dropPicture,
  money,
  type ProductPage,
  readProductPage,
} from './product-page.ts';

const TRIES = 5;
const A_REAL_DROP = 0.97;
const LINK = '#wardrobe-wanted';
const tomorrow = (now: number) => now + (20 + Math.random() * 8) * HOUR;
const noticeKey = (watchId: string, what: string) => `watch:${watchId}:${what}`;

/** Takes back what was said about this price. */
export function hushWatch(dresser: Dresser, watchId: string) {
  for (const notice of dresser.store.all('notice')) {
    if (notice.key.startsWith(noticeKey(watchId, ''))) {
      unnotify(dresser, notice.key);
    }
  }
}

/** The watch as it is now, unless somebody stopped it while the page was being read. */
const stillOn = (dresser: Dresser, watchId: string) => {
  const watch = dresser.store.get('watch', watchId);
  return watch && watch.state !== 'off' ? watch : undefined;
};

async function readPriced(dresser: Dresser, watch: Watch) {
  const page = await readProductPage(dresser, watch.url, watch.size);
  if (page.price === undefined) {
    throw new Fail(422, 'no_price', 'There is no price on this page that Komoda can read.');
  }
  return { ...page, price: page.price };
}

async function noteFailure(dresser: Dresser, watchId: string, reason: string) {
  const watch = stillOn(dresser, watchId);
  if (!watch) {
    return;
  }
  const now = Date.now();
  const fails = (watch.fails ?? 0) + 1;
  const isBroken = fails >= TRIES;
  dresser.store.change(() =>
    dresser.store.put('watch', {
      ...watch,
      fails,
      error: reason,
      next: tomorrow(now),
      last: now,
      state: isBroken ? 'broken' : watch.state,
    }),
  );
  if (isBroken) {
    hushWatch(dresser, watchId);
    await notify(dresser, {
      key: noticeKey(watchId, 'broken'),
      kind: 'deal',
      title: 'A price can no longer be followed',
      body: `${watch.title}: ${reason.replace(/\.$/, '')}. Komoda tried ${TRIES} times.`,
      link: LINK,
    });
  }
}

/** The watch after a look at the page. A price in another currency starts a new history. */
function withNewPrice(watch: Watch, page: ProductPage & { price: number }, now: number): Watch {
  const currency = page.currency ?? watch.currency;
  const isSameCurrency = watch.currency === undefined || watch.currency === currency;
  const history = isSameCurrency ? (watch.prices ?? []) : [];
  const low = isSameCurrency ? watch.low : undefined;
  return {
    ...watch,
    title: page.title.slice(0, 120) || watch.title,
    price: page.price,
    currency,
    low: Math.min(low ?? page.price, page.price),
    prices:
      history.at(-1)?.price === page.price
        ? history
        : [...history, { at: now, price: page.price }].slice(-60),
    last: now,
    next: tomorrow(now),
    state: 'on',
    error: undefined,
    fails: undefined,
    inStock: page.inStock,
  };
}

/** The price at the start or at the last message. Small steps add up from there until they are a real drop. */
function lastPriceSaid(prices: { price: number }[]) {
  return prices
    .map(entry => entry.price)
    .reduce((said, price) => (price <= said * A_REAL_DROP ? price : said));
}

/** What is worth a message: the size is back, the price somebody named, or the lowest so far. */
function newsAbout(before: Watch, after: Watch, now: number) {
  const { title, currency } = after;
  const price = after.price!;
  const isSameCurrency = before.currency === undefined || before.currency === currency;
  const was = isSameCurrency ? before.price : undefined;
  const low = isSameCurrency ? before.low : undefined;
  if (before.inStock === false && after.inStock === true) {
    return {
      key: `back:${dayKey(now)}`,
      title: before.size ? `Size ${before.size} is back` : 'Back in stock',
      body: `${title}, ${money(price, currency)}.`,
    };
  }
  if (after.inStock === false) {
    return null;
  }
  const isFirstLook = before.last === undefined || was === undefined;
  if (before.target !== undefined) {
    const isNews = price <= before.target && (isFirstLook || was! > before.target);
    const drop = was !== undefined && was > price ? `. It was ${money(was, currency)}` : '';
    return isNews
      ? {
          key: `target:${price}`,
          title: `Down to ${money(price, currency)}`,
          body: `${title} is at the price you wanted${drop}.`,
        }
      : null;
  }
  if (isFirstLook || low === undefined || price >= low) {
    return null;
  }
  const said = before.prices?.length ? lastPriceSaid(before.prices) : low;
  if (price <= said * A_REAL_DROP) {
    return {
      key: `low:${price}`,
      title: `Down to ${money(price, currency)}`,
      body: `${title} was ${money(Math.max(was, said), currency)}. This is the lowest since you started watching.`,
    };
  }
  return null;
}

/** Read the page once and say so when it got cheaper or the size is back. */
export async function checkWatch(dresser: Dresser, watchId: string) {
  const { store } = dresser;
  const asked = stillOn(dresser, watchId);
  if (!asked) {
    return;
  }
  const now = Date.now();
  let page: Awaited<ReturnType<typeof readPriced>>;
  try {
    page = await readPriced(dresser, asked);
  } catch (error) {
    return noteFailure(dresser, watchId, (error as Error).message);
  }
  const image = asked.image ?? (await copyPicture(dresser, page.images));
  const before = stillOn(dresser, watchId);
  if (!before) {
    if (!asked.image) {
      dropPicture(dresser, { image });
    }
    return;
  }
  const after = { ...withNewPrice(before, page, now), image };
  store.change(() => store.put('watch', after));
  const news = newsAbout(before, after, now);
  const isDearer =
    (before.currency ?? after.currency) === after.currency &&
    before.price !== undefined &&
    page.price > before.price;
  if (news || page.inStock === false || isDearer) {
    hushWatch(dresser, watchId);
  }
  if (news) {
    await notify(
      dresser,
      {
        key: noticeKey(watchId, news.key),
        kind: 'deal',
        title: news.title,
        body: news.body,
        link: LINK,
        due: now + 14 * DAY,
      },
      { push: true },
    );
  }
}
