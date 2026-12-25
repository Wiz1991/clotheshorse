import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { drawIfNeeded } from '../../../server/modules/capture/which-picture.ts';
import { tidyPictures } from '../../../server/modules/pictures/tidy-pictures.ts';
import type { FlatLay, Item, State, TryOn } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { figure, type Look, posed, shirt } from '../../fakes/drawn.ts';
import { type FakePictures, startFakePictures } from '../../fakes/pictures.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
let f: FakePictures;
let claude: FakeAI | undefined;
const VARS = [
  'AI_MODEL',
  'AI_API_KEY',
  'IMAGE_PROVIDER',
  'IMAGE_MODEL',
  'IMAGE_BASE_URL',
  'IMAGE_API_KEY',
  'IMAGE_PRICE_USD',
  'OPENAI_BASE_URL',
  'OPENAI_API_KEY',
  'OPENROUTER_BASE_URL',
  'OPENROUTER_API_KEY',
  'AI_BASE_URL',
  'FAL_BASE_URL',
  'FAL_KEY',
  'GEMINI_BASE_URL',
  'GEMINI_API_KEY',
  'FASHN_BASE_URL',
  'FASHN_API_KEY',
  'ANTHROPIC_BASE_URL',
  'ANTHROPIC_API_KEY',
  'DRESSER_MONTHLY_BUDGET_USD',
];
const keys = (...k: ('FAL_KEY' | 'GEMINI_API_KEY' | 'FASHN_API_KEY')[]) => {
  for (const v of ['FAL_KEY', 'GEMINI_API_KEY', 'FASHN_API_KEY'] as const) {
    if (k.includes(v)) {
      process.env[v] = 'fake';
    } else {
      delete process.env[v];
    }
  }
};
const start = async (db: string) => {
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { images } = await import('../../../server/modules/pictures/pictures.routes.ts');
  r = await build({ db, dir, quiet: true, modules: [core, images] });
};
const call = async (method: any, url: string, body?: unknown, c = cookie) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(c && { cookie: c }) },
    ...(body !== undefined && { payload: body as any }),
  });
  let j: any = null;
  try {
    j = x.json();
  } catch {
    /* a picture */
  }
  return { status: x.statusCode, body: j, headers: x.headers };
};
const state = async () => (await call('GET', '/api/state')).body as State;
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  for (const v of VARS) {
    delete process.env[v];
  }
  f = await startFakePictures();
  Object.assign(process.env, f.env);
  keys('FAL_KEY');
  await start(join(dir, 'dresser.db'));
  cookie = await signIn(r);
  r.jobs.start();
});
afterEach(async () => {
  await r.app.close();
  await r.jobs.stop();
  await f.close();
  await claude?.close();
  claude = undefined;
  for (const v of VARS) {
    delete process.env[v];
  }
  rmSync(dir, { recursive: true, force: true });
});
const add = async (type: Item['type'], look: Look = {}, more: Partial<Item> = {}) => {
  const cut = await r.media.save(await shirt({ noise: 6, shade: 0.08, ...look }), 'cut');
  const front = await r.media.save(await shirt({ ground: '#b9b2a4', ...look }), 'photo');
  const it = {
    id: r.store.all('item').length + type,
    type,
    name: type,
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
    photos: { front: front.id, cut: cut.id },
    src: {},
    created: 1,
    updated: 1,
    ...more,
  } as Item;
  r.store.change(() => r.store.put('item', it));
  return it;
};
const upload = (
  buf: Buffer,
  kind = 'front',
  extra: Record<string, string> = {},
  url = '/api/body/photos',
) => {
  const b = '----x';
  const part = (n: string, v: string) =>
    `--${b}\r\ncontent-disposition: form-data; name="${n}"\r\n\r\n${v}\r\n`;
  const payload = Buffer.concat([
    Buffer.from(
      [part('kind', kind), ...Object.entries(extra).map(([k, v]) => part(k, v))].join('') +
        `--${b}\r\ncontent-disposition: form-data; name="file"; filename="a.jpg"\r\ncontent-type: image/jpeg\r\n\r\n`,
    ),
    buf,
    Buffer.from(`\r\n--${b}--\r\n`),
  ]);
  return r.app.inject({
    method: 'POST',
    url,
    headers: { cookie, 'x-dresser': '1', 'content-type': `multipart/form-data; boundary=${b}` },
    payload,
  });
};
const me = async () => {
  r.store.change(() =>
    r.store.setSettings({ adultConfirmed: true, body: { height: 180, chest: 98, waist: 82 } }),
  );
  const x = await upload(await figure());
  expect(x.statusCode, x.body).toBe(200);
  return x.json().data.id as string;
};
const flat = async (it: Item) => {
  const x = await call('POST', `/api/items/${it.id}/flatlay`);
  expect(x.status, JSON.stringify(x.body)).toBe(200);
  await r.jobs.idle();
  return r.store.all('flatlay').find(l => l.itemId === it.id) as FlatLay;
};
const wear = async (ids: string[]) => {
  const x = await call('POST', '/api/tryon', { ids });
  expect(x.status, JSON.stringify(x.body)).toBe(200);
  await r.jobs.idle();
  return r.store.get('tryon', x.body.data.id) as TryOn;
};
const queued = () =>
  r.store.db.$client.prepare("update jobs set run_at=1 where state='queued'").run();

