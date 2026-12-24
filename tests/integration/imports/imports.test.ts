// Links, codes, words, receipts and size charts through the real routes, with every outside service faked.

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { shade } from '../../../server/modules/capture/shade.ts';
import { isSameGarment } from '../../../server/modules/imports/intake/order-line-job.ts';
import { receiptLines } from '../../../server/modules/imports/intake/receipt-lines.ts';
import { linkIn } from '../../../server/modules/imports/intake/shared-link.ts';
import { eml, LETTERS } from '../../fakes/imap.ts';
import { pdf, type Rig, rig } from '../../fakes/rig.ts';

let x: Rig;
beforeEach(async () => {
  x = await rig();
});
afterEach(async () => {
  await x.close();
});
const look = async (text: string, draft?: string) => {
  const a = await x.call('POST', '/api/lookup', { text, ...(draft && { draft }) });
  expect(a.status).toBe(200);
  return (await x.drafts()).find(d => d.id === a.body.data.id)!;
};
const TILL = [
  'UNIQLO',
  '311 Oxford Street, London',
  'Receipt No: 778812345',
  '02/11/2026 14:31',
  '',
  'Merino crew neck jumper  M  39.90',
  'Slim fit jeans  32/32  34.90',
  'Ankle socks 3 pack  5.90',
  'Carrier bag  0.30',
  '',
  'Total  81.00',
  'Visa contactless  81.00',
  'VAT 20%  13.50',
];

