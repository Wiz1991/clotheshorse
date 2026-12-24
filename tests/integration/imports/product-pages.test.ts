import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, describe as group, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { picturesOf } from '../../../server/modules/imports/product/garment-pictures.ts';
import { tidyName } from '../../../server/modules/imports/product/names.ts';
import { parseProduct } from '../../../server/modules/imports/product/parse-product.ts';
import { codeIn, tidyUrl } from '../../../server/modules/imports/product/product-address.ts';
import { productFromText } from '../../../server/modules/imports/product/product-in-text.ts';
import { readProduct } from '../../../server/modules/imports/product/read-product.ts';
import {
  largerAddresses,
  looksLikePicture,
  shopPicture,
} from '../../../server/modules/imports/product/shop-pictures.ts';
import { shopNamed, shopOf } from '../../../server/modules/imports/product/shops.ts';
import { toItem } from '../../../server/modules/imports/product/to-item.ts';
import { codeOf } from '../../../server/modules/imports/product-code.ts';
import { findProducts } from '../../../server/modules/imports/product-finder/product-finder.agent.ts';
import {
  careIn,
  colourIn,
  describe,
  fibresIn,
  hexOf,
  moneyIn,
  notClothes,
  sizeIn,
  typeOf,
} from '../../../server/modules/wardrobe/garment-words.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { type FakeShop, GROUP, LISTING, MICRO, STATE, startFakeShop } from '../../fakes/shop.ts';

