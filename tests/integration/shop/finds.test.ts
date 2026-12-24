import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { recheckFinds } from '../../../server/modules/shop/recheck-finds.ts';
import type { Good } from '../../fakes/prices.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type ShopSearch, startShopSearch } from '../../fixtures/shop-search.ts';
import { NOW } from '../../fixtures/wardrobe.ts';

const TROUSERS = '(?:trousers|chinos|jeans)';
let search: ShopSearch;
beforeEach(async () => {
  search = await startShopSearch();
  search.shop.goods.trousers.sizes = { 32: true };
});
afterEach(() => search.close());

const oneFind = async () => {
  search.offers({ page: 'trousers', for: TROUSERS });
  await search.find();
  const [find] = await search.finds();
  return find;
};
const answer = (id: string, body: object) => search.dresser.patch(`/api/deals/${id}`, body);

describe('a search for clothes', () => {
  it('shows a find with the price, the size and the picture from the page of the shop', async () => {
    search.offers({ page: 'trousers', for: TROUSERS, price: 12 });

    await search.find();

    const [find] = await search.finds();
    expect(find).toMatchObject({
      title: 'Tapered wool trousers',
      url: search.shop.page('trousers'),
      price: 75,
      was: 110,
      size: '32',
      inStock: true,
      verified: true,
      priceConfirmed: true,
    });
    expect(find.why).toMatch(/^Goes with your /);
    expect(search.dresser.server.media.row(find.image!)).toBeTruthy();
    expect(await search.notices()).toEqual(['One new find']);
  });
  it('marks a find as not confirmed when the shop does not let its page be read', async () => {
    search.shop.goods.blocked.name = 'Straight jeans';
    search.offers({ page: 'blocked', for: TROUSERS, title: 'Dark wool trousers', price: 95 });

    await search.find();

    expect((await search.finds())[0]).toMatchObject({
      title: 'Dark wool trousers',
      price: 95,
      verified: false,
      priceConfirmed: false,
    });
  });
  it.each<[reason: string, change: Partial<Good>]>([
    ['is priced in another currency', { currency: 'EUR' }],
    ['is sold out in this size', { sizes: { 32: false } }],
    ['is owned already', { name: 'Selvedge jeans', colour: 'Indigo' }],
    ['sells another kind of garment', { name: 'Wool overshirt', sizes: { M: true } }],
    ['is not about one product', { bare: true }],
    ['is gone', { status: 404 }],
  ])('leaves out a page that %s', async (_reason, change) => {
    Object.assign(search.shop.goods.trousers, change);

    await oneFind();

    expect(search.shop.hits).toContain('/p/trousers');
    expect(await search.finds()).toEqual([]);
    expect(await search.notices()).toEqual(['No finds this time']);
  });
  it('leaves out an address that leads to no product', async () => {
    const { shop, ai } = search;
    ai.answers['finds:search'] = {
      offers: ['', 'not a link', shop.url, 'javascript:alert(1)', `${shop.url}/search?q=x`].map(
        url => ({ want: 0, title: 'Black trousers', url, price: 40, currency: 'GBP' }),
      ),
    };

    await search.find();

    expect(await search.finds()).toEqual([]);
  });
  it('leaves out a closed page that no search result named', async () => {
    search.ai.unnamed.push('/blocked');
    search.offers({ page: 'blocked', for: TROUSERS, title: 'Dark wool trousers', price: 95 });

    await search.find();

    expect(await search.finds()).toEqual([]);
  });
  it('judges the product itself, not the idea it was found for', async () => {
    const { goods } = search.shop;
    Object.assign(goods, {
      white: { ...goods.trousers, name: 'Pleated trousers', colour: 'White', hex: '#f7f7f5' },
      wide: { ...goods.trousers, name: 'Wide wool trousers' },
    });
    await search.dresser.patch('/api/settings', {
      look: { rules: [{ id: 'a', say: 'never', slot: 'bottom', tone: 'white', at: 1 }] },
    });
    search.offers({ page: 'white', for: TROUSERS }, { page: 'wide', for: TROUSERS });

    await search.find();

    expect((await search.finds()).map(find => find.title)).toEqual(['Wide wool trousers']);
  });
  it('leaves out what costs more than the budget', async () => {
    await search.dresser.patch('/api/settings', { budget: 60 });

    await oneFind();

    expect(await search.finds()).toEqual([]);
  });
  it('never shows the same thing twice', async () => {
    await oneFind();

    await search.find();

    expect(await search.finds()).toHaveLength(1);
  });
  it('says when it was, and not what it cost', async () => {
    await oneFind();

    const { last } = (await search.dresser.get('/api/finds')).body.data;

    expect(last).toEqual({ at: NOW, found: 1 });
  });
  it('runs once at a time', async () => {
    await search.dresser.post('/api/deals/run');

    expect((await search.dresser.post('/api/deals/run')).body.code).toBe('busy');
  });
  it('shows nothing and asks nothing more after Stop', async () => {
    const { ai, dresser, shop } = search;
    ai.answers['finds:search'] = async () => {
      await dresser.post('/api/deals/stop');
      return {
        offers: [{ want: 0, title: 'x', url: shop.page('trousers'), price: 50, currency: 'GBP' }],
      };
    };

    await search.find();

    expect(await search.finds()).toEqual([]);
    expect(await search.notices()).toEqual([]);
    expect(shop.hits).toEqual([]);
  });
  it('stays stopped when the service fails after Stop', async () => {
    const { ai, dresser } = search;
    ai.answers['finds:search'] = async () => {
      await dresser.post('/api/deals/stop');
      ai.odd.push({ status: 500 }, { status: 500 }, { status: 500 });
      return { nonsense: true };
    };

    await search.find();

    expect(dresser.server.jobs.open('deals.run')).toEqual([]);
    expect(await search.notices()).toEqual([]);
  });
  it('does not start again after a restart when Stop was pressed before it', async () => {
    const { dresser, ai } = search;
    await dresser.post('/api/deals/stop');
    dresser.server.jobs.add('deals.run', { manual: true, askedAt: NOW - 1 }, { key: 'deals.run' });

    await dresser.jobsDone();

    expect(ai.calls).toEqual([]);
  });
  it('explains itself when the answer makes no sense', async () => {
    search.ai.answers['finds:search'] = { nonsense: true };

    await search.find();

    expect(await search.notices()).toEqual(['The search did not finish']);
  });
  it('is not there without a service that can search', async () => {
    withEnv({ ANTHROPIC_API_KEY: undefined });

    const reply = await search.dresser.post('/api/deals/run');

    expect(reply.status).toBe(409);
    expect(reply.body.error).toBe('Not set up on this server.');
  });
  it('never starts by itself, whatever an older version left behind', async () => {
    await search.dresser.patch('/api/settings', { dealsEvery: 'daily' });
    search.dresser.server.jobs.add('deals.run', {}, { key: 'deals.run' });
    search.daysLater(9);

    await search.dresser.jobsDone();

    expect(search.ai.calls).toEqual([]);
  });
});

