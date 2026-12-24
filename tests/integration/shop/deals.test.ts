import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import type { State } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { startFakePrices } from '../../fakes/prices.ts';
import { signIn } from '../../fixtures/session.ts';

const {
  checkWatch,
  nextRun,
  recheckDeals,
  runDeals,
  sameSize,
  searchText,
  sizeAmong,
  single,
  sizeFor,
  wants,
} = await import('../../../server/modules/shop/deals.ts');
let r: Dresser;
let dir: string;
let cookie = '';
let shop: Awaited<ReturnType<typeof startFakePrices>>;
let claude: FakeAI;
const DAY = 864e5;
const NOW = new Date(2026, 11, 22, 11).getTime();
const call = async (method: any, url: string, body?: unknown) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }) },
    ...(body !== undefined && { payload: body as any }),
  });
  return {
    status: x.statusCode,
    body: x.headers['content-type']?.toString().includes('json') ? x.json() : x.body,
    headers: x.headers,
  };
};
const state = async () => (await call('GET', '/api/state')).body as State;
const titles = async () => (await state()).notices.map(n => n.title);
beforeAll(async () => {
  claude = await startFakeAI();
  Object.assign(process.env, { ANTHROPIC_BASE_URL: claude.url, DRESSER_ALLOW_PRIVATE_FETCH: '1' });
});
afterAll(async () => {
  await claude.close();
});
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  shop = await startFakePrices();
  claude.calls.length = 0;
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  cookie = '';
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { deals } = await import('../../../server/modules/shop/shop.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core, deals] });
  cookie = await signIn(r);
  await call('POST', '/api/sample');
});
afterEach(async () => {
  delete process.env.ANTHROPIC_API_KEY;
  await r.app.close();
  await shop.close();
  rmSync(dir, { recursive: true, force: true });
  vi.useRealTimers();
});
/** Answer with these pages for whatever line asks for that garment. */
const offers = (...o: [page: string, want: string, price?: number | null, currency?: string][]) => {
  claude.answers.deals = (c: { text: string }) => ({
    offers: o.map(([p, w, price = 50, currency = 'GBP']) => ({
      want: +(
        c.text
          .split('\n')
          .find(l => new RegExp(`^\\d+\\. .*${w}`).test(l))
          ?.split('.')[0] ?? 99
      ),
      title: 'What the search said',
      url: shop.page(p) + '?utm_source=x',
      price,
      currency,
    })),
  });
};
const line = (w: { item: { name: string } }[], n: RegExp) => w.some(x => n.test(x.item.name));

