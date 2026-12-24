// Socks and underwear are not kept: nothing takes them in, and what is there from before is never seen and never lost.
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { items } from '../../../server/core/schema.ts';
import { identify } from '../../../server/modules/capture/identify.ts';
import { notClothes, typeOf, unkept } from '../../../server/modules/wardrobe/garment-words.ts';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import { NOT_KEPT, TYPES } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { GarmentType, Item } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

let dresser: TestDresser;
let ai: FakeAI;
beforeEach(async () => {
  ai = await startFakeAI();
  withEnv({
    DRESSER_ALLOW_PRIVATE_FETCH: 'only',
    ANTHROPIC_BASE_URL: ai.url,
    ANTHROPIC_API_KEY: undefined,
    ANTHROPIC_AUTH_TOKEN: undefined,
    DRESSER_MONTHLY_BUDGET_USD: undefined,
    MODELS_DIR: '/no-models-here',
  });
  dresser = await startDresser({ modules: ['imports', 'capture'], jobs: true });
});
afterEach(async () => {
  await dresser.close();
  await ai.close();
});

/** Something black in the laundry, saved by an earlier version, which still knew socks and underwear. */
const anOldItem = (
  id: string,
  type: GarmentType | 'socks' | 'underwear',
  details: Partial<Item> = {},
): Item =>
  anItem({
    id,
    type: type as GarmentType,
    name: id,
    colour: 'Black',
    hex: '#222222',
    comp: [],
    status: 'basket',
    wears: 1,
    total: 3,
    created: 1,
    updated: 1,
    ...details,
  });

const saveDirectly = (...saved: Item[]) => {
  const { store } = dresser.server;
  store.change(() => {
    for (const item of saved) {
      store.put('item', item);
    }
  });
};

/** What the database holds, also what the app does not show. */
const idsInDatabase = () =>
  dresser.server.store.db
    .select({ id: items.id })
    .from(items)
    .all()
    .map(row => row.id)
    .sort();

const draftsWhenDone = async () => {
  await dresser.jobsDone();
  return (await dresser.state()).drafts;
};

describe('the name', () => {
  it.each([
    'Ankle socks 3 pack',
    'Boxer briefs',
    '3-pack trunks',
    'Lace bra',
    '20 den tights',
    'Kurze Socken',
    'Chaussettes en coton',
    'Calzoncillos',
    'Unterhemd',
  ])('"%s" in a shop is one of them', name => {
    expect(unkept(name)).toBe(true);
    expect(typeOf(name)).toBeNull();
    expect(notClothes(name)).toBe(true);
  });

  it.each([
    'Swim trunks',
    'Modal pyjamas',
    'Slim fit jeans',
    'Slip dress',
    'Running shorts',
    'Sock boots',
  ])('"%s" in a shop is something to keep', name => {
    expect(unkept(name)).toBe(false);
    expect(typeOf(name)).toBeTruthy();
  });

  it.each(['my black socks', 'boxer shorts', 'underwear', 'new undies'])(
    '"%s" is one of them when somebody says it',
    words => {
      expect(namesUnkept(words)).toBe(true);
    },
  );

  it.each(['the shorts', 'sock boots', 'black jeans', 'swim shorts', 'it'])(
    '"%s" is something else when somebody says it',
    words => {
      expect(namesUnkept(words)).toBe(false);
    },
  );

  it('is not among the kinds of garments', () => {
    expect(Object.keys(TYPES)).not.toContain('socks');
  });
});

