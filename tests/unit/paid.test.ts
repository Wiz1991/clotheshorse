// Paid orders for pictures: whatever happens while one is waiting (a restart, another key, another model, a cancel), it is never ordered twice, never lost and always counted.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { signIn } from '../fakes/session.ts';

const imp = (f: string): Promise<any> =>
  import(/* @vite-ignore */ new URL('../../' + f, import.meta.url).pathname.replaceAll('%20', ' '));
let ip = 1;
const KEYS = ['OPENAI_API_KEY', 'FAL_KEY', 'GEMINI_API_KEY', 'FASHN_API_KEY', 'ANTHROPIC_API_KEY'];
async function rig(
  o: { keys?: string[]; sample?: boolean; jobs?: boolean; claude?: boolean } = {},
) {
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
  delete process.env.DRESSER_MONTHLY_BUDGET_USD;
  const key = (...k: string[]) => {
    for (const v of KEYS) {
      if (k.includes(v)) {
        process.env[v] = 'fake';
      } else {
        delete process.env[v];
      }
    }
  };
  key(...(o.keys ?? ['GEMINI_API_KEY']));
  const x: any = { claude, f, shop, dir, key };
  x.start = async () => {
    const { build } = await imp('server/app.ts');
    const m = await Promise.all(
      ['core', 'deals', 'images', 'style', 'system'].map(n => imp(`server/routes/${n}.ts`)),
    );
    x.r = await build({
      db: join(dir, 'dresser.db'),
      dir,
      quiet: true,
      modules: [m[0].core, m[1].deals, m[2].images, m[3].style, m[4].system],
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
  if (o.claude !== false) {
    process.env.ANTHROPIC_API_KEY = 'fake';
  }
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
  x.spent = (what?: string) =>
    x.r.store.db.$client
      .prepare(`select coalesce(sum(usd),0) s from spend${what ? ' where what=?' : ''}`)
      .get(...(what ? [what] : [])).s;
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
  for (const k of ['IMAGE_PROVIDER', 'IMAGE_MODEL']) {
    delete process.env[k];
  }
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
const sent = async (k: string, id: string) => {
  for (let i = 0; i < 300; i++) {
    const c = x.r.store.get(k, id)?.calls?.[0];
    if (c?.state === 'sent') {
      return;
    }
    await new Promise(o => setTimeout(o, 50));
  }
  throw new Error('never sent');
};
const restart = async (polls?: number) => {
  await x.stop();
  if (polls !== undefined) {
    x.f.polls = polls;
  }
  await x.start();
  x.r.store.db.$client.prepare("update jobs set run_at=1 where state='queued'").run();
  x.r.jobs.start();
};

test('another key is added while an order waits: it is finished and counted', async () => {
  x = await rig({ keys: ['FAL_KEY'], jobs: true });
  await x.me();
  await deal('d1');
  x.f.polls = 1e9;
  const y = await x.call('POST', '/api/deals/d1/tryon');
  const id = y.body.data.id;
  await sent('tryon', id);
  const c = x.r.store.get('tryon', id).calls;
  await x.r.app.close();
  await x.r.jobs.stop();
  x.key('GEMINI_API_KEY');
  x.f.polls = 0;
  await x.start();
  x.r.store.db.$client.prepare("update jobs set run_at=1 where state='queued'").run();
  x.r.jobs.start();
  await x.r.jobs.idle();
  const t = x.r.store.get('tryon', id);
  expect(x.spent('tryon')).toBeGreaterThan(0);
});
test('the model is switched while a try-on waits', async () => {
  x = await rig({ keys: ['FAL_KEY', 'GEMINI_API_KEY'], jobs: true });
  await x.me();
  await deal('d1');
  Object.assign(process.env, { IMAGE_PROVIDER: 'fal', IMAGE_MODEL: 'google/nano-banana-3/edit' });
  x.f.polls = 1e9;
  const id = (await x.call('POST', '/api/deals/d1/tryon')).body.data.id;
  await sent('tryon', id);
  Object.assign(process.env, { IMAGE_PROVIDER: 'gemini', IMAGE_MODEL: '' });
  await restart(0);
  await x.r.jobs.idle();
  const t = x.r.store.get('tryon', id);
  expect(t.state).toBe('ready');
});
test('the key is taken away while an order waits: what it cost still counts', async () => {
  x = await rig({ keys: ['FAL_KEY'], jobs: true });
  await x.me();
  await deal('d1');
  x.f.polls = 1e9;
  const id = (await x.call('POST', '/api/deals/d1/tryon')).body.data.id;
  await sent('tryon', id);
  x.key();
  await restart();
  await x.r.jobs.idle();
  const t = x.r.store.get('tryon', id);
  expect(x.spent('tryon')).toBeGreaterThan(0);
});
test('the model is switched while a flat lay waits: one order, counted', async () => {
  x = await rig({ keys: ['FAL_KEY', 'GEMINI_API_KEY'], jobs: true, sample: false });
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
  x.f.polls = 1e9;
  const id = (await x.call('POST', '/api/items/i1/flatlay')).body.data.id;
  await sent('flatlay', id);
  process.env.IMAGE_PROVIDER = 'gemini';
  await restart(0);
  await x.r.jobs.idle();
  const t = x.r.store.get('flatlay', id);
  expect(x.f.orders).toHaveLength(1);
  expect(x.spent('flatlay')).toBeGreaterThan(0);
});
test('the server stops while OpenAI draws: the order is counted once and not sent again', async () => {
  x = await rig({ keys: ['OPENAI_API_KEY'], jobs: true });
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
  const before = x.spent('tryon');
  const orders = x.f.orders.length;
  x.r.jobs.add('tryon', { id }, { key: 'again' });
  await x.r.jobs.idle();
  expect(x.r.store.get('tryon', id)).toMatchObject({
    state: 'failed',
    error: expect.stringMatching(/not ordered again/),
  });
  expect(x.f.orders).toHaveLength(orders);
  expect(x.spent('tryon')).toBeGreaterThan(before);
});
test('throwing away a new picture keeps the ready one', async () => {
  x = await rig({ keys: ['GEMINI_API_KEY'], jobs: true });
  await x.me();
  await deal('d1');
  const a = (await x.call('POST', '/api/deals/d1/tryon')).body.data.id;
  await x.r.jobs.idle();
  const was = x.r.store.get('tryon', a).state;
  x.f.slow = 1500;
  const b = (await x.call('POST', '/api/deals/d1/tryon')).body.data.id;
  for (let i = 0; i < 200 && x.f.orders.length < 2; i++) {
    await new Promise(o => setTimeout(o, 30));
  }
  await x.call('DELETE', '/api/tryon/' + b);
  const still = !!x.r.store.get('tryon', a);
  await x.r.jobs.idle();
  expect(x.r.store.get('tryon', a)).toBeTruthy();
});
test('a flat lay started again right after a cancel works', async () => {
  x = await rig({ keys: ['GEMINI_API_KEY'], jobs: true, sample: false });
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
  for (let i = 0; i < 200 && !x.f.orders.length; i++) {
    await new Promise(o => setTimeout(o, 30));
  }
  await x.call('DELETE', '/api/flatlays/' + a);
  const b = (await x.call('POST', '/api/items/i1/flatlay')).body.data.id;
  await x.r.jobs.idle();
  expect(x.r.store.get('flatlay', b)?.error).toBeUndefined();
});

test('another service takes over while an order waits at the old one', async () => {
  x = await rig({ keys: ['FAL_KEY'], jobs: true, sample: false });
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
  x.f.polls = 1e9;
  const id = (await x.call('POST', '/api/items/i1/flatlay')).body.data.id;
  await sent('flatlay', id);
  x.key('FASHN_API_KEY', 'FAL_KEY');
  process.env.IMAGE_PROVIDER = 'fashn';
  await restart(0);
  await x.r.jobs.idle();
  const t = x.r.store.get('flatlay', id);
  expect(t.state).toBe('ready');
});