test('a shared link becomes a draft with facts, care, picture and cut-out, without any key', async () => {
  const d = await look(
    `Look at this! ${x.shop.url}/en_gb/productpage.1023456002.html?utm_source=app`,
  );
  expect(d).toMatchObject({
    from: 'link',
    state: 'ready',
    item: {
      name: 'Regular Fit Oxford shirt',
      type: 'shirt',
      colour: 'Light blue',
      price: 19.99,
      currency: 'GBP',
      comp: [{ fibre: 'cotton', pct: 100 }],
      src: { price: 'shop', comp: 'shop' },
    },
  });
  expect(d.step).toBeUndefined();
  expect(d.error).toBeUndefined();
  expect(d.item.care).toMatchObject({ wash: 'machine', temp: 40 });
  expect(d.sizes).toEqual(expect.arrayContaining(['S', 'M']));
  expect(d.unsure).toContain('size');
  expect(x.r.media.row(d.item.photos!.shop!)).toBeTruthy();
  expect(x.r.media.row(d.item.photos!.cut!)).toBeTruthy();
  expect(d.item.hex).toMatch(/^#[0-9a-f]{6}$/);
  expect(d.item.url).not.toContain('utm_');
});
test('a shop that blocks servers: the link is kept and the text of the page can be pasted instead', async () => {
  const d = await look(`${x.shop.url}/walled`);
  expect(d.state).toBe('failed');
  expect(d.item.url).toBe(`${x.shop.url}/walled`);
  expect(d.error).toMatch(/paste|copy|share/i);
  const again = await look(
    `Cable knit jumper\nHollin Knit\n£120.00\nColour: Navy\nComposition: 80% wool, 20% nylon\nHand wash at 30°\n${'Free delivery over fifty pounds. '.repeat(10)}`,
    d.id,
  );
  expect(again).toMatchObject({
    id: d.id,
    state: 'ready',
    item: { type: 'knit', price: 120, colour: 'Navy', url: `${x.shop.url}/walled` },
  });
  expect(again.item.comp).toEqual([
    { fibre: 'wool', pct: 80 },
    { fibre: 'polyamide', pct: 20 },
  ]);
});
test('with a key a blocked page is looked up by search, and says so', async () => {
  x.key();
  x.claude.answers['link:product'] = {
    found: true,
    name: 'Cable jumper',
    brand: 'Hollin Knit',
    colour: 'Navy',
    price: 120,
    currency: 'GBP',
    sizes: ['M', 'L'],
    composition: '100% wool',
    care: null,
    images: [`${x.shop.url}/img/blue.jpg`],
    code: null,
  };
  const d = await look(`${x.shop.url}/walled`);
  expect(x.claude.calls.some(c => c.what === 'link:product' && c.web)).toBe(true);
  expect(d).toMatchObject({
    state: 'ready',
    item: { name: 'Cable jumper', type: 'knit', price: 120 },
  });
  expect(d.notes?.join(' ')).toContain('web search');
  expect(d.item.photos?.shop).toBeTruthy();
  expect(
    (await x.state()) && x.r.store.db.$client.prepare('select distinct what from spend').all(),
  ).toEqual([{ what: 'link' }]);
});
test('codes and words: without a key there is a clear answer, with one there are pictures to choose from', async () => {
  const none = await look('Uniqlo 450535 navy');
  expect(none).toMatchObject({ from: 'code', state: 'failed', item: { code: '450535' } });
  expect(none.error).toMatch(/link|key/i);
  expect((await look('navy oxford shirt')).error).toContain('not set up on this server');
  x.key();
  const u = `${x.shop.url}/en_gb/productpage.1023456002.html`;
  x.claude.answers['link:search'] = {
    matches: [
      {
        name: 'Regular Fit Oxford shirt',
        brand: 'H&M',
        url: u,
        image: `${x.shop.url}/img/blue.jpg`,
        price: 19.99,
        currency: 'GBP',
        colour: 'Light blue',
        code: '1023456002',
        why: 'Same name',
      },
      ...['javascript:alert(1)', `${x.shop.url}/made-up`].map(url => ({
        name: 'Trap',
        brand: null,
        url,
        image: null,
        price: null,
        currency: null,
        colour: null,
        code: null,
        why: '',
      })),
    ],
  };
  const d = await look('h&m light blue oxford shirt');
  expect(d.state).toBe('ready');
  expect(d.candidates!.map(c => c.url)).toEqual([u]);
  expect(x.r.media.row(d.candidates![0].image!)).toBeTruthy();
  const picked = await look(d.candidates![0].url, d.id);
  expect(picked).toMatchObject({
    id: d.id,
    state: 'ready',
    item: { name: 'Regular Fit Oxford shirt', price: 19.99 },
  });
  expect(picked.candidates).toBeUndefined();
});
test('pictures nobody uses any more are cleared after a day, the rest stay', async () => {
  const { tidyMedia } = await import('../../../server/modules/imports/intake/uploads.ts');
  const d = await look(`${x.shop.url}/boots`);
  const stray = await x.r.media.save(await x.r.media.read(d.item.photos!.shop!), 'receipt');
  await tidyMedia(x.r);
  expect(x.r.media.row(stray.id)).toBeTruthy();
  await tidyMedia(x.r, Date.now() + 2 * 864e5);
  expect(x.r.media.row(stray.id)).toBeFalsy();
  expect(x.r.media.row(d.item.photos!.shop!)).toBeTruthy();
});
test('nothing private is fetched, and bad input is refused politely', async () => {
  process.env.DRESSER_ALLOW_PRIVATE_FETCH = '0';
  const d = await look('http://127.0.0.1:1/products/shirt');
  expect(d.state).toBe('failed');
  expect(x.shop.seen).toHaveLength(0);
  process.env.DRESSER_ALLOW_PRIVATE_FETCH = 'only';
  for (const t of ['', 'x']) {
    expect((await x.call('POST', '/api/lookup', { text: t })).status).toBe(400);
  }
  expect((await x.call('POST', '/api/lookup', { text: 'shirt', draft: 'nope' })).status).toBe(404);
  expect((await x.call('POST', '/api/receipts', { text: ' ' })).status).toBe(400);
  expect((await x.call('POST', '/api/lookup', { text: 'shirt' }, { cookie: 'a=b' })).status).toBe(
    401,
  );
  expect(linkIn('zara.com/uk/en/x-p07545300.html')).toContain('https://zara.com/');
  expect(linkIn('S/M shirt')).toBeNull();
  expect(linkIn('javascript:alert(1)')).toBeNull();
});
test('throwing a draft away while it is being read does not bring it back', async () => {
  const a = await x.call('POST', '/api/lookup', { text: `${x.shop.url}/boots` });
  x.r.store.change(() => x.r.store.del('draft', a.body.data.id));
  expect(await x.drafts()).toHaveLength(0);
});

test('a pasted receipt: only clothes, right date and shop, never twice', async () => {
  expect((await x.call('POST', '/api/receipts', { text: TILL.join('\n') })).status).toBe(200);
  const d = await x.drafts();
  expect(d.map(i => [i.item.name, i.item.size, i.item.price]).sort()).toEqual([
    ['Merino crew neck jumper', 'M', 39.9],
    ['Slim fit jeans', '32/32', 34.9],
  ]);
  expect(
    d.every(
      i =>
        i.state === 'ready' &&
        i.from === 'receipt' &&
        i.item.store === 'Uniqlo' &&
        i.item.currency === 'GBP',
    ),
  ).toBe(true);
  expect(new Date(d[0].orderedAt!).getMonth()).toBe(10);
  expect(d[0].item.src?.price).toMatch(/receipt|guess/);
  await x.call('POST', '/api/receipts', { text: TILL.join('\n') });
  const two = await x.drafts();
  expect(two).toHaveLength(3);
  expect(two.find(i => i.state === 'failed')?.error).toContain('already here');
});
test('a PDF with text and a saved email', async () => {
  const a = await x.upload([{ name: 'receipt.pdf', type: 'application/pdf', data: pdf(TILL) }]);
  expect(a.status).toBe(200);
  let d = await x.drafts();
  expect(d.map(i => i.item.name).sort()).toEqual(['Merino crew neck jumper', 'Slim fit jeans']);
  const l = LETTERS.zara;
  await x.upload([
    {
      name: 'zara.eml',
      type: 'message/rfc822',
      data: eml({ ...l, html: l.html!.replaceAll('{shop}', x.shop.url) }),
    },
  ]);
  d = await x.drafts();
  const z = d.filter(i => i.orderId === '53912345678');
  expect(z).toHaveLength(2);
  expect(z.every(i => i.item.photos?.shop)).toBe(true);
  const inbox = join(x.dir, 'media', 'inbox');
  expect(existsSync(inbox) ? readdirSync(inbox) : []).toHaveLength(0);
});
test('a scan without text or key says what to do; a file that is no picture is refused', async () => {
  await x.upload([{ name: 'scan.pdf', type: 'application/pdf', data: pdf([]) }]);
  expect((await x.drafts())[0]).toMatchObject({
    state: 'failed',
    error: expect.stringContaining('scan without text'),
  });
  const b = await x.upload([
    { name: 'a.exe', type: 'application/octet-stream', data: Buffer.from('MZ not a picture') },
  ]);
  expect(b.status).toBe(415);
});
const MODELS = join(import.meta.dirname, '..', '..', '..', 'data', 'models');
test.skipIf(!existsSync(join(MODELS, 'ocr', 'eng.traineddata')))(
  'a photo of a receipt is read on this machine, and every fact is marked unsure',
  async () => {
    process.env.MODELS_DIR = MODELS;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100"><rect width="900" height="1100" fill="#f6f4ee"/><g font-family="Courier, monospace" font-size="30" fill="#222">${TILL.map((l, i) => `<text x="50" y="${90 + i * 60}" xml:space="preserve">${l}</text>`).join('')}</g></svg>`;
    await x.upload([
      { name: 'r.jpg', type: 'image/jpeg', data: await sharp(Buffer.from(svg)).jpeg().toBuffer() },
    ]);
    const d = await x.drafts();
    expect(d.map(i => i.item.price).sort()).toEqual([34.9, 39.9]);
    for (const i of d) {
      expect(i.unsure).toEqual(expect.arrayContaining(['name', 'price']));
      expect(i.item.photos?.more).toHaveLength(1);
    }
    expect(x.claude.calls).toHaveLength(0);
  },
  90_000,
);
test('with a key Claude reads the photo, and the receipt stays with the garments', async () => {
  x.key();
  const line = {
    brand: null,
    colour: 'Navy',
    size: 'M',
    currency: 'GBP',
    code: null,
    quantity: 1,
    wearable: true,
    picture: null,
  };
  x.claude.answers.receipt = {
    kind: 'order',
    shop: 'Uniqlo',
    orderId: '778812345',
    date: '2026-11-02',
    lines: [
      { ...line, name: 'Merino crew neck jumper', price: 39.9 },
      { ...line, name: 'Carrier bag', price: 0.3, wearable: false },
    ],
  };
  await x.upload([
    {
      name: 'r.jpg',
      type: 'image/jpeg',
      data: await sharp({ create: { width: 500, height: 800, channels: 3, background: '#eee' } })
        .jpeg()
        .toBuffer(),
    },
  ]);
  const d = await x.drafts();
  expect(d).toHaveLength(1);
  expect(d[0]).toMatchObject({
    orderId: '778812345',
    item: { name: 'Merino crew neck jumper', store: 'Uniqlo', src: { price: 'receipt' } },
  });
  expect(d[0].item.photos?.more).toHaveLength(1);
  expect(x.claude.calls.find(c => c.what === 'receipt')?.images).toBe(1);
});
test('till lines without a currency sign', () => {
  expect(receiptLines('OXFORD SHIRT M 29,90 A\nSUMME 29,90 EUR', 'GBP')[0]).toMatchObject({
    name: 'Oxford shirt',
    size: 'M',
    price: 29.9,
    currency: 'EUR',
  });
});

test('size charts: garment measurements are used, body measurements are not', async () => {
  const g = await x.call('POST', '/api/fit/sizechart', {
    type: 'shirt',
    size: 'M',
    text: 'Garment measurements (cm)\nSize\tS\tM\tL\nChest width\t52\t55\t58\nBody length\t72\t74\t76\nSleeve length\t63\t64\t65',
  });
  expect(g.status).toBe(200);
  expect(g.body.data.fit).toMatchObject({ chest: 55 });
  expect(g.body.data.note).toBeTruthy();
  const b = await x.call('POST', '/api/fit/sizechart', {
    type: 'shirt',
    size: 'M',
    text: 'Body measurements in cm\nSize S M L\nChest 88-92 96-100 104-108\nWaist 76-80 84-88 92-96',
  });
  expect(b.body.data.fit).toEqual({});
  expect(b.body.data.note).toMatch(/body/i);
  const w = await x.call('POST', '/api/fit/sizechart', {
    type: 'shirt',
    size: 'M',
    url: `${x.shop.url}/walled`,
  });
  expect(w.body.data.note).toMatch(/copy|paste/i);
  expect((await x.call('POST', '/api/fit/sizechart', { type: 'shirt', size: 'M' })).status).toBe(
    400,
  );
});
test('a link says what the product is first: type, name and sizes, and the page is fetched once for all of it', async () => {
  const ask = async (b: object) => (await x.call('POST', '/api/fit/sizechart', b)).body.data;
  const url = `${x.shop.url}/en_gb/productpage.1023456002.html`;
  const was = x.shop.seen.length;
  const it = await ask({ url });
  expect(it).toMatchObject({
    type: 'shirt',
    name: 'Regular Fit Oxford shirt',
    fit: {},
    about: {
      price: expect.any(Number),
      currency: 'GBP',
      image: expect.any(String),
      item: { name: 'Regular Fit Oxford shirt', type: 'shirt', hex: expect.stringMatching(/^#/) },
    },
  });
  expect(x.r.media.row(it.about.image)).toBeTruthy();
  expect(it.sizes).toEqual(expect.arrayContaining(['S', 'M']));
  expect(it.note).toBeUndefined();
  for (const size of ['S', 'M']) {
    expect((await ask({ url, type: 'shirt', size })).note).toBeTruthy();
  }
  expect(x.shop.seen.slice(was).filter((p: string) => p.includes('productpage'))).toHaveLength(1);
  expect(await ask({ url: `${x.shop.url}/walled/pleated-wool-trousers-p0754.html` })).toMatchObject(
    { type: 'trousers', fit: {}, note: expect.any(String) },
  ); // the address says it when the shop does not
  expect((await ask({ url: `${x.shop.url}/walled` })).type).toBeUndefined();
  for (const b of [
    { url, type: 'shirt' },
    { text: 'Chest 54 cm', size: 'M' },
  ]) {
    expect((await x.call('POST', '/api/fit/sizechart', b)).status).toBe(400);
  }
});
test('naming a garment from photos: no fibre, doubts marked, facts from a label kept', async () => {
  const { identify } = await import('../../../server/modules/capture/identify.ts');
  const m = await x.r.media.save(
    await sharp({ create: { width: 400, height: 500, channels: 3, background: '#a9c0dc' } })
      .jpeg()
      .toBuffer(),
    'raw',
  );
  const d = {
    id: 'd1',
    from: 'photos',
    state: 'working',
    item: { photos: { front: m.id }, brand: 'Arket', src: { brand: 'label' } },
    unsure: [],
    created: 1,
  } as any;
  expect(await identify(x.r, d)).toEqual({});
  x.key();
  x.claude.answers.identify = {
    type: 'knit',
    name: 'Merino crew jumper',
    colour: 'Navy',
    hex: '#1f2a44',
    pattern: 'plain',
    texture: 'knit',
    brand: 'Other',
    dressiness: 3.4,
    warmth: 'heavy',
    rain: false,
    unsure: ['colour'],
  };
  const out = await identify(x.r, d);
  expect(out.item).toMatchObject({
    type: 'knit',
    name: 'Crew jumper',
    brand: 'Arket',
    f: 3.5,
    src: { type: 'photo', colour: 'guess', brand: 'label' },
  });
  expect(out.item!.comp).toBeUndefined();
  expect(out.unsure).toEqual(['colour']);
  expect(x.claude.calls.at(-1)!.images).toBe(1);
});

test('a page about another garment is not taken for the one that was ordered', () => {
  const knit = { name: 'Merino crew neck jumper', type: 'knit' as const };
  expect(isSameGarment(knit, 'Leather belt')).toBe(false);
  expect(isSameGarment(knit, 'Slim fit jeans')).toBe(false);
  expect(isSameGarment(knit, '100% Merino Crew Neck Jumper')).toBe(true);
  expect(isSameGarment(knit, 'Merino polo shirt')).toBe(true);
  expect(isSameGarment(knit, 'Something unknown')).toBe(true);
  expect(isSameGarment({ name: 'Basic' }, 'Leather belt')).toBe(true);
});
test('the swatch follows the named colour when the picture shows a whole outfit', () => {
  expect(shade('Dark green', { hex: '#152122', name: 'black' })).toEqual({
    hex: '#2f4a3b',
    fits: false,
  });
  expect(shade('Navy', { hex: '#212136', name: 'navy' })).toEqual({ hex: '#212136', fits: true });
  expect(shade('Blue', { hex: '#6f8fc0', name: 'blue' }).fits).toBe(true);
  expect(shade(undefined, { hex: '#5a3522', name: 'brown' })).toEqual({
    hex: '#5a3522',
    fits: true,
  });
  expect(shade('Fjord mist', { hex: '#8899aa', name: 'grey' }).fits).toBe(true);
});