test('trouser sizes with and without a length are the same trousers', () => {
  const l = (...s: string[]) => s.map(size => ({ size, inStock: size !== '32/30' }));
  const of = (all: { size: string; inStock: boolean }[], s: string) => sizeAmong(all, s)?.size;
  expect(of(l('30', '32', '34'), '32/32')).toBe('32');
  expect(of(l('32/30', '32/32'), '32'), 'rather one that is there').toBe('32/32');
  expect(of(l('32/30', '32/34'), '32/32'), 'another length is another size').toBeUndefined();
  expect(of(l('S', 'M'), 'M')).toBe('M');
  expect(of(l('38', '40'), '32/32')).toBeUndefined();
});
const person = {
  name: 'Wilhelmina',
  budget: 120,
  shops: ['Arket', 'COS'],
  dept: 'men',
  body: { height: 183, chest: 97, waist: 75 },
  look: {
    eyes: '#5f83a6',
    skin: '#f3e7db',
    born: 2003,
    note: 'I hate itchy wool',
    rules: [
      { id: 'a', say: 'never', slot: 'bottom', tone: 'white', at: 1 },
      { id: 'b', say: 'love', type: 'knit', at: 1 },
    ],
  },
};
test('the search says what to look for and nothing about who asks', async () => {
  expect((await call('PATCH', '/api/settings', person)).status).toBe(200);
  const s = r.store.settings();
  const items = r.store.all('item');
  const w = wants(items, s, 1, 5);
  const text = searchText(w, s, items);
  expect(text, 'kind, cut, colour and size').toMatch(
    /\d\. men's [\w ]*(?:trousers|chinos|jeans), \w+ leg, [\w ]+, size 32/,
  );
  expect(text).not.toMatch(/linen/i);
  expect(text).toContain('United Kingdom');
  expect(text).toContain('No more than £120');
  expect(text).toContain('Arket, COS');
  expect(text).toContain('Avoid: white trousers.');
  expect(text).toContain('Prefers: jumpers.');
  expect(text).not.toMatch(
    /Wilhelmina|183|97|75|2003|21|5f83a6|f3e7db|skin|eyes|itchy|slim build|Uniqlo|merino crew/i,
  );
  expect(w[0].why).toMatch(/^Goes with your .+\.$/);
  for (const x of w) {
    expect(x.why).not.toMatch(/undefined/);
    expect(x.with.every(i => items.some(o => o.id === i))).toBe(true);
  }
  expect(w.every(x => x.reasons.length > 0)).toBe(true);
  expect(w[0].with.length).toBeGreaterThan(1);
  // something marked by the person is looked for first, described by what it is
  await call('PATCH', '/api/items/s1', { tags: ['replace'], name: "Wilhelmina's favourite" });
  const m = wants(r.store.all('item'), s);
  expect(m[0]).toMatchObject({ size: 'M', replaces: 's1' });
  expect(m[0].why).toContain('To replace your');
  expect(searchText(m, s, items)).not.toContain('favourite');
  expect(line(wants(items, s, 1), /./)).toBe(true);
  expect(sizeFor(items, {}, { type: 'boot' })).toBe('43');
  expect(sizeFor(items, { shoes: '44' }, { type: 'boot' })).toBe('44');
  expect(sameSize('EU 43', '43')).toBe(true);
  expect(sameSize('W32 L32', '32/32')).toBe(true);
  expect(sameSize('m', 'L')).toBe(false);
});
test('advice from the stylist is searched for too, with its own reason first', () => {
  const s = r.store.settings();
  const items = r.store.all('item');
  const i = {
    ...items.find(x => x.id === 's7')!,
    id: 'advice-1',
    name: 'Wool overshirt',
    colour: 'Burgundy',
    hex: '#642331',
    type: 'overshirt' as const,
    photos: {},
    tags: [],
  };
  const w = wants(items, s, 0, 5, 'advice-1', {
    at: NOW,
    ideas: [i],
    why: { 'advice-1': 'Burgundy lifts your eyes' },
  });
  expect(w).toHaveLength(1);
  expect(w[0]).toMatchObject({
    gap: 'advice-1',
    reasons: expect.arrayContaining(['Burgundy lifts your eyes']),
  });
  expect(w[0].reasons[0]).toBe('Burgundy lifts your eyes');
  expect(searchText(w, s, items)).toMatch(/0\. wool overshirt, burgundy, size M/);
});
test('only what the shop itself confirms counts as confirmed', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  const first = 'trousers';
  const other = 'dark jeans';
  shop.goods.blocked.name = 'Straight jeans';
  offers(
    ['trousers', first, 12],
    ['blocked', other, 95],
    ['euro', first],
    ['owned', first],
    ['soldout', first],
    ['missing', first],
    ['bare', other, 40],
  );
  shop.goods.trousers.sizes = { 30: true, 32: true };
  expect((await call('POST', '/api/deals/run')).status).toBe(200);
  expect((await call('POST', '/api/deals/run')).status).toBe(409);
  await r.jobs.idle();
  const { deals: d, notices } = await state();
  expect(d.map(x => [x.title, x.price, x.was, x.verified, x.inStock, x.size])).toEqual([
    ['Tapered wool trousers', 75, 110, true, true, '32'],
    ['What the search said', 95, undefined, false, undefined, expect.anything()],
  ]);
  expect(d[0].url).toBe(shop.page('trousers'));
  expect(r.media.row(d[0].image!)).toBeTruthy();
  expect(d[0].why).toMatch(/^Goes with your /);
  expect(notices.map(n => n.title)).toEqual(['2 new finds']);
  expect(claude.calls[0].web).toMatchObject({ user_location: { country: 'GB' } });
  // no repeats, and a manual run that finds nothing says so
  vi.setSystemTime(NOW + DAY);
  await runDeals(r, { manual: true });
  expect((await state()).deals).toHaveLength(2);
  expect(await titles()).toContain('Nothing worth showing this time');
});
test('every find leads to one product: no address, a list or a search page is no suggestion', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  const want = 0;
  for (const k of ['c', 'e']) {
    shop.goods[k] = { ...shop.goods.blocked };
  }
  claude.answers.deals = {
    offers: [
      '',
      'not a link',
      shop.url,
      shop.url + '/',
      'javascript:alert(1)',
      shop.page('missing'),
      shop.page('bare'),
      shop.url + '/search?q=trousers',
      shop.url + '/collections/e',
      shop.url + '/category/c',
    ].map(url => ({ want, title: 'Black trousers', url, price: 40, currency: 'GBP' })),
  };
  expect(await runDeals(r, { manual: true })).toBe(0);
  expect((await state()).deals).toEqual([]);
  expect(single('https://www.zara.com/uk/en/wool-trousers-p01234567.html')).toBe(true);
  expect(single('https://shop.example/products/raincoat')).toBe(true);
  expect(single('https://shop.example/collections/men/products/raincoat')).toBe(true);
  expect(single('https://shop.example/men/trousers?q=wool')).toBe(false);
  expect(single('https://shop.example/collections/coats')).toBe(false);
  expect(single('https://shop.example/trousers')).toBe(false);
});
test('a made-up address, a dead shop and one no search result named are no finds', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  shop.goods.b1 = { ...shop.goods.blocked };
  claude.unnamed.push('/b1');
  claude.answers.deals = {
    offers: [
      'https://no-such-shop.invalid/products/black-trousers',
      'http://127.0.0.1:9/products/black-trousers',
      shop.page('b1'),
    ].map(url => ({ want: 0, title: 'Black trousers', url, price: 40, currency: 'GBP' })),
  };
  try {
    expect(await runDeals(r, { manual: true })).toBe(0);
    expect((await state()).deals).toEqual([]);
    claude.unnamed.length = 0;
    vi.setSystemTime(NOW + DAY);
    expect(await runDeals(r, { manual: true })).toBe(1);
  } finally {
    claude.unnamed.length = 0;
  }
});
test('the product itself is judged, not the idea it was found for', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  await call('PATCH', '/api/settings', person);
  const t = shop.goods.trousers;
  const sizes = { 32: true };
  Object.assign(shop.goods, {
    white: { ...t, name: 'Pleated trousers', colour: 'White', hex: '#f7f7f5', sizes },
    skinny: { ...t, name: 'Skinny trousers', colour: 'Charcoal', sizes },
    wide: { ...t, name: 'Wide wool trousers', colour: 'Charcoal', sizes },
  });
  const first = '(?:trousers|chinos|jeans)';
  offers(['white', first], ['skinny', first], ['wide', first]);
  await runDeals(r, { manual: true });
  const { deals: d } = await state();
  expect(d.map(x => x.title)).toEqual(['Wide wool trousers']);
  expect(d[0].item).toMatchObject({
    type: 'trousers',
    colour: 'Charcoal',
    art: { cut: 'wide' },
    pattern: 'plain',
  });
  expect(d[0].reasons![0]).toMatch(/wide leg/i);
  expect(d[0].reasons!.join()).not.toMatch(/black/);
  expect(d[0].with!.length).toBeGreaterThan(1);
  // what the search alone said is judged as well, as far as it goes
  Object.assign(shop.goods, { b1: { ...shop.goods.blocked }, b2: { ...shop.goods.blocked } });
  vi.setSystemTime(NOW + DAY);
  claude.answers.deals = (c: { text: string }) => ({
    offers: [
      ['b1', 'White pleated trousers'],
      ['b2', 'Black pleated trousers'],
    ].map(([k, title]) => ({
      want: +c.text
        .split('\n')
        .find(l => /^\d+\. .*(trousers|chinos|jeans)/.test(l))!
        .split('.')[0],
      title,
      url: shop.page(k),
      price: 60,
      currency: 'GBP',
    })),
  });
  await runDeals(r, { manual: true });
  const all = (await state()).deals;
  expect(all.map(x => x.title)).toEqual(expect.arrayContaining(['Black pleated trousers']));
  expect(all.map(x => x.title)).not.toContain('White pleated trousers');
  expect(all.find(x => /Black/.test(x.title))!.verified).toBe(false);
});
test('finds are checked again, and leave when sold out or old', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  offers(['trousers', 'trousers']);
  await runDeals(r, { manual: true });
  let d = (await state()).deals;
  expect(d).toHaveLength(1);
  await call('PATCH', '/api/deals/' + d[0].id, { state: 'saved' });
  shop.goods.trousers.price = 60;
  vi.setSystemTime(NOW + DAY);
  await recheckDeals(r);
  expect((await state()).deals[0]).toMatchObject({ price: 60, was: 110, verified: true });
  shop.goods.trousers.sizes[32] = false;
  vi.setSystemTime(NOW + 2 * DAY);
  await recheckDeals(r);
  expect((await state()).deals[0]).toMatchObject({ inStock: false, verified: false });
  await call('PATCH', '/api/deals/' + d[0].id, { state: 'new' });
  vi.setSystemTime(NOW + 3 * DAY);
  await recheckDeals(r);
  d = (await state()).deals;
  expect(d).toHaveLength(0);
});
test('a discarded find is kept for good, never read again, never shown again, and changes nothing else', async () => {
  process.env.ANTHROPIC_API_KEY = 'fake';
  const items = r.store.all('item');
  const before = wants(items, r.store.settings());
  offers(['trousers', 'trousers']);
  await runDeals(r, { manual: true });
  const d = (await state()).deals[0];
  const x = await call('PATCH', '/api/deals/' + d.id, { state: 'hidden' });
  expect(x.status).toBe(200);
  expect((await state()).deals).toHaveLength(0);
  await call('POST', '/api/undo/' + x.body.undo);
  expect((await state()).deals[0]).toEqual(d);
  await call('PATCH', '/api/deals/' + d.id, { state: 'hidden' });
  const kept = r.store.get('deal', d.id)!;
  expect(kept).toEqual({ ...d, state: 'hidden', discarded: NOW });
  shop.hits.length = 0;
  for (const n of [1, 30, 400]) {
    vi.setSystemTime(NOW + n * DAY);
    await recheckDeals(r);
  }
  expect(shop.hits).toEqual([]);
  expect(r.store.get('deal', d.id)).toEqual(kept);
  expect(await r.media.exists(d.image!)).toBe(true);
  await runDeals(r, { manual: true });
  expect(r.store.state().deals).toEqual([]);
  expect(claude.calls).toHaveLength(2);
  vi.setSystemTime(NOW);
  expect(wants(r.store.all('item'), r.store.settings())).toEqual(before);
  expect(
    (await call('PATCH', '/api/deals/' + d.id, { state: 'new' })).body.data.discarded,
  ).toBeUndefined();
});
test('without a service offers explain themselves, and nothing is spent on a sample wardrobe', async () => {
  const x = await call('POST', '/api/deals/run');
  expect(x.status).toBe(409);
  expect(x.body.error).toBe('Not set up on this server.');
  process.env.ANTHROPIC_API_KEY = 'fake';
  expect(await runDeals(r)).toBe(0);
  expect(claude.calls).toHaveLength(0);
  claude.answers.deals = { nonsense: true };
  await call('POST', '/api/deals/run');
  await r.jobs.idle();
  const n = (await state()).notices;
  expect(n.map(x => x.title)).toEqual(['The search did not finish']);
  expect(n[0].body).toMatch(/\.$/);
  await call('PATCH', '/api/settings', { dealsEvery: 'weekly' });
  expect(r.store.kv('deals:next')).toMatchObject({ every: 'weekly' });
  await call('PATCH', '/api/settings', { dealsEvery: 'daily' });
  expect(r.store.kv('deals:next')).toMatchObject({ every: 'daily' });
  await call('PATCH', '/api/settings', { dealsEvery: 'never' });
  expect(r.store.kv('deals:next')).toBeNull();
  for (const every of ['daily', 'weekly'] as const) {
    for (let i = 0; i < 40; i++) {
      const t = nextRun(every, NOW, NOW);
      const h = new Date(t).getHours();
      expect(t).toBeGreaterThan(NOW);
      expect(h).toBeGreaterThanOrEqual(2);
      expect(h).toBeLessThan(6);
      expect((t - NOW) / DAY).toBeLessThan(every === 'daily' ? 2 : 8);
    }
  }
});

