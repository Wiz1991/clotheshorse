// Paid orders for pictures: whatever happens while one is made (a restart, a cancel), it is never ordered twice.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { signIn } from '../../fixtures/session.ts';

const imp = (f: string): Promise<any> =>
  import(
    /* @vite-ignore */ new URL('../../../' + f, import.meta.url).pathname.replaceAll('%20', ' ')
  );
let ip = 1;
async function rig(o: { sample?: boolean; jobs?: boolean } = {}) {
  const { startFakeAI } = await imp('tests/fakes/ai.ts');
  const { startFakePictures } = await imp('tests/fakes/pictures.ts');
  const { startFakePrices } = await imp('tests/fakes/prices.ts');
  const claude = await startFakeAI();
  const f = await startFakePictures();
  const shop = await startFakePrices();
  const dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  let cookie = '';
  Object.assign(process.env, f.env, {
    ANTHROPIC_BASE_URL: claude.url,
    DRESSER_ALLOW_PRIVATE_FETCH: '1',
  });
  const x: any = { claude, f, shop, dir };
  x.start = async () => {
    const { build } = await imp('server/app.ts');
    const { MODULES: m } = await imp('server/modules/index.ts');
    x.r = await build({
      db: join(dir, 'dresser.db'),
      dir,
      quiet: true,
      modules: [m.core, m.deals, m.images, m.style, m.system],
    });
  };
  x.call = async (method: any, url: string, body?: unknown, ck = cookie) => {
    const a = await x.r.app.inject({
      method,
      url,
      remoteAddress: `10.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip++ & 255}`,
      headers: { 'x-dresser': '1', ...(ck && { cookie: ck }) },
      ...(body !== undefined && { payload: body }),
    });
    return {
      status: a.statusCode,
      body: a.headers['content-type']?.toString().includes('json') ? a.json() : a.body,
      headers: a.headers,
    };
  };
  await x.start();
  cookie = await signIn(x.r);
  x.cookie = cookie;
  if (o.sample !== false) {
    await x.call('POST', '/api/sample');
  }
  process.env.ANTHROPIC_API_KEY = 'fake';
  if (o.jobs) {
    x.r.jobs.start();
  }
  x.state = async () => (await x.call('GET', '/api/state')).body;
  x.item = (i: string) => x.r.store.get('item', i);
  x.me = async () => {
    const { figure } = await imp('tests/fakes/drawn.ts');
    const m = await x.r.media.save(await figure(), 'body', { max: 3000 });
    x.r.store.change(() => {
      x.r.store.setSettings({ adultConfirmed: true });
      x.r.store.put('bodyphoto', { id: m.id, kind: 'front', at: Date.now() });
    });
    return m.id;
  };
  x.stop = async () => {
    await x.r.app.close();
    await x.r.jobs.stop();
  };
  x.close = async () => {
    await x.stop();
    await claude.close();
    await f.close();
    await shop.close();
    rmSync(dir, { recursive: true, force: true });
  };
  return x;
}

let x: any;
const { shirt } = await imp('tests/fakes/drawn.ts');
afterEach(async () => {
  await x.close();
});
const deal = async (id: string, more = {}) => {
  const m = await x.r.media.save(await shirt(), 'shop');
  const now = Date.now();
  x.r.store.change(() =>
    x.r.store.put('deal', {
      id,
      title: 'Navy crew neck tee',
      shop: 'Shop',
      url: 'https://shop.example/p/' + id,
      price: 20,
      currency: 'GBP',
      size: 'M',
      checked: now,
      found: now,
      why: '',
      state: 'new',
      verified: true,
      image: m.id,
      ...more,
    }),
  );
};

test('the server stops while a picture is drawn: it is not ordered again', async () => {
  x = await rig({ jobs: true });
  await x.me();
  await deal('d1');
  x.f.slow = 1200;
  const id = (await x.call('POST', '/api/deals/d1/tryon')).body.data.id;
  for (let i = 0; i < 200 && x.r.store.get('tryon', id)?.calls?.[0]?.state !== 'sending'; i++) {
    await new Promise(o => setTimeout(o, 20));
  }
  // as if the power went: the note that it was being sent is all that is left
  const calls = x.r.store.get('tryon', id).calls;
  await x.r.jobs.idle();
  x.r.store.change(() =>
    x.r.store.put('tryon', {
      ...x.r.store.get('tryon', id),
      state: 'working',
      media: undefined,
      calls,
    }),
  );
  const orders = x.f.orders.length;
  x.r.jobs.add('tryon', { id }, { key: 'again' });
  await x.r.jobs.idle();
  expect(x.r.store.get('tryon', id)).toMatchObject({
    state: 'failed',
    error: expect.stringMatching(/not ordered again/),
  });
  expect(x.f.orders).toHaveLength(orders);
});
test('throwing away a new picture keeps the ready one', async () => {
  x = await rig({ jobs: true });
  await x.me();
  await deal('d1');
  const a = (await x.call('POST', '/api/deals/d1/tryon')).body.data.id;
  await x.r.jobs.idle();
  x.f.slow = 1500;
  const b = (await x.call('POST', '/api/deals/d1/tryon')).body.data.id;
  for (let i = 0; i < 200 && x.f.seen.length < 2; i++) {
    await new Promise(o => setTimeout(o, 30));
  }
  await x.call('DELETE', '/api/tryon/' + b);
  await x.r.jobs.idle();
  expect(x.r.store.get('tryon', a)).toBeTruthy();
});
test('a flat lay started again right after a cancel works', async () => {
  x = await rig({ jobs: true, sample: false });
  const cut = await x.r.media.save(await shirt({ noise: 6, shade: 0.08 }), 'cut');
  x.r.store.change(() =>
    x.r.store.put('item', {
      id: 'i1',
      type: 'tee',
      name: 'tee',
      brand: '',
      colour: 'Navy',
      hex: '#2f4a78',
      pattern: 'plain',
      texture: 'jersey',
      size: 'M',
      comp: [],
      tags: [],
      status: 'ready',
      wears: 0,
      total: 0,
      photos: { cut: cut.id },
      src: {},
      created: 1,
      updated: 1,
    }),
  );
  x.f.slow = 1000;
  const a = (await x.call('POST', '/api/items/i1/flatlay')).body.data.id;
  for (let i = 0; i < 200 && !x.f.seen.length; i++) {
    await new Promise(o => setTimeout(o, 30));
  }
  await x.call('DELETE', '/api/flatlays/' + a);
  const b = (await x.call('POST', '/api/items/i1/flatlay')).body.data.id;
  await x.r.jobs.idle();
  expect(x.r.store.get('flatlay', b)?.error).toBeUndefined();
  expect(x.r.store.get('flatlay', b)?.state).toBe('ready');
});
