// The way from photos to the wardrobe, without models or a key: what a fresh install does.
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { stopCutout } from '../../../server/modules/capture/cutout.ts';
import { join } from '../../../server/modules/capture/join-facts.ts';
import { tidyOldPictures } from '../../../server/modules/capture/unused-pictures.ts';
import type { Draft, Item } from '../../../shared/types.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';

let dresser: TestDresser;

beforeEach(async () => {
  withEnv({ ANTHROPIC_API_KEY: undefined, MODELS_DIR: '/no-models-here' });
  dresser = await startDresser({ modules: ['capture'], jobs: true });
});
afterEach(async () => {
  stopCutout();
  await dresser.close();
});

const storedDraft = (id: string) => dresser.server.store.get('draft', id);
const storedItem = (id: string) => dresser.server.store.need('item', id);

/** A navy shirt shape on a pale table. */
const shirtPhoto = (fill = '#26304f') =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100"><rect width="900" height="1100" fill="#d9d5cc"/><path d="M300 200 L600 200 L800 380 L710 470 L640 410 L640 900 L260 900 L260 410 L190 470 L100 380Z" fill="${fill}"/></svg>`,
    ),
  )
    .jpeg()
    .toBuffer();

/** Stores a picture and gives its id. */
async function savePicture(kind = 'front', picture?: Buffer) {
  const { id } = await dresser.server.media.save(picture ?? (await shirtPhoto()), kind);
  return id;
}

/** Stores a draft that has been read already. */
function putDraft(details: Partial<Draft>) {
  const { store } = dresser.server;
  store.change(() =>
    store.put('draft', {
      id: 'd1',
      from: 'mail',
      state: 'ready',
      item: {},
      unsure: [],
      created: 1,
      ...details,
    }),
  );
}

async function addItem(details: Partial<Item> = {}): Promise<Item> {
  const added = await dresser.post('/api/items', { type: 'tee', name: 'Tee', ...details });
  return added.body.data;
}

const sendPhoto = (url: string, data: Buffer) =>
  dresser.upload(url, [{ name: 'a.jpg', type: 'image/jpeg', data }], { kind: 'front' });

describe('photos of a garment', () => {
  /** A draft of the navy shirt, read to the end. */
  async function readDraft() {
    const front = await savePicture();
    const started = await dresser.post('/api/drafts', { photos: { front } });
    await dresser.jobsDone();
    return { front, draft: storedDraft(started.body.data.id)! };
  }

  it('become a draft that cannot be added while it is being read', async () => {
    const front = await savePicture();

    const started = await dresser.post('/api/drafts', { photos: { front } });
    const accepted = await dresser.post(`/api/drafts/${started.body.data.id}/accept`, {});

    expect(started.body.data).toMatchObject({
      from: 'photos',
      state: 'working',
      item: { photos: { front } },
    });
    expect(accepted.status).toBe(409);
  });

  it('give a cut-out and a colour, and leave type and name to the person', async () => {
    const { draft } = await readDraft();

    expect(draft.state).toBe('ready');
    expect(draft.step).toBeUndefined();
    expect(draft.item.colour).toMatch(/navy/i);
    expect(draft.unsure).toEqual(expect.arrayContaining(['type', 'name']));
    const cutout = await dresser.server.media.read(draft.item.photos!.cut!);
    expect((await sharp(cutout).metadata()).hasAlpha).toBe(true);
  });

  it('become a garment once it has a type and a name, and undo gives the draft back', async () => {
    const { front, draft } = await readDraft();
    const accept = (body: object) => dresser.post(`/api/drafts/${draft.id}/accept`, body);

    const withoutName = await accept({});
    const accepted = await accept({ item: { type: 'tee', name: 'Plain tee' } });

    expect(withoutName.status).toBe(400);
    expect(accepted.body.data).toMatchObject({
      type: 'tee',
      name: 'Plain tee',
      status: 'ready',
      src: { name: 'you', colour: 'photo' },
      photos: { front },
    });
    expect(storedDraft(draft.id)).toBeUndefined();

    await dresser.post(`/api/undo/${accepted.body.undo}`);

    expect(storedDraft(draft.id)).toBeTruthy();
    expect(dresser.server.store.all('item')).toHaveLength(0);
  });
});