test('a faithful product picture is shown at once, and the photo stays and can come back', async () => {
  const tee = await add('tee');

  const flatLay = await flat(tee);

  const [made] = flatLay.candidates;
  expect(flatLay).toMatchObject({ state: 'ready', candidates: [{ score: expect.any(Number) }] });
  expect(made.score).toBeGreaterThan(0.9);
  expect(r.store.get('item', tee.id)!.photos).toEqual({
    ...tee.photos,
    flat: made.media,
    shown: 'flat',
  });
  const picture = await sharp(await r.media.read(made.media)).metadata();
  expect([picture.width, picture.height, picture.hasAlpha]).toEqual([1000, 1200, true]);
  const kept = await call('POST', `/api/flatlays/${flatLay.id}/choose`, { media: null });
  expect(kept.body.data.photos).toEqual({ ...tee.photos, shown: 'front' });
});
test('one picture is ordered, in private, and counted', async () => {
  const flatLay = await flat(await add('tee'));

  expect(f.orders).toHaveLength(1);
  const [order] = f.orders;
  expect(order.model).toBe('bytedance/seedream/v5/flash/edit');
  expect(order.headers['x-fal-store-io']).toBe('0');
  expect(JSON.stringify(order.body)).not.toMatch(/https?:/);
  expect(flatLay.cost).toBeCloseTo(0.027);
  expect(r.store.spent(0)).toBeCloseTo(0.027);
});
/** Claude looks at both pictures and answers with these, one after the other; the last one stays. */
const judgedAs = async (...answers: { differences: object[]; overall: string }[]) => {
  claude = await startFakeAI({
    judge: () => (answers.length > 1 ? answers.shift() : answers[0]),
  });
  process.env.ANTHROPIC_BASE_URL = claude.url;
  process.env.ANTHROPIC_API_KEY = 'fake';
};
const SAME = { differences: [], overall: 'same' };
const NO_POCKET = {
  differences: [{ what: 'The chest pocket is missing.', weight: 'big' }],
  overall: 'different',
};
const LOST_BUTTON = {
  differences: [{ what: 'One button is missing', weight: 'big' }],
  overall: 'close',
};