group('words', () => {
  test('names in five languages say what the garment is', () => {
    const t: Record<string, string> = {
      'Slim-fit Oxford shirt': 'shirt',
      'Shirt dress with belt': 'dress',
      'Boot cut jeans': 'jeans',
      'T-shirt with bag print': 'tee',
      'Merino crew neck jumper': 'knit',
      'Ribbed roll neck jumper': 'roll',
      'Belt bag': 'bag',
      'Suit jacket': 'blazer',
      'Tailored suit trousers': 'trousers',
      'Samba OG shoes': 'sneaker',
      'Strickjacke mit Knöpfen': 'cardigan',
      Leinenhemd: 'shirt',
      Wollmantel: 'coat',
      'Veste en jean': 'jacket',
      'Pull en laine mérinos': 'knit',
      'Pantalon droit': 'trousers',
      'Camiseta básica': 'tee',
      'Ultra Light Down Gilet': 'gilet',
      'Padded jacket': 'jacket',
      Shacket: 'overshirt',
    };
    for (const [n, k] of Object.entries(t)) {
      expect(typeOf(n), n).toBe(k);
    }
    expect(typeOf('Gift card')).toBeNull();
  });
  test('things that are not clothes are left out, prints of them are not', () => {
    for (const n of [
      'Gift card',
      'Paper bag',
      'Eau de parfum 50ml',
      'Standard delivery',
      'Scented candle',
      'Beach towel',
    ]) {
      expect(notClothes(n), n).toBe(true);
    }
    for (const n of [
      'T-shirt with cat print',
      'Printed T-shirt with dog',
      'Leather belt',
      'Watch cap beanie',
    ]) {
      expect(notClothes(n), n).toBe(false);
    }
  });
  test('colours', () => {
    expect(colourIn('Slim jeans in dark blue')).toBe('Dark blue');
    expect(colourIn('Trench coat')).toBeNull();
    expect(hexOf('09 Black')).toBe('#1c1d21');
    expect(hexOf('Bleu marine')).toBe('#26304f');
    expect(hexOf('Zebra')).toBeNull();
    expect(describe('Breton stripe tee', 'Ecru and navy')).toMatchObject({
      type: 'tee',
      pattern: 'stripe',
      hex: '#f3f2ee',
    });
  });
  test('fibres add up or are not used, and the outer fabric counts', () => {
    expect(fibresIn('Outer shell: 80% wool, 20% polyamide. Lining: 100% polyester')).toEqual([
      { fibre: 'wool', pct: 80 },
      { fibre: 'polyamide', pct: 20 },
    ]);
    expect(fibresIn('95% coton biologique, 5% élasthanne')).toEqual([
      { fibre: 'organic cotton', pct: 95 },
      { fibre: 'elastane', pct: 5 },
    ]);
    expect(fibresIn('Baumwolle 100 %')).toEqual([{ fibre: 'cotton', pct: 100 }]);
    expect(fibresIn('30% off cotton')).toEqual([]);
  });
  test('care, money and sizes', () => {
    expect(careIn('Machine wash at 30°C. Do not tumble dry. Iron at 110°C')).toEqual({
      wash: 'machine',
      temp: 30,
      tumble: false,
      iron: 1,
      bleach: false,
    });
    expect(careIn('Dry clean only')?.wash).toBe('dryclean');
    expect(moneyIn('Total 1.299,00 € or £29.99').map(m => [m.price, m.currency])).toEqual([
      [1299, 'EUR'],
      [29.99, 'GBP'],
    ]);
    expect(sizeIn('Größe 38')).toBe('38');
    expect(sizeIn('Size W32 L34')).toBe('32/34');
    expect(sizeIn('Taille : M')).toBe('M');
  });
});
group('pages', () => {
  test('variants: the colour of this address, its sizes and stock', () => {
    const p = parseProduct(
      GROUP,
      'https://www2.hm.com/en_gb/productpage.1023456002.html?utm_source=x',
    )!.product;
    expect(p).toMatchObject({
      name: 'Regular Fit Oxford shirt',
      brand: 'H&M',
      colour: 'Light blue',
      price: 19.99,
      currency: 'GBP',
      inStock: true,
      code: '1023456002',
      shop: 'H&M',
      url: 'https://www2.hm.com/en_gb/productpage.1023456002.html',
      comp: [{ fibre: 'cotton', pct: 100 }],
      care: { wash: 'machine', temp: 40, tumble: false },
    });
    expect(p.sizes).toEqual([
      { size: 'S', inStock: false, price: 19.99 },
      { size: 'M', inStock: true, price: 19.99 },
    ]);
    expect(p.images[0]).toBe('https://www2.hm.com/img/blue.jpg');
  });
  test('page data: capitals are calmed, cents become pounds only when the page agrees', () => {
    const p = parseProduct(
      STATE,
      'https://www.zara.com/uk/en/slim-fit-jeans-p05575350.html?v1=99&utm_medium=a',
    )!.product;
    expect(p).toMatchObject({
      name: 'Slim fit jeans',
      brand: 'Zara',
      colour: 'Black',
      price: 35.99,
      currency: 'GBP',
      code: '5575/350',
      url: 'https://www.zara.com/uk/en/slim-fit-jeans-p05575350.html?v1=99',
      comp: [
        { fibre: 'cotton', pct: 98 },
        { fibre: 'elastane', pct: 2 },
      ],
    });
    expect(p.sizes).toEqual([
      { size: '30', inStock: true },
      { size: '32', inStock: false },
    ]);
  });
  test('microdata: sale price, old price, upper material rather than lining', () => {
    expect(parseProduct(MICRO, 'https://www.northcote.example/boots')!.product).toMatchObject({
      name: 'Leather Chelsea boots',
      brand: 'Northcote',
      colour: 'Dark brown',
      price: 165,
      was: 220,
      currency: 'EUR',
      inStock: true,
      comp: [{ fibre: 'leather', pct: 100 }],
    });
  });
  test('a list of products is not a product, and broken data does not throw', () => {
    expect(parseProduct(LISTING, 'https://x.example/shirts')).toBeNull();
    expect(
      parseProduct(
        '<script type="application/ld+json">{oops</script><title>x</title>',
        'https://x.example/',
      ),
    ).toBeNull();
  });
  test('names, addresses, codes, shops', () => {
    expect(tidyName('Oxford shirt - White - Men - ARKET GB', 'Arket', 'Arket', 'White')).toBe(
      'Oxford shirt',
    );
    expect(tidyName("Men's Heavyweight Tee | Gap", 'Gap', 'Gap')).toBe('Heavyweight Tee');
    expect(tidyUrl('https://a.com/p?gclid=1&color=09#x')).toBe('https://a.com/p?color=09');
    expect(codeIn('https://www.uniqlo.com/uk/en/products/E455365-000/00?colorDisplayCode=09')).toBe(
      '455365',
    );
    expect(codeIn('https://www.nike.com/gb/t/air-force-1-abc/CW2288-111')).toBe('CW2288-111');
    expect(codeIn('https://www.arket.com/en-gb/product/oxford-shirt-1123456001/')).toBe(
      '1123456001',
    );
    expect(codeOf('422992')).toMatchObject({
      kind: 'uniqlo',
      urls: ['https://www.uniqlo.com/uk/en/products/E422992-000/00'],
    });
    expect(codeOf('7545/300/403')).toMatchObject({ kind: 'zara' });
    expect(codeOf('Art. No. 1023456002', 'DE')).toMatchObject({
      kind: 'hm',
      urls: ['https://www2.hm.com/de_de/productpage.1023456002.html'],
    });
    expect(codeOf('CW2288 111')).toMatchObject({ kind: 'nike', code: 'CW2288-111' });
    expect(codeOf('5901234123457')).toMatchObject({ kind: 'ean' });
    expect(codeOf('5901234123458')).toBeNull();
    expect(codeOf('black oxford shirt')).toBeNull();
    expect(codeOf('Uniqlo 450531 navy')).toMatchObject({
      kind: 'uniqlo',
      code: '450531',
      shop: 'Uniqlo',
    });
    expect(codeOf('arket 1023456002')).toMatchObject({ shop: 'Arket', urls: [] });
    expect(codeOf('Mango 450531 shirt')).toMatchObject({ shop: 'Mango', urls: [] });
    expect(codeOf('levis 501 jeans')).toBeNull();
    expect(shopOf('order.mail.zara.com').name).toBe('Zara');
    expect(shopOf('www.zalando.co.uk')).toMatchObject({ name: 'Zalando', own: false });
    expect(shopOf('www.fine-knits.co.uk').name).toBe('Fine knits');
    expect(shopNamed('zara oxford shirt')?.name).toBe('Zara');
    expect(shopNamed('the next gap')).toBeUndefined();
  });
});
group('fetching', () => {
  let r: Dresser;
  let dir: string;
  let c: FakeAI;
  let s: FakeShop;
  const keep = { ...process.env };
  beforeEach(async () => {
    c = await startFakeAI();
    s = await startFakeShop();
    process.env.ANTHROPIC_BASE_URL = c.url;
    process.env.DRESSER_ALLOW_PRIVATE_FETCH = '1';
    delete process.env.ANTHROPIC_API_KEY;
    dir = mkdtempSync(join(tmpdir(), 'dresser-'));
    const { build } = await import('../../../server/app.ts');
    r = await build({ db: ':memory:', dir, quiet: true, modules: [] });
  });
  afterEach(async () => {
    await r.app.close();
    await c.close();
    await s.close();
    rmSync(dir, { recursive: true, force: true });
    process.env = { ...keep };
  });
  const facts = {
    found: true,
    name: 'Oxford shirt',
    brand: 'Zara',
    colour: 'Sky blue',
    price: 29.99,
    currency: 'GBP',
    composition: '100% cotton',
    care: null,
    code: '7545/300',
    sizes: ['M'],
    images: [],
  };
  test('a Shopify shop gives every size and its stock', async () => {
    const f = await readProduct(r, s.url + '/products/field-jumper?variant=1');
    expect(f).toMatchObject({
      state: 'ok',
      product: {
        name: 'Field Jumper',
        colour: 'Moss',
        price: 95,
        was: 120,
        sizes: [
          { size: 'M', inStock: false },
          { size: 'L', inStock: true },
        ],
        comp: [{ fibre: 'wool', pct: 100 }],
        care: { wash: 'hand' },
      },
    });
  });
  test('says why a page could not be read', async () => {
    for (const [p, st] of [
      ['/walled', 'blocked'],
      ['/quiet-wall', 'blocked'],
      ['/nothing', 'gone'],
      ['/broken', 'down'],
      ['/shirts', 'other'],
    ]) {
      expect(await readProduct(r, s.url + p), p).toMatchObject({ state: st });
    }
    expect(c.calls).toHaveLength(0);
  });
  test('a blocked page is looked up by search when there is a key, on that shop only, and never for a page that is gone', async () => {
    process.env.ANTHROPIC_API_KEY = 'fake';
    c.answers['link:product'] = facts;
    const f = await readProduct(r, s.url + '/walled');
    expect(f).toMatchObject({
      state: 'ok',
      product: { how: 'search', price: 29.99, comp: [{ fibre: 'cotton', pct: 100 }] },
    });
    expect(c.calls[0].web).toMatchObject({ allowed_domains: ['127.0.0.1'] });
    if (f.state === 'ok') {
      expect(toItem(f.product).unsure).toEqual(expect.arrayContaining(['price', 'comp']));
    }
    await readProduct(r, s.url + '/nothing');
    await readProduct(r, s.url + '/walled', { web: false });
    expect(c.calls).toHaveLength(1);
    c.answers['link:product'] = { ...facts, found: false, name: null };
    expect(await readProduct(r, s.url + '/walled')).toMatchObject({ state: 'blocked' });
  });
  test('candidates are checked: made-up addresses are dropped, pictures are stored here', async () => {
    process.env.ANTHROPIC_API_KEY = 'fake';
    const m = {
      brand: null,
      image: null,
      price: null,
      currency: null,
      colour: null,
      code: null,
      why: 'Same code',
    };
    c.answers['link:search'] = {
      matches: [
        { ...m, name: 'Shirt', url: s.url + '/en_gb/productpage.1023456002.html' },
        { ...m, name: 'Ghost', url: s.url + '/made-up' },
        {
          ...m,
          name: 'Walled shirt',
          url: s.url + '/walled',
          image: s.url + '/img/white.jpg',
          price: 12,
        },
        { ...m, name: 'Bad', url: 'javascript:alert(1)' },
      ],
    };
    const l = await findProducts(r, '1023456002', codeOf('1023456002'));
    expect(l.map(x => x.name)).toEqual(['Regular Fit Oxford shirt', 'Walled shirt']);
    for (const x of l) {
      expect(r.media.row(x.image!)).toBeTruthy();
    }
    expect(c.calls[0].web).toMatchObject({ user_location: { country: 'GB' } });
  });
  test('tracking pixels, blanks and logos are never taken for a garment', async () => {
    expect(looksLikePicture('https://a.com/open.gif?u=1')).toBe(false);
    expect(looksLikePicture('https://a.com/img/logo.png')).toBe(false);
    expect(largerAddresses('https://a.com/i.jpg?imwidth=120')).toEqual([
      'https://a.com/i.jpg?imwidth=1200',
      'https://a.com/i.jpg?imwidth=120',
    ]);
    expect(await shopPicture(r, [s.url + '/o.png', s.url + '/img/blank.png'])).toBeNull();
    const id = await shopPicture(r, [s.url + '/o.png', s.url + '/img/blue.jpg?w=100']);
    expect(r.media.row(id!)).toMatchObject({ kind: 'shop', w: 600 });
    expect(s.seen).toContain('/img/blue.jpg?w=1200');
  });
  test('pasted page text works without a key, and copied words from Claude must really be there', async () => {
    const text =
      'ARKET\nWaffle Jumper\n£69.00\nColour: Oatmeal\nComposition\n60% cotton, 40% acrylic\nMachine wash at 30°\nYou may also like\nLinen shirt £59.00';
    expect((await productFromText(r, text)).product).toMatchObject({
      name: 'Waffle Jumper',
      price: 69,
      currency: 'GBP',
      colour: 'Oatmeal',
      brand: 'Arket',
      comp: [
        { fibre: 'cotton', pct: 60 },
        { fibre: 'acrylic', pct: 40 },
      ],
      care: { temp: 30 },
    });
    process.env.ANTHROPIC_API_KEY = 'fake';
    c.answers['link:product'] = {
      ...facts,
      name: 'Waffle jumper',
      brand: 'Arket',
      composition: '100% cashmere',
      price: 5,
    };
    const p = (await productFromText(r, text)).product!;
    expect(p.comp).toEqual([
      { fibre: 'cotton', pct: 60 },
      { fibre: 'acrylic', pct: 40 },
    ]);
    expect(p.price).toBeUndefined();
  });
  test('facts from the person, a label or an order are kept', () => {
    const { item } = toItem(
      {
        name: 'Shirt',
        brand: 'Zara',
        price: 20,
        sizes: [],
        comp: [{ fibre: 'cotton', pct: 100 }],
        images: [],
        url: 'https://z.com/',
        shop: 'Zara',
        how: 'page',
      },
      { price: 29, comp: [{ fibre: 'linen', pct: 100 }], src: { price: 'order', comp: 'label' } },
    );
    expect(item).toMatchObject({
      price: 29,
      comp: [{ fibre: 'linen', pct: 100 }],
      brand: 'Zara',
      src: { price: 'order', comp: 'label', brand: 'shop' },
    });
  });
});

