// From the photo of a care label to the product in a shop: what the label says is searched for, and only a page that shows the label's number counts as the product.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Draft } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { shirt } from '../../fakes/drawn.ts';
import { qrCode } from '../../fakes/qr.ts';
import { type FakeShop, startFakeShop } from '../../fakes/shop.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { aLabelAnswer } from '../../fixtures/label.ts';

const STYLE = '1023456002';
const BATCH = '4501000001';
let dresser: TestDresser;
let ai: FakeAI;
let shop: FakeShop;

const label = aLabelAnswer({
  parts: [{ part: 'shell', fibres: [{ fibre: 'cotton', pct: 100 }] }],
  wash: 'machine',
  temp: 30,
  brand: 'H&M',
  product: 'OXFORD SHIRT',
  code: STYLE,
  size: 'M',
  rules: ['like-colours'],
  origin: 'Portugal',
});
const aMatch = (path: string) => ({
  name: 'Regular Fit Oxford shirt',
  brand: 'H&M',
  url: shop.url + path,
  image: null,
  price: 19.99,
  currency: 'GBP',
  colour: 'Light blue',
  code: STYLE,
  composition: null,
  why: 'Same name',
});
const SHIRT = '/en_gb/productpage.1023456002.html';

beforeEach(async () => {
  shop = await startFakeShop();
  ai = await startFakeAI({ label, find: { matches: [] } });
  withEnv({
    DRESSER_ALLOW_PRIVATE_FETCH: 'only',
    ANTHROPIC_BASE_URL: ai.url,
    ANTHROPIC_API_KEY: 'fake',
    AI_MODEL: undefined,
    MODELS_DIR: '/nowhere',
  });
  dresser = await startDresser({ modules: ['imports', 'capture'], jobs: true });
});
afterEach(async () => {
  await dresser.close();
  await ai.close();
  await shop.close();
});

const blank = () =>
  sharp({ create: { width: 700, height: 700, channels: 3, background: '#f4f1e8' } });
async function labelWithQr(text: string) {
  const code = await qrCode(text);
  return blank()
    .composite([{ input: code }])
    .png()
    .toBuffer();
}
const save = async (picture: Buffer) => (await dresser.server.media.save(picture, 'label')).id;
const read = (id: string) => dresser.server.store.need('draft', id) as Draft;
async function photographed(picture?: Buffer) {
  const photo = await save(picture ?? (await blank().jpeg().toBuffer()));
  const { body } = await dresser.post('/api/drafts', { photos: { label: photo } });
  await dresser.jobsDone();
  return read(body.data.id);
}
const questions = (what: string) => ai.calls.filter(call => call.what === what);

describe('a label with a style number', () => {
  it('brings the price, the colour and the page of the product', async () => {
    ai.answers.find = { matches: [aMatch(SHIRT)] };
    const draft = await photographed();
    expect(draft).toMatchObject({
      state: 'ready',
      item: { price: 19.99, colour: 'Light blue', code: STYLE, url: shop.url + SHIRT },
    });
  });
  it('gets its name and colour in the language of the person', async () => {
    ai.answers.find = { matches: [aMatch(SHIRT)] };
    ai.answers.words = { garments: [{ n: 1, name: 'Oxford shirt', colour: 'Pale blue' }] };
    const { item } = await photographed();
    expect(item).toMatchObject({ name: 'Oxford shirt', colour: 'Pale blue' });
  });
  it('is believed over the shop about washing, size and fibres', async () => {
    ai.answers.find = { matches: [aMatch(SHIRT)] };
    const { item, unsure } = await photographed();
    // the shop says 40°
    expect(item).toMatchObject({
      care: { wash: 'machine', temp: 30 },
      size: 'M',
      origin: 'Portugal',
      careRules: ['like-colours'],
      src: { care: 'label', size: 'label' },
    });
    // the shop names the same fibres, so they are settled
    expect(unsure).not.toContain('comp');
  });
  it('only offers a page that does not show the number', async () => {
    ai.answers.find = { matches: [aMatch('/boots')] };
    const draft = await photographed();
    expect(draft.item.price).toBeUndefined();
    expect(draft.candidates).toHaveLength(1);
  });
  it('only offers a page that could not be read, even with the number in its address', async () => {
    shop.pages['/closed/1023456002'] = [403, 'text/html', 'Access denied'];
    ai.answers.find = { matches: [aMatch('/closed/1023456002')] };
    const draft = await photographed();
    expect(draft.item.price).toBeUndefined();
    expect(draft.item.url).toBeUndefined();
    expect(draft.candidates).toHaveLength(1);
  });
  it('keeps its doubts when one of the offered products is chosen', async () => {
    ai.answers.label = {
      ...label,
      parts: [{ part: 'shell', fibres: [{ fibre: 'cotton', pct: 98 }] }],
    };
    ai.answers.find = { matches: [aMatch('/boots')] };
    const offered = await photographed();
    expect(offered.unsure).toContain('comp');
    expect(offered.notes?.length).toBeGreaterThan(0);
    await dresser.post('/api/lookup', { text: shop.url + '/boots', draft: offered.id });
    await dresser.jobsDone();
    const chosen = read(offered.id);
    expect(chosen.item.price).toBeTruthy();
    expect(chosen.unsure).toContain('comp');
    expect(chosen.notes).toEqual(expect.arrayContaining(offered.notes!));
  });
  it('drops a page that does not exist', async () => {
    ai.answers.find = { matches: [aMatch('/made-up')] };
    expect((await photographed()).candidates).toBeUndefined();
  });
  it('can still be added when nobody finds the product', async () => {
    ai.answers.find = { status: 400, message: 'no' };
    expect((await photographed()).state).toBe('ready');
  });
});

