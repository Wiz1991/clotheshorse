// Shops that do not let a server read their pages: what a product service says about them, and the pictures from the lists of Zara.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readProduct } from '../../../server/modules/imports/product/read-product.ts';
import { toItem } from '../../../server/modules/imports/product/to-item.ts';
import { zaraPictures } from '../../../server/modules/imports/product/zara-pictures.ts';
import { readProductPage } from '../../../server/modules/shop/product-page.ts';
import { type FakeChannel3, lookedUp, startFakeChannel3 } from '../../fakes/channel3.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';

const HOST = '127.0.0.1';
let dresser: Shopping;
let service: FakeChannel3;
let closed: string;
beforeEach(async () => {
  dresser = await startShopping();
  service = await startFakeChannel3();
  withEnv({ ...service.env, CHANNEL3_MONTHLY_LOOKUPS: undefined });
  closed = `${dresser.shop.url}/walled`;
});
afterEach(() => service.close());

const read = async (url = closed, options?: { web?: boolean }) => {
  const found = await readProduct(dresser.server, url, options);
  return found.state === 'ok' ? found.product : found.state;
};

describe('a shop that keeps servers out', () => {
  it('is asked about through the product service, with the price of that very shop', async () => {
    service.products[closed] = lookedUp(HOST, {}, { compare_at_price: 259 });

    expect(await read()).toMatchObject({
      name: 'Spodnie z plisami',
      brand: 'Zara',
      price: 199,
      was: 259,
      currency: 'PLN',
      sizes: [
        { size: 'M', inStock: true },
        { size: 'L', inStock: false },
      ],
      inStock: true,
      url: closed,
      how: 'lookup',
    });
    expect(service.calls).toEqual([{ url: closed, key: 'fake' }]);
  });

  it('gives a price that can be followed', async () => {
    service.products[closed] = lookedUp(HOST);

    expect(await readProductPage(dresser.server, closed, 'L')).toMatchObject({
      price: 199,
      currency: 'PLN',
      inStock: false,
    });
  });

  it('takes the colour from the name, and asks to check the fabric', async () => {
    service.products[closed] = lookedUp(HOST, {
      title: 'Bluza Regular Fit - Black',
      brands: [{ name: 'H&M' }],
      materials: ['85% viscose', '15% polyamide'],
    });

    const product = await read();

    expect(product).toMatchObject({
      name: 'Bluza Regular Fit',
      colour: 'Black',
      comp: [
        { fibre: 'viscose', pct: 85 },
        { fibre: 'polyamide', pct: 15 },
      ],
    });
    expect(toItem(product as Exclude<typeof product, string>).unsure).toContain('comp');
  });

  it('puts pictures of the garment alone first', async () => {
    service.products[closed] = lookedUp(HOST, {
      images: [
        { url: 'https://cdn.example/worn', shot_type: 'on_model' },
        { url: 'https://cdn.example/alone', shot_type: 'hero' },
      ],
    });

    expect(await read()).toMatchObject({
      images: ['https://cdn.example/alone', 'https://cdn.example/worn'],
    });
  });

  it.each([
    ['only knows the price of another shop', lookedUp('other.example')],
    ['has no such product', 404],
    ['refuses the key', 401],
    ['has no free lookups left', 402],
    ['sends something else', { title: 7 }],
  ])('stays closed when the service %s', async (_why, answer) => {
    service.products[closed] = answer;

    expect(await read()).toBe('blocked');
  });

  it('is searched for by a model when the service does not know it', async () => {
    dresser.useAI();
    dresser.ai.answers['link:product'] = {
      found: true,
      name: 'Oxford shirt',
      brand: 'Zara',
      colour: null,
      price: null,
      currency: null,
      composition: null,
      care: null,
      code: null,
      sizes: [],
      images: [],
    };

    expect(await read()).toMatchObject({ how: 'search' });
    expect(await read(closed, { web: false })).toBe('blocked');
  });

  it('is recognised by the check page of Akamai', async () => {
    const page = `<html><head><meta http-equiv="refresh" content="5; URL='/x?bm-verify=AAQ'"><title>&nbsp;</title></head><body></body></html>`;
    dresser.shop.pages['/check'] = [200, 'text/html', page];

    expect(await read(`${dresser.shop.url}/check`)).toBe('blocked');
  });
});