describe('the pictures of the clothes', () => {
  beforeEach(async () => {
    await search.photographClothes();
    search.ai.answers['finds:style'] = {
      summary: 'Earthy workwear.',
      likes: ['olive'],
      avoids: ['big prints'],
    };
  });
  const looks = (verdict: string) => {
    search.ai.answers['finds:compare'] = {
      pieces: [{ number: 1, verdict, reason: 'Shares the thick wool of your jumpers' }],
    };
  };

  it('describe the style, and the search asks for it', async () => {
    looks('belongs');

    await oneFind();

    expect(search.questions('finds:style')[0].images).toBe(1);
    expect(search.questions('finds:search')[0].text).toContain('Earthy workwear.');
  });
  it('are looked at again only when many of the clothes have changed', async () => {
    looks('belongs');
    await oneFind();

    await search.find();

    expect(search.questions('finds:style')).toHaveLength(1);
  });
  it('are compared with the picture from the shop, and give the reason', async () => {
    looks('belongs');

    const find = await oneFind();

    expect(search.questions('finds:compare')[0].images).toBe(2);
    expect(find.reasons![0]).toBe('Shares the thick wool of your jumpers');
  });
  it('are not compared when that fails, and the finds are kept', async () => {
    search.ai.answers['finds:compare'] = { nonsense: true };

    const find = await oneFind();

    expect(find.title).toBe('Tapered wool trousers');
    expect(search.questions('finds:search')).toHaveLength(1);
  });
  it('keep out what looks foreign, and its picture is thrown away', async () => {
    looks('no');

    expect(await oneFind()).toBeUndefined();
    const { media } = search.dresser.server;
    await vi.waitFor(() => expect(media.rows().filter(row => row.kind === 'shop')).toEqual([]));
  });
  it('are not needed once somebody described their style in their own words', async () => {
    looks('belongs');
    await search.dresser.patch('/api/finds/style', { words: 'Navy and plain' });

    await oneFind();

    expect(search.questions('finds:style')).toEqual([]);
    expect(search.questions('finds:search')[0].text).toContain('Taste: Navy and plain.');
    const { style } = (await search.dresser.get('/api/finds')).body.data;
    expect(style).toMatchObject({ words: 'Navy and plain', isCorrected: true });
  });
});