const watch = async (page: string, o: object = {}) => {
  const x = await call('POST', '/api/watches', { url: shop.page(page), ...o });
  await r.jobs.idle();
  return x.body.data.id as string;
};
const get = async (i: string) => (await state()).watches.find(w => w.id === i)!;
const later = async (i: string) => {
  vi.setSystemTime(Date.now() + DAY);
  await checkWatch(r, i);
};
test('a watched price: first look, a drop, the target, and back up again', async () => {
  const a = await watch('crew', { size: 'M' });
  const b = await watch('chinos', { target: 25 });
  expect(await get(a)).toMatchObject({
    title: 'Lambswool crew neck jumper',
    price: 69,
    low: 69,
    currency: 'GBP',
    inStock: true,
    state: 'on',
  });
  expect(r.media.row((await get(a)).image!)).toBeTruthy();
  expect(await titles()).toEqual([]);
  shop.goods.crew.price = 49.5;
  shop.goods.chinos.price = 29.9;
  await later(a);
  await later(b);
  const n = (await state()).notices;
  expect(n).toHaveLength(1);
  expect(n[0]).toMatchObject({
    title: 'Down to £49.50',
    body: 'Lambswool crew neck jumper was £69. This is the lowest since you started watching.',
    link: '#shop',
  });
  shop.goods.chinos.price = 24.9;
  await later(b);
  expect(await titles()).toContain('Down to £24.90');
  await later(b);
  expect((await titles()).filter(t => t === 'Down to £24.90')).toHaveLength(1);
  shop.goods.crew.price = 69;
  await later(a);
  expect(await titles()).not.toContain('Down to £49.50');
  expect(await get(a)).toMatchObject({ price: 69, low: 49.5 });
  expect((await get(a)).prices!.map(x => x.price)).toEqual([69, 49.5, 69]);
  await later(a);
  expect((await get(a)).prices).toHaveLength(3);
  expect(
    (await call('POST', '/api/watches', { url: shop.page('crew') + '?gclid=1', size: 'M' })).body
      .data.id,
  ).toBe(a);
  await call('DELETE', '/api/watches/' + b);
  expect((await state()).watches).toHaveLength(1);
  expect(await titles()).not.toContain('Down to £24.90');
  expect((await call('POST', '/api/watches', { url: 'ftp://x.y/z' })).status).toBe(400);
});
test('a sold-out size comes back, and a price in another currency is not a drop', async () => {
  const a = await watch('soldout', { size: 'M' });
  expect((await get(a)).inStock).toBe(false);
  shop.goods.soldout.price = 60;
  await later(a);
  expect(await titles()).toEqual([]);
  shop.goods.soldout.sizes.M = true;
  await later(a);
  expect(await titles()).toEqual(['Size M is back']);
  shop.goods.soldout.currency = 'EUR';
  shop.goods.soldout.price = 20;
  await later(a);
  expect(await get(a)).toMatchObject({ currency: 'EUR', low: 20 });
  expect(await titles()).toEqual(['Size M is back']);
});
test('a page that stays closed is given up on after five days, with the reason', async () => {
  const a = await watch('blocked');
  expect(await get(a)).toMatchObject({
    state: 'on',
    fails: 1,
    error: 'The shop does not let Dresser read this page.',
  });
  for (let i = 0; i < 3; i++) {
    await later(a);
  }
  expect((await get(a)).state).toBe('on');
  await later(a);
  expect(await get(a)).toMatchObject({ state: 'broken', fails: 5 });
  expect(await titles()).toEqual(['A price can no longer be followed']);
  shop.goods.blocked.status = undefined;
  await call('PATCH', '/api/watches/' + a, { state: 'on' });
  await r.jobs.idle();
  expect(await get(a)).toMatchObject({ state: 'on', price: 95 });
  expect((await get(a)).error).toBeUndefined();
  await call('PATCH', '/api/watches/' + a, { state: 'off' });
  shop.hits.length = 0;
  await later(a);
  expect(shop.hits).toHaveLength(0);
});

test('a search can be for one idea or one marked piece only, and another copy is not called a replacement', () => {
  const s = r.store.settings();
  const items = r.store.all('item').map(i => (i.id === 's1' ? { ...i, tags: ['buy again'] } : i));
  const all = wants(items, s);
  const idea = all.find(w => w.gap)!;
  expect(wants(items, s, 0, undefined, idea.gap).map(w => w.gap)).toEqual([idea.gap]);
  const again = wants(items, s, 0, undefined, 'again-s1');
  expect(again).toHaveLength(1);
  expect(again[0].why).toMatch(/^Another one like your/);
  expect(wants(items, s, 0, undefined, 'nothing')).toEqual([]);
});