describe('the picture of a garment with a label', () => {
  const withFront = async () => {
    const { media } = dresser.server;
    const photos = {
      front: (await media.save(await shirt({ fill: '#a9c0dc' }), 'front')).id,
      label: await save(await blank().jpeg().toBuffer()),
    };
    const { body } = await dresser.post('/api/drafts', { photos });
    await dresser.jobsDone();
    return read(body.data.id).item.photos!;
  };
  it('is the one of the shop, and the own photo is kept', async () => {
    ai.answers.find = { matches: [aMatch(SHIRT)] };
    expect(await withFront()).toMatchObject({
      shown: 'shop',
      shop: expect.any(String),
      front: expect.any(String),
    });
  });
  it('is the own one when the shop shows another colour', async () => {
    ai.answers.label = { ...label, colour: 'BLACK' };
    ai.answers.find = { matches: [aMatch(SHIRT)] };
    const photos = await withFront();
    expect(photos.shop).toBeUndefined();
    expect(photos.cut).toBeTruthy();
  });
});

describe('a label with several numbers', () => {
  it('takes the batch in the QR code for what it is, and finds the style among the rest', async () => {
    ai.answers.label = { ...label, code: BATCH, numbers: [BATCH, STYLE] };
    ai.answers.find = { matches: [aMatch(SHIRT)] };
    const picture = await labelWithQr(`https://id.northcote.com/01/05012345678900/10/${BATCH}`);
    const draft = await photographed(picture);
    expect(draft.item).toMatchObject({ code: STYLE, price: 19.99 });
    const [{ text }] = questions('find');
    expect(text).toContain('5012345678900');
    expect(text).toContain('northcote.com');
    expect(text).not.toContain(BATCH);
  });
});

describe('a label of several pages', () => {
  it('reads the next page together with the first while the fibres are missing', async () => {
    ai.answers.label = { ...label, parts: [] };
    const first = await photographed();
    ai.answers.label = label;
    const photos = { label: await save(await labelWithQr('second page')) };
    await dresser.patch(`/api/drafts/${first.id}`, { item: { photos } });
    await dresser.jobsDone();
    expect(questions('label').at(-1)?.images).toBe(2);
    expect(read(first.id).item.comp).toEqual([{ fibre: 'cotton', pct: 100 }]);
  });
});

describe('a second label page of a garment in the wardrobe', () => {
  it('is kept beside the first while the fibres are missing', async () => {
    ai.answers.label = { ...label, parts: [] };
    const draft = await photographed();
    const { body } = await dresser.post(`/api/drafts/${draft.id}/accept`, {
      item: { name: 'Oxford shirt', type: 'shirt' },
    });
    ai.answers.label = label;
    const second = await save(await labelWithQr('second page'));
    await dresser.post(`/api/items/${body.data.id}/label`, { media: second });
    const { photos, comp } = dresser.server.store.need('item', body.data.id);
    expect(photos).toMatchObject({ label: second, labelMore: [draft.item.photos!.label] });
    expect(comp).toEqual([{ fibre: 'cotton', pct: 100 }]);
  });
});