describe('what is there from before', () => {
  beforeEach(() => {
    saveDirectly(
      anOldItem('tee', 'tee'),
      anOldItem('sock', 'socks'),
      anOldItem('brief', 'underwear'),
    );
  });

  it('is seen nowhere', async () => {
    const { store } = dresser.server;
    const ids = ['tee', 'sock'];
    store.change(() => {
      store.setSettings({ homeSet: ids });
      store.setKv('day', [{ id: 'o', at: Date.now(), occ: 'casual', home: true, ids, did: {} }]);
      store.setKv('again', ['sock']);
    });

    const state = await dresser.state();

    expect(state.items.map(item => item.id)).toEqual(['tee']);
    expect(state.settings.homeSet).toEqual(['tee']);
    expect(state.day[0].ids).toEqual(['tee']);
    expect(state.again).toEqual([]);
    expect(store.get('item', 'sock')).toBeUndefined();
  });

  it('stays in the database, and cannot be deleted by accident', async () => {
    const answer = await dresser.delete('/api/items/sock');

    expect(answer.status).toBe(404);
    expect(idsInDatabase()).toEqual(['brief', 'sock', 'tee']);
  });

  it('is not counted in a wash', async () => {
    const wash = await dresser.post('/api/laundry/start', { load: 'dark' });

    expect(wash.body.data).toEqual({ n: 1 });
  });
});

describe('those of the sample wardrobe', () => {
  beforeEach(() => {
    saveDirectly(anOldItem('s26', 'socks', { sample: true }), anOldItem('mine', 'socks'));
  });

  it('go when it is asked for again', async () => {
    await dresser.post('/api/sample');

    expect((await dresser.state()).items).toHaveLength(sample().items.length);
    expect(idsInDatabase()).not.toContain('s26');
    expect(idsInDatabase()).toContain('mine');
  });

  it('go when it is removed', async () => {
    await dresser.post('/api/sample');
    saveDirectly(anOldItem('s27', 'underwear', { sample: true }));

    await dresser.delete('/api/sample');

    expect(idsInDatabase()).toEqual(['mine']);
  });
});

describe('adding some on purpose gets one sentence', () => {
  const lookUp = (text: string) => dresser.post('/api/lookup', { text });

  it('by hand', async () => {
    const answer = await dresser.post('/api/items', { name: 'Black socks', type: 'socks' });

    expect(answer.body.error).toBe(NOT_KEPT);
  });

  it('by a few words', async () => {
    const answer = await lookUp('black cotton socks');

    expect(answer).toMatchObject({ status: 422, body: { error: NOT_KEPT } });
    expect((await dresser.state()).drafts).toEqual([]);
  });

  it('with the text of a shop page', async () => {
    const page = [
      'Cotton ankle socks',
      'Hollin Knit',
      '£12.00',
      'Colour: Black',
      'Composition: 80% cotton, 20% nylon',
      'Free delivery over fifty pounds. '.repeat(10),
    ].join('\n');

    const answer = await lookUp(page);

    expect(answer.status).toBe(200);
    const draft = (await draftsWhenDone()).find(one => one.id === answer.body.data.id);
    expect(draft).toMatchObject({ state: 'failed', error: NOT_KEPT });
  });

  it('with a photo, where only a model can tell', async () => {
    withEnv({ ANTHROPIC_API_KEY: 'fake' });
    ai.answers.identify = {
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
    const photo = await sharp({
      create: { width: 600, height: 800, channels: 3, background: '#444' },
    })
      .jpeg()
      .toBuffer();
    const { id: front } = await dresser.server.media.save(photo, 'front');

    const identified = identify(dresser.server, {
      id: 'd',
      from: 'photos',
      state: 'working',
      item: { photos: { front } },
      unsure: [],
      created: 1,
    });

    await expect(identified).rejects.toMatchObject({ code: 'not_kept', message: NOT_KEPT });
  });

  it('on a receipt with nothing else', async () => {
    const receipt = ['UNIQLO', '02/11/2026 14:31', 'Ankle socks 3 pack  5.90', 'Total  5.90'];

    await dresser.post('/api/receipts', { text: receipt.join('\n') });

    const [draft] = await draftsWhenDone();
    expect(draft).toMatchObject({ state: 'failed', error: NOT_KEPT });
  });
});