describe('what is refused', () => {
  it.each([
    ['no photo', {}, 400],
    ['an id that is a path', { front: '../../etc' }, 400],
    ['a photo that is not there', { front: 'mabcdefghijk' }, 404],
  ])('a draft with %s', async (_, photos, status) => {
    expect((await dresser.post('/api/drafts', { photos })).status).toBe(status);
  });

  it.each(['/api/capture/check', '/api/capture/code'])(
    'a file that is not a picture, by %s',
    async url => {
      expect((await sendPhoto(url, Buffer.from('not a picture'))).status).toBe(415);
    },
  );

  it('accepting a draft that is not there', async () => {
    expect((await dresser.post('/api/drafts/nope/accept', {})).status).toBe(404);
  });

  it('joining to a garment that is not there, and the draft stays', async () => {
    putDraft({ item: { type: 'tee', name: 'Tee' } });

    const accepted = await dresser.post('/api/drafts/d1/accept', { into: 'nope' });

    expect(accepted.status).toBe(404);
    expect(storedDraft('d1')).toBeTruthy();
  });
});

describe('checking a photo', () => {
  it('passes a good one', async () => {
    const checked = await sendPhoto('/api/capture/check', await shirtPhoto());

    expect(checked.body.data.ok).toBe(true);
  });

  it('says that a dark one is dark', async () => {
    const dark = await sharp(await shirtPhoto())
      .linear(0.12)
      .jpeg()
      .toBuffer();

    const checked = await sendPhoto('/api/capture/check', dark);

    expect(checked.body.data.ok).toBe(false);
    expect(checked.body.data.results).toContainEqual(
      expect.objectContaining({ id: 'light', state: 'bad' }),
    );
  });
});

describe('correcting a draft', () => {
  const correct = (item: object) => dresser.patch('/api/drafts/d1', { item });

  beforeEach(() => {
    putDraft({
      item: { name: 'Tee', brand: 'Zara', type: 'tee', src: { brand: 'guess' } },
      unsure: ['brand', 'size'],
    });
  });

  it('keeps what the person types, and asks no more about it', async () => {
    const corrected = await correct({ brand: 'Arket', price: 20 });

    expect(corrected.body.data).toMatchObject({
      item: { brand: 'Arket', src: { brand: 'you' } },
      unsure: ['size'],
    });
  });

  it('empties a field that is emptied', async () => {
    await correct({ brand: 'Arket', price: 20 });

    const emptied = await correct({ price: null, type: null });

    expect(emptied.body.data.item).not.toHaveProperty('price');
  });

  it('refuses a colour that is none', async () => {
    expect((await correct({ hex: 'red' })).status).toBe(400);
  });
});