describe('several photos of one label', () => {
  const twoPhotos = async () => ({
    label: await save(await labelWithQr('fibres')),
    labelMore: [await save(await labelWithQr('washing'))],
  });

  it('are read together from the start', async () => {
    const photos = await twoPhotos();
    const { body } = await dresser.post('/api/drafts', { photos });
    await dresser.jobsDone();

    expect(questions('label').map(({ images }) => images)).toEqual([2]);
    expect(read(body.data.id).item.photos).toMatchObject(photos);
  });
  it('are refused when one of them is not there', async () => {
    const photos = { ...(await twoPhotos()), labelMore: ['m00000000'] };

    expect((await dresser.post('/api/drafts', { photos })).status).toBe(404);
  });
  it('are added beside the first, also when that had everything', async () => {
    const first = await photographed();
    const before = first.item.photos!.label;
    const added = await twoPhotos();
    await dresser.patch(`/api/drafts/${first.id}`, { item: { photos: added } });
    await dresser.jobsDone();

    expect(questions('label').at(-1)?.images).toBe(3);
    expect(read(first.id).item.photos).toMatchObject({
      label: added.label,
      labelMore: [...added.labelMore, before],
    });
  });
  it('stay together when the garment is joined to one that has a label', async () => {
    const accept = async (body: object) =>
      dresser.post(`/api/drafts/${(await photographed()).id}/accept`, body);
    const { body } = await accept({ item: { name: 'Oxford shirt', type: 'shirt' } });
    const { label: kept } = body.data.photos;
    await accept({ into: body.data.id });

    const { photos } = dresser.server.store.need('item', body.data.id);
    expect(photos.label).toBe(kept);
    expect(photos.labelMore).toHaveLength(1);
    expect(photos.more).toBeUndefined();
  });
});

describe('the label of a garment in the wardrobe', () => {
  const inWardrobe = async () => {
    ai.answers.label = aLabelAnswer({ size: 'M' });
    const { id } = await photographed();
    const item = { name: 'My blue shirt', type: 'shirt', colour: 'Light blue' };
    const { body } = await dresser.post(`/api/drafts/${id}/accept`, { item });
    ai.answers.label = label;
    return body.data.id as string;
  };
  const scan = async (id: string) => {
    const media = await save(await labelWithQr('label'));
    await dresser.post(`/api/items/${id}/label`, { media });
    await dresser.jobsDone();
    return dresser.server.store.need('item', id);
  };

  it('brings the shop, the price and the picture, and leaves the name and colour', async () => {
    const id = await inWardrobe();
    ai.answers.find = { matches: [aMatch(SHIRT)] };

    expect(await scan(id)).toMatchObject({
      name: 'My blue shirt',
      colour: 'Light blue',
      price: 19.99,
      url: shop.url + SHIRT,
      photos: { shop: expect.any(String) },
    });
  });
  it('brings nothing from a page that does not show its number', async () => {
    const id = await inWardrobe();
    ai.answers.find = { matches: [aMatch('/boots')] };

    expect((await scan(id)).url).toBeUndefined();
  });
});

describe('a label photo that is deleted', () => {
  const wool = [{ part: 'shell' as const, fibres: [{ fibre: 'wool', pct: 100 }] }];

  it('takes what the label said along, and the rest is read again', async () => {
    ai.answers.label = { ...label, parts: wool };
    const first = await photographed();
    const right = await save(await labelWithQr('right'));
    await dresser.patch(`/api/drafts/${first.id}`, { item: { photos: { label: right } } });
    await dresser.jobsDone();
    ai.answers.label = { ...label, brand: null };
    const searches = questions('find').length;
    await dresser.delete(`/api/drafts/${first.id}/label/${first.item.photos!.label}`);
    await dresser.jobsDone();

    const { item, step } = read(first.id);
    expect(questions('label').at(-1)?.images).toBe(1);
    expect(item.photos).toMatchObject({ label: right });
    expect(item.photos?.labelMore).toBeUndefined();
    expect(item.comp).toEqual([{ fibre: 'cotton', pct: 100 }]);
    expect(item.brand).toBeFalsy();
    expect(step).toBeUndefined();
    // the same number is not searched for again
    expect(questions('find')).toHaveLength(searches);
  });
  it('leaves nothing of the label when it was the only one', async () => {
    const draft = await photographed();
    const item = { name: 'Shirt', type: 'shirt', size: 'L' };
    const { body } = await dresser.post(`/api/drafts/${draft.id}/accept`, { item });
    const { id, photos } = body.data;
    await dresser.delete(`/api/items/${id}/label/${photos.label}`);
    await dresser.jobsDone();

    const kept = dresser.server.store.need('item', id);
    expect(kept.photos.label).toBeUndefined();
    expect(kept.comp).toEqual([]);
    expect(kept.care).toBeUndefined();
    // typed by the person
    expect(kept.size).toBe('L');
  });
  it('has to be one of that garment', async () => {
    const { id } = await photographed();

    expect((await dresser.delete(`/api/drafts/${id}/label/m00000000`)).status).toBe(404);
  });
});

