// Once a day: is a find still there, in this size, at this price? Old finds make room for new ones.
import { DAY, HOUR } from '../../../shared/logic.ts';
import type { Deal } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { dropPicture, isGone, type ProductPage, readProductPage } from './product-page.ts';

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