describe('joining a draft to a garment', () => {
  it('keeps the better source of every fact', () => {
    const mine = {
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

    const joined = join(mine, {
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

    expect(joined).toMatchObject({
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
    expect(joined.comp[0].fibre).toBe('wool');
    expect(joined.photos).toEqual({
      front: 'mfront00',
      cut: 'mcut0000',
      shop: 'mshop000',
      more: ['mfront11'],
    });
  });
});

describe('the cut-out of a garment', () => {
  it('is made again for a new front photo, with its colour', async () => {
    const { id } = await addItem({ photos: { front: await savePicture() } });

    const cut = await dresser.post(`/api/items/${id}/cutout`, {});
    await dresser.jobsDone();
    const navy = storedItem(id);

    expect(cut.status).toBe(200);
    expect(navy.photos.cut).toBeTruthy();
    expect(navy.colour).toMatch(/navy/i);

    const redPhoto = await savePicture('front', await shirtPhoto('#8c1c2c'));
    await dresser.patch(`/api/items/${id}`, { photos: { front: redPhoto } });
    await dresser.post(`/api/items/${id}/cutout`, {});
    await dresser.jobsDone();
    const red = storedItem(id);

    expect(red.photos.cut).not.toBe(navy.photos.cut);
    expect(red.colour).not.toBe(navy.colour);
  });

  it('stays the old one when the simple method finds no garment', async () => {
    const oldCut = await savePicture('label');
    const front = await savePicture('front', await noise());
    const { id } = await addItem({ photos: { front, cut: oldCut } });

    const cut = await dresser.post(`/api/items/${id}/cutout`, {});

    expect(cut.status).toBe(409);
    expect(cut.body.code).toBe('no_cutter');
    expect(storedItem(id).photos.cut).toBe(oldCut);
  });

  const noise = () =>
    sharp({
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
});

describe('a label', () => {
  it('needs a photo', async () => {
    const { id } = await addItem({ photos: { front: await savePicture() } });

    expect((await dresser.post(`/api/items/${id}/label`, {})).status).toBe(400);
  });

  it('is not blamed when the reading data is missing, and its photo is kept', async () => {
    const label = await savePicture('label');
    const { id } = await addItem();

    const read = await dresser.post(`/api/items/${id}/label`, { media: label });

    expect(read.status).toBe(409);
    expect(read.body).toEqual({ code: 'no_reader', error: 'Label reading is not installed' });
    expect(storedItem(id).photos.label).toBe(label);
  });

  it('is not blamed in a draft either', async () => {
    const label = await savePicture('label');

    const started = await dresser.post('/api/drafts', { photos: { label } });
    await dresser.jobsDone();

    expect(storedDraft(started.body.data.id)).toMatchObject({
      state: 'ready',
      notes: ['Label reading is not installed'],
    });
  });
});

describe('pictures nobody uses', () => {
  const isThere = (id: string) => !!dresser.server.media.row(id);
  const run = (sql: string, ...values: unknown[]) =>
    dresser.server.store.db.$client.prepare(sql).run(...values);

  it('go after a week, but not while anything can still show them', async () => {
    const { server } = dresser;
    const [inDraft, inLog, inJob, inUndo, unused, fresh] = await Promise.all(
      Array.from({ length: 6 }, () => savePicture()),
    );
    const eightDaysAgo = Date.now() - 8 * 864e5;
    run('update media set created=? where id<>?', eightDaysAgo, fresh);
    putDraft({ item: { photos: { front: inDraft } } });
    server.store.change(() =>
      server.store.addLog({ id: 'w1', at: 1, ids: [], occ: 'smartcasual', photo: inLog }),
    );
    server.jobs.add('later', { media: inJob }, { at: Date.now() + 1e7 });
    putDraft({ id: 'd2', from: 'photos', item: { photos: { back: inUndo } } });
    await dresser.delete('/api/drafts/d2');

    const removed = await tidyOldPictures(server);

    expect(removed).toBe(1);
    expect([inDraft, inLog, inJob, inUndo, fresh].every(isThere)).toBe(true);
    expect(isThere(unused)).toBe(false);
  });

  it('go with a removed draft, once it cannot be undone', async () => {
    const [inDraft, inUndo] = await Promise.all([savePicture(), savePicture()]);
    putDraft({ item: { photos: { front: inDraft } } });
    putDraft({ id: 'd2', from: 'photos', item: { photos: { back: inUndo } } });
    await dresser.delete('/api/drafts/d2');

    run('update undo set at=0');
    run("update jobs set run_at=0 where kind='media.drop'");
    dresser.server.jobs.add('media.drop', { ids: [] }); // wakes the queue
    await dresser.jobsDone();

    expect(isThere(inUndo)).toBe(false);
    expect(isThere(inDraft)).toBe(true);
  });
});