group('shapes seen on real shop pages', () => {
  const page = (head: string, body = '') =>
    `<html><head>${head}</head><body><main>${body}</main></body></html>`;
  const filler = 'x'.repeat(90);
  test('prices that name their currency, pictures by colour code, washing words (Uniqlo style)', () => {
    const state = {
      filler,
      entity: {
        p: {
          name: 'Merino Crew Neck Jumper',
          productId: 'E450535-000',
          prices: {
            base: { currency: { code: 'GBP' }, value: 34.9 },
            promo: { currency: { code: 'GBP' }, value: 24.9 },
          },
          careInstruction: '<br>',
          washingInformation:
            'Machine wash up to 40 degrees, gentle cycle, Dry Clean, Not suitable for tumble-drying.',
          colors: [
            { code: 'COL07', displayCode: '07', name: 'GREY' },
            { code: 'COL69', displayCode: '69', name: 'NAVY' },
          ],
          images: {
            chip: { '69': 'https://i.example/chip/69.jpg' },
            main: {
              '07': { image: 'https://i.example/07.jpg' },
              '69': { image: 'https://i.example/69.jpg' },
            },
          },
          sizes: [{ name: 'S' }, { name: 'M' }],
        },
      },
    };
    const html = page(
      `<meta property="og:image" content="https://i.example/07.jpg"><script>window.__PRELOADED_STATE__ = ${JSON.stringify(state)}</script>`,
      '<h1>Merino Crew Neck Jumper</h1>',
    );
    const any = parseProduct(html, 'https://www.uniqlo.com/uk/en/products/E450535-000/00')!.product;
    expect(any).toMatchObject({
      price: 24.9,
      was: 34.9,
      currency: 'GBP',
      care: { wash: 'machine', temp: 40, tumble: false },
    });
    expect(any.colour).toBeUndefined();
    expect(any.colours).toHaveLength(2);
    expect(picturesOf(any, 'Navy')).toEqual(['https://i.example/69.jpg']);
    expect(picturesOf(any, 'Orange')).toEqual([]);
    expect(picturesOf(any)).toEqual(['https://i.example/07.jpg']);
    const navy = parseProduct(
      html,
      'https://www.uniqlo.com/uk/en/products/E450535-000/00?colorDisplayCode=69',
    )!.product;
    expect(navy.colour).toBe('Navy');
    expect(navy.images[0]).toBe('https://i.example/69.jpg');
  });
  test('price and stock kept in a quoted string beside the product (ASOS style)', () => {
    const live = [
      {
        productId: 212166678,
        productPrice: { current: { value: 34 }, previous: { value: 40 }, currency: 'GBP' },
        variants: [
          { id: 1, isInStock: true },
          { id: 2, isInStock: false },
        ],
      },
      { productId: 9, productPrice: { current: { value: 12 }, currency: 'GBP' }, variants: [] },
    ];
    const p = {
      id: 212166678,
      name: 'ASOS DESIGN oversized twill shirt in dark green',
      brandName: 'ASOS DESIGN',
      variants: [
        { variantId: 1, size: 'M - Chest 38-40', brandSize: 'M', colour: 'DARK GREEN' },
        { variantId: 2, size: 'L - Chest 42-44', brandSize: 'L', colour: 'DARK GREEN' },
      ],
      images: [{ url: 'https://i.example/a.jpg' }],
    };
    expect(
      parseProduct(
        page(
          `<script>window.asos.pdp.config.product = ${JSON.stringify(p)};window.asos.pdp.config.stockPriceResponse = '${JSON.stringify(live)}';</script>`,
        ),
        'https://www.asos.com/asos-design/x/prd/212166678',
      )!.product,
    ).toMatchObject({
      brand: 'ASOS DESIGN',
      price: 34,
      was: 40,
      currency: 'GBP',
      sizes: [
        { size: 'M', inStock: true },
        { size: 'L', inStock: false },
      ],
    });
  });
  test('fabric in a closed section, a colour code after the main address, a group whose picture is another colour', () => {
    const shut = parseProduct(
      page(
        '<meta property="og:type" content="product"><meta property="og:title" content="Linen blend shirt">',
        '<h1>Linen blend shirt</h1><div aria-hidden="true"><dl><dt>Outer fabric</dt><dd>70% cotton, 30% linen</dd><dt>Care</dt><dd>Wash at 40°C, professional dry clean, do not bleach</dd></dl></div>',
      ),
      'https://shop.example/a',
    )!.product;
    expect(shut).toMatchObject({
      comp: [
        { fibre: 'cotton', pct: 70 },
        { fibre: 'linen', pct: 30 },
      ],
      care: { wash: 'machine', temp: 40 },
    });
    const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
    const nike = parseProduct(
      page(
        ld({
          '@type': 'Product',
          name: "Nike Air Max 90 Drift Men's Shoes",
          brand: 'Nike',
          color: 'Black/Anthracite/Bright Ceramic',
        }) + '<link rel="canonical" href="https://www.nike.com/gb/t/air-max-90-yx">',
      ),
      'https://www.nike.com/gb/t/air-max-90-yx/IO1908-001',
    )!.product;
    expect(nike).toMatchObject({
      name: 'Air Max 90 Drift',
      colour: 'Black and anthracite',
      code: 'IO1908-001',
      url: 'https://www.nike.com/gb/t/air-max-90-yx/IO1908-001',
    });
    const group = parseProduct(
      page(
        ld({
          '@type': 'ProductGroup',
          name: 'The Flannel Shirt',
          url: 'https://s.example/flannel-grey',
          image: ['https://i.example/grey.jpg'],
          hasVariant: [
            {
              '@type': 'Product',
              name: 'The Flannel Shirt',
              color: 'Navy',
              image: ['https://i.example/navy.jpg'],
            },
          ],
        }),
      ),
      'https://s.example/flannel-grey',
    )!.product;
    expect(group.images).toEqual(['https://i.example/grey.jpg']);
  });
});