test('a doubtful picture is only offered, and choosing it can be undone', async () => {
  await judgedAs(LOST_BUTTON);
  const tee = await add('tee');

  const { id, candidates } = await flat(tee);

  expect((await state()).items[0].photos).toEqual(tee.photos);
  const choose = (media: string) => call('POST', `/api/flatlays/${id}/choose`, { media });
  expect((await choose('mother')).status).toBe(404);
  const chosen = await choose(candidates[0].media);
  expect(chosen.body.data.photos).toMatchObject({ flat: candidates[0].media, shown: 'flat' });
  expect(r.store.all('flatlay')).toHaveLength(0);
  await call('POST', '/api/undo/' + chosen.body.undo);
  expect(r.store.get('item', tee.id)!.photos).toEqual(tee.photos);
});
test('a new picture does not push out the one that is shown', async () => {
  const tee = await add('tee');
  const shown = (await flat(tee)).candidates[0].media;

  const [another] = (await flat(tee)).candidates;

  expect(another.media).not.toBe(shown);
  expect(r.store.get('item', tee.id)!.photos.flat).toBe(shown);
});
test('close-up and back go along with the photo', async () => {
  await judgedAs(SAME);
  const tee = await add('tee');
  const { cut, front } = tee.photos;
  r.store.change(() =>
    r.store.put('item', { ...tee, photos: { ...tee.photos, texture: cut, back: front } }),
  );

  await flat(tee);

  expect(f.orders[0].images).toHaveLength(3);
  expect(f.orders[0].prompt).toMatch(/Picture 2 is a close-up.*Picture 3 shows its back/);
});
test('a picture that lost a pocket is drawn once more, with the mistake named', async () => {
  await judgedAs(NO_POCKET, SAME);

  const flatLay = await flat(await add('tee'));

  expect(f.orders).toHaveLength(2);
  expect(f.orders[1].prompt).toContain('The chest pocket is missing');
  expect(flatLay.candidates).toHaveLength(1);
  expect(flatLay.candidates[0]).toMatchObject({ score: 1 });
});
test('when the better one has to wait, the first pictures are not judged or ordered again', async () => {
  let looks = 0;
  claude = await startFakeAI({
    judge: () => {
      looks++;
      return looks <= 1 ? NO_POCKET : SAME;
    },
  });
  process.env.ANTHROPIC_BASE_URL = claude.url;
  process.env.ANTHROPIC_API_KEY = 'fake';
  const drawShirt = f.draw;
  f.draw = async (...order) => {
    if (f.orders.length === 1 && !f.odd.length) {
      f.odd.push({ status: 503 }); // the service is busy when the better one is ordered
    }
    return drawShirt(...order);
  };
  const tee = await add('tee');

  await call('POST', `/api/items/${tee.id}/flatlay`);
  await expect.poll(() => r.store.all('flatlay')[0].step, { timeout: 30000 }).toMatch(/^Busy/);
  queued();
  await r.jobs.idle();

  const [flatLay] = r.store.all('flatlay');
  expect(flatLay).toMatchObject({ state: 'ready', candidates: [{ score: 1 }] });
  expect(looks).toBe(2);
  expect(f.orders).toHaveLength(2);
}, 40000);
test('a better one that was paid for and lost is not ordered again', async () => {
  await judgedAs(LOST_BUTTON);
  const drawShirt = f.draw;
  f.draw = async (...order) => {
    f.odd.push('cut'); // the line breaks when the next one is ordered
    return drawShirt(...order);
  };

  const flatLay = await flat(await add('tee'));

  expect(flatLay).toMatchObject({ state: 'ready', candidates: [{ score: 0.5 }] });
  expect(f.orders).toHaveLength(2);
}, 40000);
test('a better one that was ordered before a restart is collected, not judged away', async () => {
  let looks = 0;
  claude = await startFakeAI({ judge: () => (looks++ < 1 ? NO_POCKET : SAME) });
  process.env.ANTHROPIC_BASE_URL = claude.url;
  process.env.ANTHROPIC_API_KEY = 'fake';
  const drawShirt = f.draw;
  f.draw = async (...order) => {
    f.polls = 1e9; // the next order stays waiting
    return drawShirt(...order);
  };
  const tee = await add('tee');
  await call('POST', `/api/items/${tee.id}/flatlay`);
  await expect
    .poll(() => r.store.all('flatlay')[0].calls?.find(c => c.key === 'again0')?.state, {
      timeout: 30000,
    })
    .toBe('sent');

  r.store.db.$client.prepare("update jobs set state='running'").run();
  await r.app.close();
  const old = r;
  f.polls = 0;
  f.draw = drawShirt;
  for (const order of f.orders) {
    order.polls = 0;
  }
  await start(join(dir, 'dresser.db'));
  r.jobs.start();
  await r.jobs.idle();
  await old.jobs.stop();

  const [flatLay] = r.store.all('flatlay');
  expect(flatLay).toMatchObject({ state: 'ready', candidates: [{ score: 1 }] });
  expect(looks).toBe(2);
  expect(f.orders).toHaveLength(2);
  expect(flatLay.cost).toBeCloseTo(0.054); // two pictures, each paid once
}, 60000);
test('a garment with a shop picture is never redrawn', async () => {
  const tee = await add('tee');
  const shop = tee.photos.front;
  r.store.change(() => r.store.put('item', { ...tee, photos: { ...tee.photos, shop } }));

  const asked = await call('POST', `/api/items/${tee.id}/flatlay`);
  r.jobs.add('flatlay', { itemId: tee.id }); // as when it is asked for by another part of the app
  await r.jobs.idle();

  expect(asked.status).toBe(409);
  expect(f.orders).toHaveLength(0);
  expect(r.store.all('flatlay')).toHaveLength(0);
});
test('a garment the shop only shows on a model can still be drawn from your photo', async () => {
  const tee = await add('tee');
  const shop = tee.photos.front;
  const photos = { ...tee.photos, shop, worn: 'done' as const };
  r.store.change(() => r.store.put('item', { ...tee, photos }));

  expect((await flat(tee)).state).toBe('ready');
});
test('no product picture is ordered by itself until that is switched on', async () => {
  const tee = await add('tee');

  drawIfNeeded(r, tee);
  await r.jobs.idle();

  expect(f.orders).toHaveLength(0);
  expect(r.store.all('flatlay')).toHaveLength(0);
});
test('once switched on, a new garment gets its product picture by itself', async () => {
  const tee = await add('tee');
  r.store.change(() => r.store.setSettings({ flatAuto: true }));

  drawIfNeeded(r, tee);
  await r.jobs.idle();

  expect(f.orders).toHaveLength(1);
  expect(r.store.get('item', tee.id)!.photos.shown).toBe('flat');
});
test('good pictures are not drawn again', async () => {
  await judgedAs(SAME);

  const flatLay = await flat(await add('tee'));

  expect(f.orders).toHaveLength(1);
  expect(flatLay.candidates).toHaveLength(1);
});
test('when every picture is a different garment, none is offered and the reason is given', async () => {
  await judgedAs(NO_POCKET);

  const flatLay = await flat(await add('tee'));

  expect(f.orders).toHaveLength(2);
  expect(flatLay.state).toBe('failed');
  expect(flatLay.candidates).toHaveLength(0);
  expect(flatLay.error).toContain('The chest pocket is missing');
});
test('a refused second try does not lose the first pictures', async () => {
  await judgedAs(LOST_BUTTON);
  const drawShirt = f.draw;
  f.draw = async (...order) => {
    f.odd.push('content'); // the next order is turned down
    return drawShirt(...order);
  };

  const flatLay = await flat(await add('tee'));

  expect(flatLay.state).toBe('ready');
  expect(flatLay.candidates.length).toBeGreaterThanOrEqual(1);
});
test('pictures of a different garment are never offered', async () => {
  f.draw = async () => shirt({ fill: '#b01c2e', ground: '#f3f3f1', w: 0.7 });
  const l = await flat(await add('tee'));
  expect(l.state).toBe('failed');
  expect(l.candidates).toHaveLength(0);
  expect(l.error).toMatch(/close enough.*(colour|narrower)/);
  expect(
    r.store.db.$client.prepare("select count(*) n from media where kind='flat'").get(),
  ).toEqual({ n: 0 });
});
test('a restart picks up the same order and pays once', async () => {
  f.polls = 1e9;
  const it = await add('tee');
  await call('POST', `/api/items/${it.id}/flatlay`);
  await expect
    .poll(() => r.store.all('flatlay')[0]?.calls?.[0]?.state, { timeout: 30000 })
    .toBe('sent');
  r.store.db.$client.prepare("update jobs set state='running'").run();
  const saved = r.store.all('flatlay')[0];
  await r.app.close();
  const old = r;
  f.polls = 0;
  await start(join(dir, 'dresser.db'));
  r.jobs.start();
  await r.jobs.idle();
  await old.jobs.stop();
  const l = r.store.get('flatlay', saved.id)!;
  expect(l.state).toBe('ready');
  expect(f.orders).toHaveLength(1);
  expect(r.store.spent(0)).toBeCloseTo(0.027);
  // finished, but the server stopped before the queue knew: nothing is ordered again
  r.store.db.$client.prepare("update jobs set state='queued', tries=1, run_at=1").run();
  await r.jobs.idle();
  expect(f.orders).toHaveLength(1);
  expect(r.store.all('flatlay')).toHaveLength(1);
}, 30000);
test('an order that broke off half way is counted and not sent twice', async () => {
  f.odd.push('cut');
  const l = await flat(await add('tee'));
  expect(l.state).toBe('failed');
  expect(l.error).toMatch(/not ordered again/);
  expect(l.error).not.toMatch(/fal|pay/i);
  expect(f.orders).toHaveLength(1);
  expect(r.store.spent(0)).toBeCloseTo(0.027);
});
test('an order that can no longer be collected counts as paid', async () => {
  const it = await add('tee');
  process.env.FAL_KEY = 'bad';
  r.store.change(() =>
    r.store.put('flatlay', {
      id: 'f1',
      itemId: it.id,
      state: 'working',
      candidates: [],
      created: Date.now(),
      calls: [
        {
          key: 'flat0',
          model: 'bytedance/seedream/v5/flash/edit',
          at: Date.now(),
          state: 'sent',
          id: 'fal-9',
        },
      ],
    }),
  );
  r.jobs.add('flatlay', { itemId: it.id });
  await r.jobs.idle();
  expect(r.store.get('flatlay', 'f1')).toMatchObject({
    state: 'failed',
    error: 'Not available right now.',
  });
  expect(r.store.spent(0)).toBeCloseTo(0.027);
  expect(f.orders).toHaveLength(0);
});
test('refusals are explained and not charged, a busy service is tried again', async () => {
  const it = await add('tee');
  f.odd.push('content');
  expect((await flat(it)).error).toMatch(/was turned down/);
  f.odd.push({ status: 402, body: { detail: 'Exhausted balance.' } });
  expect((await flat(it)).error).toBe('Not available right now.');
  expect(r.store.spent(0)).toBe(0);
  f.odd.push({ status: 503 });
  await call('POST', `/api/items/${it.id}/flatlay`);
  await expect.poll(() => r.store.all('flatlay')[0].step, { timeout: 30000 }).toMatch(/^Busy/);
  queued();
  (r.jobs as any).add('noop');
  await expect.poll(() => r.store.all('flatlay')[0].state, { timeout: 45000 }).toBe('ready');
  f.odd.push('broken');
  await call('POST', `/api/items/${it.id}/flatlay`);
  await expect.poll(() => r.store.all('flatlay')[0].step, { timeout: 30000 }).toMatch(/^Busy/);
  queued();
  (r.jobs as any).add('noop');
  await expect.poll(() => r.store.all('flatlay')[0].state, { timeout: 45000 }).toBe('ready');
  expect(r.store.spent(0)).toBeCloseTo(0.054);
}, 60000);
test('no key, no photo or no budget is said before anything is ordered', async () => {
  const it = await add('tee');
  const bare = await add('tee', {}, { photos: {} });
  expect((await call('POST', `/api/items/${bare.id}/flatlay`)).body.code).toBe('no_picture');
  process.env.DRESSER_MONTHLY_BUDGET_USD = '0.01';
  expect((await call('POST', `/api/items/${it.id}/flatlay`)).body.code).toBe('budget');
  keys();
  expect((await call('POST', `/api/items/${it.id}/flatlay`)).body.code).toBe('no_images');
  r.store.change(() => r.store.put('item', it));
  expect((await state()).can).toEqual({
    read: false,
    search: false,
    pictures: false,
    tryon: false,
    hear: false,
  });
  expect(f.orders).toHaveLength(0);
});
test('throwing a running job away cancels it at the service', async () => {
  f.polls = 1e9;
  const it = await add('tee');
  const x = await call('POST', `/api/items/${it.id}/flatlay`);
  expect((await call('POST', `/api/items/${it.id}/flatlay`)).body.data.id).toBe(x.body.data.id);
  await expect.poll(() => f.orders.length, { timeout: 30000 }).toBe(1);
  await call('DELETE', '/api/flatlays/' + x.body.data.id);
  await r.jobs.idle();
  expect(f.orders[0].cancelled).toBe(true);
  expect(r.store.spent(0)).toBe(0);
  expect(r.store.all('flatlay')).toHaveLength(0);
});
test.each([
  ['GEMINI_API_KEY', 'gemini-nano-banana-3', 0.03],
  ['FASHN_API_KEY', 'edit', 0.06],
] as const)('flat lays work with only %s', async (k, model, least) => {
  keys(k);
  const l = await flat(await add('tee'));
  expect(l.state, l.error).toBe('ready');
  expect(l.candidates[0].score).toBeGreaterThan(0.9);
  expect(f.orders).toHaveLength(1);
  expect(f.orders[0].model).toBe(model);
  expect(l.cost).toBeGreaterThan(least);
});