describe('a garment that no shop has', () => {
  it('says so, until a shop page is given', async () => {
    const draft = await photographed();
    expect(draft.notes).toContain('Not found in shops');

    await dresser.post('/api/lookup', { text: shop.url + '/boots', draft: draft.id });
    await dresser.jobsDone();
    expect(read(draft.id).notes ?? []).not.toContain('Not found in shops');
  });
});

describe('a label without a brand', () => {
  it('is searched for by its company and the shape of its number', async () => {
    ai.answers.label = {
      ...label,
      brand: null,
      code: '5755/403/717',
      maker: 'INDITEX S.A., Arteixo',
    };
    await photographed();

    const [{ text }] = questions('find');
    expect(text).toContain('INDITEX S.A., Arteixo');
    expect(text).toContain('one of Zara');
  });
});

describe('a label of Zara', () => {
  const ZARA = 'https://www.zara.com/pl/pl/sweter-z-we%C5%82ny-p05755403.html';
  const picture = (name: string) => `${shop.url}/zara/${name}/${name}.png`;
  const zaraLabel = { ...label, brand: 'ZARA', product: null, colour: null };
  let folder: string;
  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), 'lists-'));
    withEnv({ ZARA_PICTURES: '1', ZARA_LISTS_URL: `${shop.url}/lists`, DATA_DIR: folder });
    const names = ['05755403800-e1', '05755403717-e1'];
    const images = names.map(name => `<image:loc>${picture(name)}</image:loc>`).join('');
    const list = (name: string, text: string) => {
      shop.pages[`/lists/${name}`] = [200, 'application/octet-stream', gzipSync(text)];
    };
    list('sitemap-index.xml.gz', '<loc>https://x/sitemap-images-pl-pl.xml.gz</loc>');
    list('sitemap-images-pl-pl.xml.gz', `<url> <loc>${ZARA}</loc> ${images} </url>`);
    for (const name of names) {
      shop.pages[`/zara/${name}/${name}.png`] = [200, 'image/png', await shirt({})];
    }
    await dresser.patch('/api/settings', { country: 'PL' });
  });
  afterEach(() => rmSync(folder, { recursive: true, force: true }));

  it('leads to the product by its number, without a web search', async () => {
    ai.answers.label = { ...zaraLabel, code: '5755/403/717' };
    const { item } = await photographed();

    expect(item).toMatchObject({ url: ZARA, brand: 'ZARA', store: 'Zara', name: 'Sweter z wełny' });
    expect(item.photos?.shop).toBeTruthy();
    expect(shop.seen.filter(path => path.startsWith('/zara/'))).toEqual([
      '/zara/05755403717-e1/05755403717-e1.png',
    ]);
    expect(questions('find')).toEqual([]);
  });
  it('has no shop picture when its colour is no longer sold', async () => {
    ai.answers.label = { ...zaraLabel, code: '5755/403/999' };
    const { item } = await photographed();

    expect(item.url).toBe(ZARA);
    expect(item.photos?.shop).toBeUndefined();
  });
  it('is searched for when the number is not in the lists, or belongs to a sister brand', async () => {
    ai.answers.label = { ...zaraLabel, code: '1111/222/333' };
    await photographed();
    ai.answers.label = { ...zaraLabel, brand: 'Bershka', code: '5755/403/717' };
    await photographed();

    expect(questions('find')).toHaveLength(2);
  });
});

describe('a scanned QR code', () => {
  const link = 'https://id.northcote.com/01/05012345678900/10/7';
  it('looks for the product by its barcode number', async () => {
    ai.answers.find = { matches: [aMatch('/boots')] };
    const { body } = await dresser.post('/api/lookup', { text: link });
    await dresser.jobsDone();
    expect(questions('find')[0].text).toContain('5012345678900');
    expect(read(body.data.id).candidates).toHaveLength(1);
  });
  it('asks for a photo of the label when nothing is found', async () => {
    const { body } = await dresser.post('/api/lookup', { text: link });
    await dresser.jobsDone();
    expect(read(body.data.id)).toMatchObject({
      state: 'failed',
      error: expect.stringContaining('photo of the whole label'),
    });
  });
});
