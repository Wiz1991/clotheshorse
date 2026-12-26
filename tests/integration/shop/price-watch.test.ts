import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkWatch } from '../../../server/modules/shop/price-watch.ts';
import { DAY, type ShopSearch, startShopSearch } from '../../fixtures/shop-search.ts';

let search: ShopSearch;
beforeEach(async () => {
  search = await startShopSearch();
});
afterEach(() => search.close());

const watchPrice = async (page: string, more: object = {}) => {
  const url = search.shop.page(page);
  const reply = await search.dresser.post('/api/watches', { url, ...more });
  await search.dresser.jobsDone();
  return reply.body.data.id as string;
};
const watchOf = async (id: string) =>
  (await search.dresser.state()).watches.find(watch => watch.id === id)!;
const nextDay = async (id: string) => {
  vi.setSystemTime(Date.now() + DAY);
  await checkWatch(search.dresser.server, id);
};

describe('a watched price', () => {
  it('is read at once, with the name, picture and size of the product', async () => {
    const id = await watchPrice('crew', { size: 'M' });

    const watch = await watchOf(id);

    expect(watch).toMatchObject({
      title: 'Lambswool crew neck jumper',
      price: 69,
      low: 69,
      currency: 'GBP',
      inStock: true,
      state: 'on',
    });
    expect(search.dresser.server.media.row(watch.image!)).toBeTruthy();
    expect(await search.notices()).toEqual([]);
  });
  it('is announced when it drops', async () => {
    const id = await watchPrice('crew');
    search.shop.goods.crew.price = 49.5;

    await nextDay(id);

    expect((await search.dresser.state()).notices[0]).toMatchObject({
      title: 'Down to £49.50',
      body: 'Lambswool crew neck jumper was £69. This is the lowest since you started watching.',
      link: '#wardrobe-wanted',
    });
  });
  it('is announced when small steps add up to a drop, and then only after the next one', async () => {
    const id = await watchPrice('crew');
    const said: string[][] = [];
    for (const price of [67.6, 66.3, 65, 64, 63]) {
      search.shop.goods.crew.price = price;
      await nextDay(id);
      said.push(await search.notices());
    }

    expect(said).toEqual([
      [],
      ['Down to £66.30'],
      ['Down to £66.30'],
      ['Down to £64'],
      ['Down to £64'],
    ]);
    expect((await search.dresser.state()).notices[0].body).toContain('was £66.30.');
  });
  it('is announced once, and only at the price somebody wanted', async () => {
    const id = await watchPrice('chinos', { target: 25 });
    search.shop.goods.chinos.price = 29.9;
    await nextDay(id);
    expect(await search.notices()).toEqual([]);
    search.shop.goods.chinos.price = 24.9;

    await nextDay(id);
    await nextDay(id);

    expect(await search.notices()).toEqual(['Down to £24.90']);
  });
  it('takes the message back when it goes up again, and keeps the history', async () => {
    const id = await watchPrice('crew');
    search.shop.goods.crew.price = 49.5;
    await nextDay(id);
    search.shop.goods.crew.price = 69;

    await nextDay(id);
    await nextDay(id);

    const watch = await watchOf(id);
    expect(await search.notices()).toEqual([]);
    expect(watch).toMatchObject({ price: 69, low: 49.5 });
    expect(watch.prices!.map(entry => entry.price)).toEqual([69, 49.5, 69]);
  });
  it('is one watch, however often the same product is added', async () => {
    const id = await watchPrice('crew', { size: 'M' });

    const again = await search.dresser.post('/api/watches', {
      url: `${search.shop.page('crew')}?gclid=1`,
      size: 'M',
    });

    expect(again.body.data.id).toBe(id);
  });
  it('takes its messages along when it is deleted', async () => {
    const id = await watchPrice('crew');
    search.shop.goods.crew.price = 49.5;
    await nextDay(id);

    await search.dresser.delete(`/api/watches/${id}`);

    expect((await search.dresser.state()).watches).toEqual([]);
    expect(await search.notices()).toEqual([]);
  });
  it('needs the address of a web page', async () => {
    const reply = await search.dresser.post('/api/watches', { url: 'ftp://x.y/z' });

    expect(reply.status).toBe(400);
  });
  it('says when a sold-out size is back', async () => {
    const id = await watchPrice('soldout', { size: 'M' });
    expect((await watchOf(id)).inStock).toBe(false);
    search.shop.goods.soldout.sizes.M = true;

    await nextDay(id);

    expect(await search.notices()).toEqual(['Size M is back']);
  });
  it('does not call a price in another currency a drop', async () => {
    const id = await watchPrice('crew');
    Object.assign(search.shop.goods.crew, { currency: 'EUR', price: 20 });

    await nextDay(id);

    expect(await search.notices()).toEqual([]);
    expect(await watchOf(id)).toMatchObject({ currency: 'EUR', low: 20 });
  });
});

describe('a page that stays closed', () => {
  it('is given up on after five days, with the reason', async () => {
    const id = await watchPrice('blocked');
    for (let day = 0; day < 4; day++) {
      expect((await watchOf(id)).state).toBe('on');
      await nextDay(id);
    }

    expect(await watchOf(id)).toMatchObject({
      state: 'broken',
      fails: 5,
      error: 'The shop does not let Komoda read this page.',
    });
    expect(await search.notices()).toEqual(['A price can no longer be followed']);
  });
  it('can be tried again', async () => {
    const id = await watchPrice('blocked');
    search.shop.goods.blocked.status = undefined;

    await search.dresser.patch(`/api/watches/${id}`, { state: 'on' });
    await search.dresser.jobsDone();

    const watch = await watchOf(id);
    expect(watch).toMatchObject({ state: 'on', price: 95 });
    expect(watch.error).toBeUndefined();
  });
  it('is left alone while the watch is off', async () => {
    const id = await watchPrice('blocked');
    await search.dresser.patch(`/api/watches/${id}`, { state: 'off' });
    search.shop.hits.length = 0;

    await nextDay(id);

    expect(search.shop.hits).toEqual([]);
  });
});
