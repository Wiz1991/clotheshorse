// From the photo of a care label to the product in a shop: what the label says is searched for, and only a page that shows the label's number counts as the product.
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
