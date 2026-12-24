// Socks and underwear are not kept: nothing takes them in, and what is there from before is never seen and never lost.
import { afterEach, beforeEach, expect, it } from 'vitest';
import { items } from '../../../server/core/schema.ts';
import { notClothes, typeOf, unkept } from '../../../server/modules/wardrobe/garment-words.ts';
import { namesUnkept } from '../../../shared/find.ts';
import { NOT_KEPT, TYPES } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { Item, State } from '../../../shared/types.ts';
import { type Rig, rig } from '../../fakes/rig.ts';

let x: Rig;
beforeEach(async () => {
  x = await rig();
});
afterEach(async () => {
  await x.close();
});
const old = (id: string, type: string, o: object = {}) =>
  ({
    id,
    type,
    name: id,
    brand: '',
    colour: 'Black',
    hex: '#222222',
    pattern: 'plain',
    texture: 'jersey',
    size: 'M',
    comp: [],
    tags: [],
    status: 'basket',
    wears: 1,
    total: 3,
    photos: {},
    src: {},
    created: 1,
    updated: 1,
    ...o,
  }) as unknown as Item;
const put = (...l: Item[]) =>
  x.r.store.change(() => {
    for (const i of l) {
      x.r.store.put('item', i);
    }
  });
const rows = () =>
  x.r.store.db
    .select({ id: items.id, type: items.type })
    .from(items)
    .all()
    .map(i => i.id)
    .sort();
const look = async (text: string) => {
  const a = await x.call('POST', '/api/lookup', { text });
  return a.status === 200 ? (await x.drafts()).find(d => d.id === a.body.data.id)! : a;
};

it('knows them by name, in any shop, and nothing else with them', () => {
  for (const n of [
    'Ankle socks 3 pack',
    'Boxer briefs',
    '3-pack trunks',
    'Lace bra',
    '20 den tights',
    'Kurze Socken',
    'Chaussettes en coton',
    'Calzoncillos',
    'Unterhemd',
  ]) {
    expect(unkept(n), n).toBe(true);
    expect(typeOf(n), n).toBeNull();
    expect(notClothes(n), n).toBe(true);
  }
  for (const n of [
    'Swim trunks',
    'Modal pyjamas',
    'Slim fit jeans',
    'Slip dress',
    'Running shorts',
    'Sock boots',
  ]) {
    expect(unkept(n), n).toBe(false);
    expect(typeOf(n), n).toBeTruthy();
  }
  for (const n of ['my black socks', 'boxer shorts', 'underwear', 'new undies']) {
    expect(namesUnkept(n), n).toBe(true);
  }
  for (const n of ['the shorts', 'sock boots', 'black jeans', 'swim shorts', 'it']) {
    expect(namesUnkept(n), n).toBe(false);
  }
  expect(Object.keys(TYPES)).not.toContain('socks');
});
it('what is there from before stays in the database and is seen nowhere', async () => {
  put(old('tee', 'tee'), old('sock', 'socks'), old('brief', 'underwear'));
  x.r.store.change(() => {
    x.r.store.setSettings({ homeSet: ['tee', 'sock'] });
    x.r.store.setKv('day', [
      { id: 'o', at: Date.now(), occ: 'casual', home: true, ids: ['tee', 'sock'], did: {} },
    ]);
    x.r.store.setKv('again', ['sock']);
  });
  const s = await x.state();
  expect(s.items.map(i => i.id)).toEqual(['tee']);
  expect(s.settings.homeSet).toEqual(['tee']);
  expect(s.day[0].ids).toEqual(['tee']);
  expect(s.again).toEqual([]);
  expect(x.r.store.get('item', 'sock')).toBeUndefined();
  expect((await x.call('DELETE', '/api/items/sock')).status).toBe(404);
  expect(rows()).toEqual(['brief', 'sock', 'tee']);
  expect((await x.call('POST', '/api/laundry/start', { load: 'dark' })).body.data).toEqual({
    n: 1,
  });
});
it('those of the sample wardrobe go when it is asked for again, and when it is removed', async () => {
  put(old('s26', 'socks', { sample: true }), old('mine', 'socks'));
  await x.call('POST', '/api/sample');
  expect((await x.state()).items).toHaveLength(sample().items.length);
  expect(rows()).not.toContain('s26');
  expect(rows()).toContain('mine');
  put(old('s27', 'underwear', { sample: true }));
  await x.call('DELETE', '/api/sample');
  expect(rows()).toEqual(['mine']);
});
it('adding some on purpose gets one sentence', async () => {
  expect(
    (await x.call('POST', '/api/items', { name: 'Black socks', type: 'socks' })).body.error,
  ).toBe(NOT_KEPT);
  expect((await look('black cotton socks')) as unknown).toMatchObject({
    status: 422,
    body: { error: NOT_KEPT },
  });
  expect(((await x.state()) as State).drafts).toEqual([]);
  // the text of a shop page
  const page = await look(
    `Cotton ankle socks\nHollin Knit\n£12.00\nColour: Black\nComposition: 80% cotton, 20% nylon\n${'Free delivery over fifty pounds. '.repeat(10)}`,
  );
  expect(page).toMatchObject({ state: 'failed', error: NOT_KEPT });
  // a photo, where only a model can tell
  x.key();
  x.claude.answers.identify = {
    type: 'socks_or_underwear',
    name: 'Socks',
    colour: null,
    hex: null,
    pattern: null,
    texture: null,
    brand: null,
    dressiness: null,
    warmth: null,
    rain: null,
    unsure: [],
  };
  const { identify } = await import('../../../server/modules/capture/identify.ts');
  const sharp = (await import('sharp')).default;
  const m = await x.r.media.save(
    await sharp({ create: { width: 600, height: 800, channels: 3, background: '#444' } })
      .jpeg()
      .toBuffer(),
    'front',
  );
  await expect(
    identify(x.r, {
      id: 'd',
      from: 'photos',
      state: 'working',
      item: { photos: { front: m.id } },
      unsure: [],
      created: 1,
    }),
  ).rejects.toMatchObject({ code: 'not_kept', message: NOT_KEPT });
});
it('a receipt with nothing else says why nothing came of it', async () => {
  await x.call('POST', '/api/receipts', {
    text: ['UNIQLO', '02/11/2026 14:31', 'Ankle socks 3 pack  5.90', 'Total  5.90'].join('\n'),
  });
  expect((await x.drafts())[0]).toMatchObject({ state: 'failed', error: NOT_KEPT });
});
