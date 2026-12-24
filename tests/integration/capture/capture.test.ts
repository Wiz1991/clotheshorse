// The way from photos to the wardrobe, without models or a key: what a fresh install does.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as at } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { join } from '../../../server/modules/capture/join-facts.ts';
import { tidyOldPictures } from '../../../server/modules/capture/unused-pictures.ts';
import type { Draft, Item } from '../../../shared/types.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
const keep = { ...process.env };
const call = async (method: any, url: string, body?: unknown, headers = {}) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }), ...headers },
    ...(body !== undefined && { payload: body as any }),
  });
  return { status: x.statusCode, body: x.json(), headers: x.headers };
};
beforeEach(async () => {
  dir = mkdtempSync(at(tmpdir(), 'dresser-'));
  delete process.env.ANTHROPIC_API_KEY;
  Object.assign(process.env, { MODELS_DIR: at(dir, 'none') });
  cookie = '';
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { capture } = await import('../../../server/modules/capture/capture.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core, capture] });
  cookie = await signIn(r);
  r.jobs.start();
});
afterEach(async () => {
  const { stopCutout } = await import('../../../server/modules/capture/cutout.ts');
  stopCutout();
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
  process.env = { ...keep };
});
/** A navy shirt shape on a pale table. */
const photo = (fill = '#26304f') =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100"><rect width="900" height="1100" fill="#d9d5cc"/><path d="M300 200 L600 200 L800 380 L710 470 L640 410 L640 900 L260 900 L260 410 L190 470 L100 380Z" fill="${fill}"/></svg>`,
    ),
  )
    .jpeg()
    .toBuffer();
const save = async (kind = 'front', b?: Buffer) =>
  (await r.media.save(b ?? (await photo()), kind)).id;
const draft = (d: Partial<Draft>) =>
  r.store.change(() =>
    r.store.put('draft', {
      id: 'd1',
      from: 'mail',
      state: 'ready',
      item: {},
      unsure: [],
      created: 1,
      ...d,
    }),
  ).data!;
const form = (b: Buffer, kind: string) => {
  const x = 'boundary7';
  return [
    Buffer.concat([
      Buffer.from(
        `--${x}\r\ncontent-disposition: form-data; name="kind"\r\n\r\n${kind}\r\n--${x}\r\ncontent-disposition: form-data; name="file"; filename="a.jpg"\r\ncontent-type: image/jpeg\r\n\r\n`,
      ),
      b,
      Buffer.from(`\r\n--${x}--\r\n`),
    ]),
    { 'content-type': 'multipart/form-data; boundary=' + x },
  ] as const;
};