test('try-on asks for confirmation first, and refuses what it should', async () => {
  const tee = await add('tee');
  expect((await call('POST', '/api/tryon', { ids: [tee.id] })).body).toMatchObject({
    code: 'confirm_adult',
  });
  expect((await upload(await figure())).json().code).toBe('confirm_adult');
  r.store.change(() => r.store.setSettings({ adultConfirmed: true }));
  expect((await call('POST', '/api/tryon', { ids: [tee.id] })).body.code).toBe('no_photo');
  const dark = await upload(
    await sharp(await figure())
      .modulate({ brightness: 0.15 })
      .jpeg()
      .toBuffer(),
  );
  expect(dark.statusCode).toBe(422);
  expect(dark.json().error).toMatch(/dark/);
  expect(
    (
      await upload(
        await sharp(await figure())
          .modulate({ brightness: 0.15 })
          .jpeg()
          .toBuffer(),
        'front',
        { anyway: '1' },
      )
    ).statusCode,
  ).toBe(200);
  await me();
  expect((await state()).bodyPhotos).toHaveLength(1);
  const no = async (it: Item) => (await call('POST', '/api/tryon', { ids: [it.id] })).body.code;
  expect(await no(await add('swimwear'))).toBe('not_tried');
  expect(await no(await add('tee', {}, { name: 'Lace bralette' }))).toBe('not_tried');
  expect(await no(await add('tee', {}, { photos: {}, art: { type: 'tee', color: '#fff' } }))).toBe(
    'no_picture',
  );
  expect(
    (await call('POST', '/api/tryon', { ids: [(await add('jeans')).id, (await add('chinos')).id] }))
      .body.code,
  ).toBe('clash');
  expect((await call('POST', '/api/tryon', { ids: [] })).status).toBe(400);
  expect(f.orders).toHaveLength(0);
});
test('one garment goes to a try-on model, and the result says what changed besides the clothes', async () => {
  const photo = await me();
  const t = await wear([(await add('tee')).id]);
  expect(t.state, t.error).toBe('ready');
  expect(t).toMatchObject({ photo, model: 'fal:fal-ai/fashn/tryon/v1.6', cost: 0.075 });
  expect(t.checks!.map(c => [c.name, c.ok])).toEqual([
    ['Colour', true],
    ['Face', true],
    ['Background', true],
    ['Body', true],
  ]);
  expect(f.orders[0].body).toMatchObject({ category: 'tops', garment_photo_type: 'flat-lay' });
  f.draw = async () =>
    sharp(await figure({ face: 'b', wall: '#7f9db5', top: '#2f4a78' }))
      .png()
      .toBuffer();
  const u = await wear([(await add('tee')).id]);
  expect(u.checks!.filter(c => !c.ok).map(c => c.name)).toEqual(
    expect.arrayContaining(['Face', 'Background']),
  );
  expect((await call('PATCH', '/api/tryon/' + t.id, { keep: true })).body.data.keep).toBe(true);
  const d = await call('DELETE', '/api/tryon/' + t.id);
  expect(r.store.get('tryon', t.id)).toBeUndefined();
  await call('POST', '/api/undo/' + d.body.undo);
  expect(r.store.get('tryon', t.id)!.keep).toBe(true);
});
test('an outfit goes in layers, inside out, with the calculated fit in words', async () => {
  keys('GEMINI_API_KEY');
  await me();
  expect(
    (
      await upload(
        await sharp(await figure())
          .extract({ left: 200, top: 40, width: 500, height: 500 })
          .resize(900)
          .jpeg()
          .toBuffer(),
        'face',
      )
    ).statusCode,
  ).toBe(200);
  const coat = await add(
    'coat',
    { fill: '#55483a' },
    { colour: 'Brown', hex: '#55483a', fit: { chest: 56, length: 95 } },
  );
  const tee = await add('tee');
  const jeans = await add('jeans', { sleeves: false });
  const shoes = await add('sneaker', { w: 0.5 });
  const t = await wear([coat.id, shoes.id, tee.id, jeans.id]);
  expect(t.state, t.error).toBe('ready');
  expect(t.ids).toEqual([jeans.id, tee.id, coat.id, shoes.id]);
  const o = f.orders[0];
  expect(o.images).toHaveLength(6);
  expect(o.prompt).toMatch(
    /navy jeans \(picture 2\), navy t-shirt \(picture 3\), brown coat \(picture 4\), navy trainers \(picture 5\)/i,
  );
  expect(o.prompt).toMatch(/hem ends mid-thigh, 14 cm looser than the chest/);
  expect(o.prompt).toMatch(/worn open/);
  expect(o.prompt).toMatch(/Picture 6 is a close-up of the same person/);
  expect(o.body.response_format).toMatchObject({ aspect_ratio: '9:16', image_size: '2K' });
});
const addFace = async () => {
  const face = await sharp(await figure())
    .extract({ left: 200, top: 40, width: 500, height: 500 })
    .resize(900)
    .jpeg()
    .toBuffer();
  expect((await upload(face, 'face')).statusCode).toBe(200);
};
const makeStudio = async (pose?: string) => {
  const x = await call('POST', '/api/body/studio', { pose });
  expect(x.status, JSON.stringify(x.body)).toBe(200);
  await r.jobs.idle();
  return r.store.get('tryon', x.body.data.id) as TryOn;
};
test('a studio photo is made from the front and the face, and try-ons start from it once it is chosen', async () => {
  keys('GEMINI_API_KEY');
  const front = await me();
  await addFace();

  const made = await makeStudio('walking');

  expect(made).toMatchObject({ state: 'ready', ids: [], photo: front });
  expect(made.cost).toBeGreaterThan(0);
  expect(f.orders[0].images).toHaveLength(2);
  expect(f.orders[0].prompt).toMatch(/fashion photo.*Picture 2 is a close-up/);
  expect(f.orders[0].prompt).toMatch(/Pose: walking/);
  const tee = await add('tee');
  expect((await wear([tee.id])).photo).toBe(front);

  const chosen = await call('POST', `/api/body/studio/${made.id}/choose`, {});

  expect(chosen.body.data).toMatchObject({ id: made.media, kind: 'studio' });
  expect((await wear([tee.id])).photo).toBe(made.media);

  // the order can go, the picture in use stays
  await call('DELETE', '/api/tryon/' + made.id);
  await tidyPictures(r, Date.now() + 60 * 60_000);
  expect(await r.media.exists(made.media!)).toBe(true);
});
test('only one studio photo is in use, and it is never made without a face', async () => {
  keys('GEMINI_API_KEY');
  await me();
  expect((await call('POST', '/api/body/studio', {})).body.code).toBe('no_face');
  await addFace();
  const [one, other] = [await makeStudio(), await makeStudio()];

  await call('POST', `/api/body/studio/${one.id}/choose`, {});
  await call('POST', `/api/body/studio/${other.id}/choose`, {});

  const inUse = r.store.all('bodyphoto').filter(({ kind }) => kind === 'studio');
  expect(inUse.map(({ id }) => id)).toEqual([other.media]);
  const tryOn = await wear([(await add('tee')).id]);
  expect((await call('POST', `/api/body/studio/${tryOn.id}/choose`, {})).status).toBe(409);
});
test('an own close-up of the cloth goes along, after the clothes and before the face', async () => {
  keys('GEMINI_API_KEY');
  await me();
  await addFace();
  const tee = await add('tee', {}, { name: 'Oversized T-shirt' });
  r.store.change(() =>
    r.store.put('item', { ...tee, photos: { ...tee.photos, texture: tee.photos.front } }),
  );

  const tryOn = await wear([tee.id]);

  expect(tryOn.state, tryOn.error).toBe('ready');
  const [{ images, prompt }] = f.orders;
  expect(images).toHaveLength(4);
  expect(prompt).toMatch(/oversized navy t-shirt \(picture 2\)/i);
  expect(prompt).toMatch(/Picture 3 is a close-up of the cloth/);
  expect(prompt).toMatch(/Picture 4 is a close-up of the same person/);
});
test('FASHN gets an outfit as one picture, fal gets it as many, and shoes never go to the clothes-only model', async () => {
  await me();
  const a = await add('tee');
  const b = await add('jeans', { sleeves: false });
  const s = await add('boot');
  keys('FASHN_API_KEY');
  const t = await wear([a.id, b.id]);
  expect(t.state, t.error).toBe('ready');
  expect(f.orders[0]).toMatchObject({ service: 'fashn', model: 'tryon-max' });
  expect(f.orders[0].images).toHaveLength(2);
  expect(f.orders[0].prompt).toMatch(/whole outfit/);
  keys('FAL_KEY');
  await wear([a.id, b.id]);
  expect(f.orders[1]).toMatchObject({ model: 'google/nano-banana-3/edit' });
  expect(f.orders[1].images).toHaveLength(3);
  await wear([s.id]);
  expect(f.orders[2].model).toBe('google/nano-banana-3/edit');
  pick('fal', 'alibaba/qwen-image-2.1/edit');
  await wear([a.id, b.id]);
  expect(f.orders[3].model).toBe('alibaba/qwen-image-2.1/edit');
});
test('pictures of the person are private and really go after deletion', async () => {
  const photo = await me();
  const p = await call('POST', '/api/tablets/code');
  const t = await call('POST', '/api/tablets/pair', { code: p.body.code, name: 'Hall' }, '');
  const tablet = String(t.headers['set-cookie']).split(';')[0];
  expect((await call('GET', '/media/' + photo)).status).toBe(200);
  expect((await call('GET', '/media/' + photo, undefined, tablet)).status).toBe(403);
  expect((await call('GET', '/media/' + photo, undefined, '')).status).toBe(401);
  await call('DELETE', '/api/body/photos/' + photo);
  const tidy = (now?: number) => tidyPictures(r, now);
  await tidy();
  expect(await r.media.exists(photo)).toBe(true);
  await tidy(Date.now() + 25 * 6e4);
  expect(await r.media.exists(photo)).toBe(false);
});
const pick = (provider: string, model = '') =>
  Object.assign(process.env, { IMAGE_PROVIDER: provider, IMAGE_MODEL: model });