describe('Not this', () => {
  it('takes the find away, keeps the reason, and can be undone', async () => {
    const find = await oneFind();

    const reply = await answer(find.id, { state: 'hidden', refused: 'colour' });

    expect(await search.finds()).toEqual([]);
    expect(search.dresser.server.store.get('deal', find.id)).toMatchObject({ refused: 'colour' });
    await search.dresser.post(`/api/undo/${reply.body.undo}`);
    expect((await search.finds())[0]).toEqual(find);
  });
  it('is a lesson after two answers, and the lesson can be taken back', async () => {
    const find = await oneFind();
    const { store } = search.dresser.server;
    store.put('deal', { ...find, id: 'other', url: `${find.url}-2` });
    await answer(find.id, { state: 'hidden', refused: 'style' });
    await answer('other', { state: 'hidden', refused: 'style' });
    const lessons = async () => (await search.dresser.get('/api/finds')).body.data.lessons;
    expect(await lessons()).toEqual([{ key: 'style:trousers', words: 'Trousers' }]);

    await search.dresser.delete('/api/finds/lessons/style:trousers');

    expect(await lessons()).toEqual([]);
  });
  it('keeps the same product away under another address and in another colour', async () => {
    const find = await oneFind();
    await answer(find.id, { state: 'hidden' });
    const { goods } = search.shop;
    goods.again = { ...goods.trousers, colour: 'Black', hex: '#1b1b1b' };
    search.offers({ page: 'again', for: TROUSERS });

    await search.find();

    expect(await search.finds()).toEqual([]);
  });
});

describe('the daily look at finds', () => {
  const recheck = () => recheckFinds(search.dresser.server);

  it('follows the price', async () => {
    const find = await oneFind();
    search.shop.goods.trousers.price = 60;
    search.daysLater(1);

    await recheck();

    expect((await search.finds())[0]).toMatchObject({ id: find.id, price: 60, was: 110 });
  });
  it('takes a new find away when it is sold out, and keeps a saved one', async () => {
    const find = await oneFind();
    await answer(find.id, { state: 'saved' });
    search.shop.goods.trousers.sizes[32] = false;
    search.daysLater(1);
    await recheck();
    expect((await search.finds())[0]).toMatchObject({ inStock: false, verified: false });
    await answer(find.id, { state: 'new' });
    search.daysLater(2);

    await recheck();

    expect(await search.finds()).toEqual([]);
  });
  it('takes a find away after three weeks', async () => {
    await oneFind();
    search.daysLater(22);

    await recheck();

    expect(await search.finds()).toEqual([]);
  });
  it('never reads the page of a discarded one again', async () => {
    const find = await oneFind();
    await answer(find.id, { state: 'hidden' });
    search.shop.hits.length = 0;
    search.daysLater(400);

    await recheck();

    expect(search.shop.hits).toEqual([]);
    expect(search.dresser.server.store.get('deal', find.id)).toBeTruthy();
  });
});