describe('the product service', () => {
  it('is not asked without a key, nor about a page that opens', async () => {
    await read(`${dresser.shop.url}/boots`);
    withEnv({ CHANNEL3_API_KEY: undefined });
    await read();

    expect(service.calls).toEqual([]);
  });

  it('is asked no more than the month allows', async () => {
    withEnv({ CHANNEL3_MONTHLY_LOOKUPS: '2' });
    service.products[closed] = lookedUp(HOST);

    const answers = [await read(), await read(), await read()];

    expect(answers[2]).toBe('blocked');
    expect(service.calls).toHaveLength(2);
  });
});

describe('the picture lists of Zara', () => {
  const PRODUCT = 'https://www.zara.com/pl/en/pleated-trousers-p05755403.html';
  const picture = (name: string) =>
    `https://static.zara.net/a/${name}/w/1024/${name}.jpg?a=1&amp;ts=2`;
  const entry = (page: string, ...names: string[]) =>
    `<url> <loc>https://www.zara.com/pl/pl/${page}.html</loc> ${names
      .map(name => `<image:image><image:loc>${picture(name)}</image:loc></image:image>`)
      .join(' ')} </url>`;
  const asked = (name: string) => dresser.shop.seen.filter(path => path.endsWith(name)).length;
  let folder: string;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'lists-'));
    withEnv({ ZARA_PICTURES: '1', ZARA_LISTS_URL: `${dresser.shop.url}/lists`, DATA_DIR: folder });
    const list = (name: string, text: string) => {
      dresser.shop.pages[`/lists/${name}`] = [200, 'application/octet-stream', gzipSync(text)];
    };
    const names = ['images-pl-pl-1', 'images-pl-pl', 'images-de-de', 'product-pl-pl'];
    list(
      'sitemap-index.xml.gz',
      names.map(name => `<loc>https://x/sitemap-${name}.xml.gz</loc>`).join(),
    );
    list('sitemap-images-pl-pl.xml.gz', entry('other-p00000001', '00000001800-p'));
    list(
      'sitemap-images-pl-pl-1.xml.gz',
      entry('spodnie-p05755403', '05755403717-p', '05755403800-e1', '05755403717-e1'),
    );
  });
  afterEach(() => rmSync(folder, { recursive: true, force: true }));

  it('show the garment alone first, then the other colours, in any language of the country', async () => {
    const found = await zaraPictures(PRODUCT);

    expect(found.map(address => /\d{11}-\w+/.exec(address)![0])).toEqual([
      '05755403717-e1',
      '05755403717-p',
      '05755403800-e1',
    ]);
    expect(found[0]).toContain('?a=1&ts=2');
  });

  it('are downloaded once', async () => {
    await Promise.all([zaraPictures(PRODUCT), zaraPictures(PRODUCT)]);
    await zaraPictures(PRODUCT);

    expect(asked('sitemap-images-pl-pl-1.xml.gz')).toBe(1);
    expect(asked('sitemap-images-de-de.xml.gz')).toBe(0);
  });

  it('are left alone when the server does not ask for them, and for other shops', async () => {
    expect(await zaraPictures(PRODUCT.replace('zara.com', 'mango.com'))).toEqual([]);
    withEnv({ ZARA_PICTURES: undefined });

    expect(await zaraPictures(PRODUCT)).toEqual([]);
    expect(dresser.shop.seen).toEqual([]);
  });

  it('never stand in the way when they cannot be read', async () => {
    dresser.shop.pages['/lists/sitemap-index.xml.gz'] = [200, 'text/html', 'no list'];

    expect(await zaraPictures(PRODUCT)).toEqual([]);
  });
});
