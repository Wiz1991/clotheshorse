// What is read from invented shop pages in the shapes that real shops use.
import { describe, expect, it } from 'vitest';
import { picturesOf } from '../../../server/modules/imports/product/garment-pictures.ts';
import { parseProduct } from '../../../server/modules/imports/product/parse-product.ts';
import { toItem } from '../../../server/modules/imports/product/to-item.ts';
import { GROUP, LISTING, MICRO, STATE } from '../../fakes/shop.ts';

const productOn = (html: string, url: string) => parseProduct(html, url)!.product;

const aPage = (head: string, body = '') =>
  `<html><head>${head}</head><body><main>${body}</main></body></html>`;
const jsonLd = (data: object) =>
  `<script type="application/ld+json">${JSON.stringify(data)}</script>`;

describe('a page with every variant in its data, as at H&M', () => {
  const product = productOn(
    GROUP,
    'https://www2.hm.com/en_gb/productpage.1023456002.html?utm_source=x',
  );

  it('gives the colour of this address, with its price, fabric and care', () => {
    expect(product).toMatchObject({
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
    expect(product.images[0]).toBe('https://www2.hm.com/img/blue.jpg');
  });

  it('gives the sizes and the stock of that colour only', () => {
    expect(product.sizes).toEqual([
      { size: 'S', inStock: false, price: 19.99 },
      { size: 'M', inStock: true, price: 19.99 },
    ]);
  });
});

describe('a page with its data in a script, as at Zara', () => {
  const product = productOn(
    STATE,
    'https://www.zara.com/uk/en/slim-fit-jeans-p05575350.html?v1=99&utm_medium=a',
  );

  it('calms capitals, and turns cents into pounds because the page shows that price', () => {
    expect(product).toMatchObject({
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
  });

  it('gives the sizes with their stock', () => {
    expect(product.sizes).toEqual([
      { size: '30', inStock: true },
      { size: '32', inStock: false },
    ]);
  });
});

describe('a page with microdata', () => {
  it('gives the sale price and the old one, and the upper material rather than the lining', () => {
    expect(productOn(MICRO, 'https://www.northcote.example/boots')).toMatchObject({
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
});

describe('a page without a product', () => {
  it('is a list of several', () => {
    expect(parseProduct(LISTING, 'https://x.example/shirts')).toBeNull();
  });

  it('or one with broken data, which does not throw', () => {
    const broken = '<script type="application/ld+json">{oops</script><title>x</title>';

    expect(parseProduct(broken, 'https://x.example/')).toBeNull();
  });
});

describe('a page that sells several colours, as at Uniqlo', () => {
  const ADDRESS = 'https://www.uniqlo.com/uk/en/products/E450535-000/00';
  const GREY_PICTURE = 'https://i.example/07.jpg';
  const NAVY_PICTURE = 'https://i.example/69.jpg';
  const state = {
    filler: 'x'.repeat(90),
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
          main: { '07': { image: GREY_PICTURE }, '69': { image: NAVY_PICTURE } },
        },
        sizes: [{ name: 'S' }, { name: 'M' }],
      },
    },
  };
  const html = aPage(
    `<meta property="og:image" content="${GREY_PICTURE}"><script>window.__PRELOADED_STATE__ = ${JSON.stringify(state)}</script>`,
    '<h1>Merino Crew Neck Jumper</h1>',
  );

  it('gives prices that name their own currency, and the washing words', () => {
    expect(productOn(html, ADDRESS)).toMatchObject({
      price: 24.9,
      was: 34.9,
      currency: 'GBP',
      care: { wash: 'machine', temp: 40, tumble: false },
    });
  });

  it('names no colour when the address does not, but has the picture of each', () => {
    const product = productOn(html, ADDRESS);

    expect(product.colour).toBeUndefined();
    expect(product.colours).toHaveLength(2);
    expect(picturesOf(product, 'Navy')).toEqual([NAVY_PICTURE]);
    expect(picturesOf(product, 'Orange')).toEqual([]);
    expect(picturesOf(product)).toEqual([GREY_PICTURE]);
  });

  it('gives the colour that the address names, with its picture', () => {
    const product = productOn(html, `${ADDRESS}?colorDisplayCode=69`);

    expect(product.colour).toBe('Navy');
    expect(product.images[0]).toBe(NAVY_PICTURE);
  });
});

describe('a page with price and stock beside the product, as at ASOS', () => {
  it('brings them together', () => {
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
    const shirt = {
      id: 212166678,
      name: 'ASOS DESIGN oversized twill shirt in dark green',
      brandName: 'ASOS DESIGN',
      variants: [
        { variantId: 1, size: 'M - Chest 38-40', brandSize: 'M', colour: 'DARK GREEN' },
        { variantId: 2, size: 'L - Chest 42-44', brandSize: 'L', colour: 'DARK GREEN' },
      ],
      images: [{ url: 'https://i.example/a.jpg' }],
    };
    const html = aPage(
      `<script>window.asos.pdp.config.product = ${JSON.stringify(shirt)};window.asos.pdp.config.stockPriceResponse = '${JSON.stringify(live)}';</script>`,
    );

    expect(productOn(html, 'https://www.asos.com/asos-design/x/prd/212166678')).toMatchObject({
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
});

describe('other things that real pages do', () => {
  it('reads the fabric and the care in a closed section', () => {
    const html = aPage(
      '<meta property="og:type" content="product"><meta property="og:title" content="Linen blend shirt">',
      '<h1>Linen blend shirt</h1><div aria-hidden="true"><dl><dt>Outer fabric</dt><dd>70% cotton, 30% linen</dd><dt>Care</dt><dd>Wash at 40°C, professional dry clean, do not bleach</dd></dl></div>',
    );

    expect(productOn(html, 'https://shop.example/a')).toMatchObject({
      comp: [
        { fibre: 'cotton', pct: 70 },
        { fibre: 'linen', pct: 30 },
      ],
      care: { wash: 'machine', temp: 40 },
    });
  });

  it('keeps the code of the colour when the page gives an address without it', () => {
    const html = aPage(
      jsonLd({
        '@type': 'Product',
        name: "Nike Air Max 90 Drift Men's Shoes",
        brand: 'Nike',
        color: 'Black/Anthracite/Bright Ceramic',
      }) + '<link rel="canonical" href="https://www.nike.com/gb/t/air-max-90-yx">',
    );

    expect(productOn(html, 'https://www.nike.com/gb/t/air-max-90-yx/IO1908-001')).toMatchObject({
      name: 'Air Max 90 Drift',
      colour: 'Black and anthracite',
      code: 'IO1908-001',
      url: 'https://www.nike.com/gb/t/air-max-90-yx/IO1908-001',
    });
  });

  it('takes the picture of the group when the only variant shows another colour', () => {
    const name = 'The Flannel Shirt';
    const html = aPage(
      jsonLd({
        '@type': 'ProductGroup',
        name,
        url: 'https://s.example/flannel-grey',
        image: ['https://i.example/grey.jpg'],
        hasVariant: [
          { '@type': 'Product', name, color: 'Navy', image: ['https://i.example/navy.jpg'] },
        ],
      }),
    );

    const { images } = productOn(html, 'https://s.example/flannel-grey');

    expect(images).toEqual(['https://i.example/grey.jpg']);
  });
});

describe('a product added to an item', () => {
  it('leaves the facts from the person, a label or an order as they are', () => {
    const product = {
      name: 'Shirt',
      brand: 'Zara',
      price: 20,
      sizes: [],
      comp: [{ fibre: 'cotton', pct: 100 }],
      images: [],
      url: 'https://z.com/',
      shop: 'Zara',
      how: 'page' as const,
    };

    const { item } = toItem(product, {
      price: 29,
      comp: [{ fibre: 'linen', pct: 100 }],
      src: { price: 'order', comp: 'label' },
    });

    expect(item).toMatchObject({
      price: 29,
      comp: [{ fibre: 'linen', pct: 100 }],
      brand: 'Zara',
      src: { price: 'order', comp: 'label', brand: 'shop' },
    });
  });
});