test('OpenAI makes flat lays and try-ons, from several pictures at once, and its bill is what counts', async () => {
  keys();
  process.env.OPENAI_API_KEY = 'fake';
  const it = await add('tee');
  const l = await flat(it);
  expect(l.state, l.error).toBe('ready');
  expect(l.candidates[0].score).toBeGreaterThan(0.9);
  expect(f.orders).toHaveLength(1);
  expect(f.orders[0]).toMatchObject({
    service: 'openai',
    model: 'gpt-image-2.5-sunburst',
    n: 1,
    body: { size: '1024x1232', quality: 'medium' },
  });
  expect(l.cost).toBeCloseTo((400 * 5 + 1000 * 8 + 600 * 30) / 1e6, 5);
  expect(r.store.spent(0)).toBeCloseTo(l.cost!, 5);
  const s = await state();
  expect(s.can).toEqual({ read: true, search: true, pictures: true, tryon: true, hear: true });
  expect(JSON.stringify(s), 'screens never hear who made it or what it cost').not.toMatch(
    /openai|gpt-|"cost"|"calls"|"model"/i,
  );
  await me();
  const t = await wear([it.id, (await add('jeans', { sleeves: false })).id]);
  expect(t.state, t.error).toBe('ready');
  expect(t.model).toBe('openai:gpt-image-2.5-sunburst');
  expect(f.orders[1].images).toHaveLength(3);
  expect(f.orders[1].body.quality).toBe('high');
  const [w, h] = f.orders[1].body.size.split('x').map(Number);
  expect(w / h).toBeLessThan(0.7);
});
test('OpenAI: a refusal is explained and free, a wish for a verified account too, and a broken line is never ordered twice', async () => {
  keys();
  process.env.OPENAI_API_KEY = 'fake';
  const it = await add('tee');
  f.odd.push('content');
  expect((await flat(it)).error).toMatch(/was turned down/);
  f.odd.push({
    status: 403,
    body: { error: { code: 'x', message: 'Your organization must be verified to use the model' } },
  });
  expect((await flat(it)).error).toBe('Not available right now.');
  expect(r.store.spent(0)).toBe(0);
  f.odd.push('cut');
  expect((await flat(it)).error).toMatch(/not ordered again/);
  expect(f.orders).toHaveLength(1);
  expect(r.store.spent(0)).toBeGreaterThan(0.05);
  f.odd.push({ status: 504 });
  expect((await flat(it)).error).toMatch(/not ordered again/);
  expect(f.orders).toHaveLength(1);
  process.env.OPENAI_API_KEY = 'bad';
  expect((await flat(it)).error).toBe('Not available right now.');
});
test("a model Komoda does not know works at OpenRouter and at an address of one's own; its price is given or guessed high", async () => {
  keys();
  process.env.OPENROUTER_API_KEY = 'fake';
  const it = await add('tee');
  pick('openrouter', 'maker/new-model');
  const l = await flat(it);
  expect(l.state, l.error).toBe('ready');
  expect(f.orders).toHaveLength(1);
  expect(f.orders[0]).toMatchObject({
    service: 'openrouter',
    model: 'maker/new-model',
    body: { aspect_ratio: '4:5' },
  });
  expect(l.cost).toBeCloseTo(0.0432);
  delete process.env.OPENROUTER_API_KEY;
  pick('other', 'my-model');
  Object.assign(process.env, { IMAGE_BASE_URL: f.url + '/other/v1', IMAGE_PRICE_USD: '.01' });
  const o = await flat(it);
  expect(o.state, o.error).toBe('ready');
  expect(f.orders[1]).toMatchObject({
    service: 'other',
    model: 'my-model',
    body: { size: '1024x1024' },
  });
  expect(o.cost).toBeCloseTo(0.01);
});
test('a named service is the only one used, its best model for each job; names in old orders still count', async () => {
  const { choose, modelOf } = await import('../../../server/ai/picture-models.ts');
  const of = (...u: ('flat' | 'one' | 'outfit')[]) => u.map(x => choose(x)?.id);
  keys('FAL_KEY', 'GEMINI_API_KEY', 'FASHN_API_KEY');
  process.env.OPENAI_API_KEY = 'fake';
  expect(of('flat', 'one', 'outfit')).toEqual([
    'fal:bytedance/seedream/v5/flash/edit',
    'fashn:tryon-max',
    'openai:gpt-image-2.5-sunburst',
  ]);
  pick('openai');
  expect(new Set(of('flat', 'one', 'outfit'))).toEqual(new Set(['openai:gpt-image-2.5-sunburst']));
  pick('fashn');
  expect(of('flat', 'one', 'outfit')).toEqual(['fashn:edit', 'fashn:tryon-max', 'fashn:tryon-max']);
  pick('fal', 'bytedance/seedream/v5/pro/edit');
  expect(of('one', 'outfit'), 'what it cannot do stays with the same service').toEqual([
    'fal:fal-ai/fashn/tryon/v1.6',
    'fal:bytedance/seedream/v5/pro/edit',
  ]);
  expect(
    ['gemini-nano-banana-3', 'google/nano-banana-3/edit', 'fashn/edit'].map(v => modelOf(v)?.id),
  ).toEqual(['gemini:gemini-nano-banana-3', 'fal:google/nano-banana-3/edit', 'fashn:edit']);
  delete process.env.OPENAI_API_KEY;
  pick('openai');
  expect(of('flat', 'one', 'outfit'), 'no photo goes to a service nobody named').toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});

test('the camera screen can have a photo checked before anything is agreed to or kept', async () => {
  const pictures = () =>
    (r.store.db.$client.prepare('select count(*) n from media').get() as { n: number }).n;
  const ask = async (b: Buffer, kind = 'front') =>
    (await upload(b, kind, {}, '/api/body/check')).json();
  const n = pictures();
  expect(await ask(await posed('front'))).toEqual({ data: [] });
  expect(await ask(await posed('front', { size: 0.6 }))).toEqual({ data: ['far'] });
  expect(await ask(await posed(null))).toEqual({ data: ['nobody'] });
  expect((await ask(Buffer.from('no picture'))).code).toBe('bad_image');
  expect(pictures()).toBe(n);
  expect(r.store.all('bodyphoto')).toHaveLength(0);
  expect((await upload(await posed('front'))).json().code, 'keeping one still needs the yes').toBe(
    'confirm_adult',
  );
});