test('photos become a draft with a cut-out and a colour, and then an item', async () => {
  const front = await save();
  const made = await call('POST', '/api/drafts', { photos: { front } });
  expect(made.body.data).toMatchObject({
    from: 'photos',
    state: 'working',
    item: { photos: { front } },
  });
  expect((await call('POST', `/api/drafts/${made.body.data.id}/accept`, {})).status).toBe(409);
  await r.jobs.idle();
  const d = r.store.need('draft', made.body.data.id);
  expect(d.state).toBe('ready');
  expect(d.step).toBeUndefined();
  expect(d.item.colour).toMatch(/navy/i);
  expect(d.unsure).toEqual(expect.arrayContaining(['type', 'name']));
  expect((await sharp(await r.media.read(d.item.photos!.cut!)).metadata()).hasAlpha).toBe(true);
  expect((await call('POST', `/api/drafts/${d.id}/accept`, {})).status).toBe(400);
  const a = await call('POST', `/api/drafts/${d.id}/accept`, {
    item: { type: 'tee', name: 'Plain tee' },
  });
  expect(a.body.data).toMatchObject({
    type: 'tee',
    name: 'Plain tee',
    status: 'ready',
    src: { name: 'you', colour: 'photo' },
    photos: { front },
  });
  expect(r.store.get('draft', d.id)).toBeUndefined();
  await call('POST', '/api/undo/' + a.body.undo);
  expect(r.store.get('draft', d.id)).toBeTruthy();
  expect(r.store.all('item')).toHaveLength(0);
});
test('bad requests are refused in plain words', async () => {
  for (const [body, status] of [
    [{ photos: {} }, 400],
    [{ photos: { front: '../../etc' } }, 400],
    [{ photos: { front: 'mabcdefghijk' } }, 404],
  ] as const) {
    expect((await call('POST', '/api/drafts', body)).status).toBe(status);
  }
  for (const u of ['/api/capture/check', '/api/capture/code']) {
    expect((await call('POST', u, ...form(Buffer.from('not a picture'), 'front'))).status).toBe(
      415,
    );
  }
  expect((await call('POST', '/api/drafts/nope/accept', {})).status).toBe(404);
  draft({ item: { type: 'tee', name: 'Tee' } });
  expect((await call('POST', '/api/drafts/d1/accept', { into: 'nope' })).status).toBe(404);
  expect(r.store.get('draft', 'd1')).toBeTruthy();
});
test('a check answers with advice', async () => {
  const good = await call('POST', '/api/capture/check', ...form(await photo(), 'front'));
  const dark = await call(
    'POST',
    '/api/capture/check',
    ...form(
      await sharp(await photo())
        .linear(0.12)
        .jpeg()
        .toBuffer(),
      'front',
    ),
  );
  expect(good.body.data.ok).toBe(true);
  expect(dark.body.data.ok).toBe(false);
  expect(dark.body.data.results.find((x: any) => x.id === 'light')).toMatchObject({ state: 'bad' });
});
test('what the person types stays, and an emptied field is emptied', async () => {
  draft({
    item: { name: 'Tee', brand: 'Zara', type: 'tee', src: { brand: 'guess' } },
    unsure: ['brand', 'size'],
  });
  const p = await call('PATCH', '/api/drafts/d1', { item: { brand: 'Arket', price: 20 } });
  expect(p.body.data).toMatchObject({
    item: { brand: 'Arket', src: { brand: 'you' } },
    unsure: ['size'],
  });
  expect(
    (await call('PATCH', '/api/drafts/d1', { item: { price: null, type: null } })).body.data.item,
  ).not.toHaveProperty('price');
  expect((await call('PATCH', '/api/drafts/d1', { item: { hex: 'red' } })).status).toBe(400);
});
test('joining keeps the better source of every fact', () => {
  const had = {
    name: 'My jumper',
    type: 'knit',
    brand: 'COS',
    colour: 'Navy',
    hex: '#111133',
    size: 'M',
    comp: [{ fibre: 'wool', pct: 100 }],
    price: 90,
    currency: 'GBP',
    photos: { front: 'mfront00', cut: 'mcut0000' },
    tags: ['a'],
    wears: 3,
    src: { name: 'you', colour: 'photo', comp: 'label', price: 'receipt', size: 'guess' },
  } as unknown as Item;
  const got = join(had, {
    name: 'Merino crew neck',
    brand: 'Cos',
    colour: 'Dark navy',
    hex: '#141c30',
    size: 'L',
    comp: [{ fibre: 'polyester', pct: 100 }],
    price: 79,
    currency: 'EUR',
    url: 'https://shop.example/1',
    wears: 0,
    tags: ['b'],
    photos: { front: 'mfront11', shop: 'mshop000' },
    src: {
      name: 'shop',
      brand: 'shop',
      colour: 'shop',
      comp: 'shop',
      price: 'order',
      size: 'order',
    },
  });
  expect(got).toMatchObject({
    name: 'My jumper',
    brand: 'COS',
    colour: 'Dark navy',
    hex: '#141c30',
    size: 'L',
    price: 79,
    currency: 'EUR',
    wears: 3,
    tags: ['a', 'b'],
    url: 'https://shop.example/1',
    src: { name: 'you', colour: 'shop', comp: 'label', price: 'order' },
  });
  expect(got.comp[0].fibre).toBe('wool');
  expect(got.photos).toEqual({
    front: 'mfront00',
    cut: 'mcut0000',
    shop: 'mshop000',
    more: ['mfront11'],
  });
});
test('a new front photo of an item gets a new cut-out, and a label needs a photo', async () => {
  const front = await save();
  const i = (await call('POST', '/api/items', { type: 'tee', name: 'Tee', photos: { front } })).body
    .data as Item;
  expect((await call('POST', `/api/items/${i.id}/cutout`, {})).status).toBe(200);
  await r.jobs.idle();
  const one = r.store.need('item', i.id);
  expect(one.photos.cut).toBeTruthy();
  expect(one.colour).toMatch(/navy/i);
  await call('PATCH', `/api/items/${i.id}`, {
    photos: { front: await save('front', await photo('#8c1c2c')) },
  });
  await call('POST', `/api/items/${i.id}/cutout`, {});
  await r.jobs.idle();
  const two = r.store.need('item', i.id);
  expect(two.photos.cut).not.toBe(one.photos.cut);
  expect(two.colour).not.toBe(one.colour);
  expect((await call('POST', `/api/items/${i.id}/label`, {})).status).toBe(400);
});
test('without the reading data the person is not told to take the photo again', async () => {
  const label = await save('label');
  const i = (await call('POST', '/api/items', { type: 'tee', name: 'Tee' })).body.data as Item;
  const x = await call('POST', `/api/items/${i.id}/label`, { media: label });
  expect(x.status).toBe(409);
  expect(x.body).toEqual({ code: 'no_reader', error: 'Label reading is not installed' });
  expect(r.store.need('item', i.id).photos.label).toBe(label);
  const d = (await call('POST', '/api/drafts', { photos: { label } })).body.data as Draft;
  await r.jobs.idle();
  expect(r.store.need('draft', d.id)).toMatchObject({
    state: 'ready',
    notes: ['Label reading is not installed'],
  });
  // noise has no garment in it: the simple method cannot do it, and the old cut-out stays
  const noise = await sharp({
    create: {
      width: 500,
      height: 600,
      channels: 3,
      background: '#888',
      noise: { type: 'gaussian', mean: 128, sigma: 60 },
    },
  })
    .jpeg()
    .toBuffer();
  const n = (
    await call('POST', '/api/items', {
      type: 'tee',
      name: 'Tee',
      photos: { front: await save('front', noise), cut: label },
    })
  ).body.data as Item;
  const c = await call('POST', `/api/items/${n.id}/cutout`, {});
  expect(c.status).toBe(409);
  expect(c.body.code).toBe('no_cutter');
  expect(r.store.need('item', n.id).photos.cut).toBe(label);
});
test('pictures go when nobody uses them, and only then', async () => {
  const old = Date.now() - 8 * 864e5;
  const [used, worn, waits, back, lost, fresh] = await Promise.all(
    Array.from({ length: 6 }, () => save()),
  );
  r.store.db.$client.prepare('update media set created=? where id<>?').run(old, fresh);
  draft({ item: { photos: { front: used } } });
  r.store.change(() =>
    r.store.addLog({ id: 'w1', at: 1, ids: [], occ: 'smartcasual', photo: worn }),
  );
  r.jobs.add('later', { media: waits }, { at: Date.now() + 1e7 });
  r.store.change(() =>
    r.store.put('draft', {
      id: 'd2',
      from: 'photos',
      state: 'ready',
      item: { photos: { back } },
      unsure: [],
      created: 1,
    }),
  );
  await call('DELETE', '/api/drafts/d2');
  expect(await tidyOldPictures(r)).toBe(1);
  expect([used, worn, waits, back, fresh].every(m => r.media.row(m))).toBe(true);
  expect(r.media.row(lost)).toBeUndefined();
  // when undo has run out, the job that was set for it takes the pictures of the removed draft
  r.store.db.$client.prepare('update undo set at=0').run();
  r.store.db.$client.prepare("update jobs set run_at=0 where kind='media.drop'").run();
  r.jobs.add('media.drop', { ids: [] });
  await r.jobs.idle();
  expect(r.media.row(back)).toBeUndefined();
  expect(r.media.row(used)).toBeTruthy();
});
