// Opening shop pages over the network, with a search by a model where a shop keeps servers out.
import { beforeEach, describe, expect, it } from 'vitest';
import { productFromText } from '../../../server/modules/imports/product/product-in-text.ts';
import { readProduct } from '../../../server/modules/imports/product/read-product.ts';
import { shopPicture } from '../../../server/modules/imports/product/shop-pictures.ts';
import { toItem } from '../../../server/modules/imports/product/to-item.ts';
import { codeOf } from '../../../server/modules/imports/product-code.ts';
import { findProducts } from '../../../server/modules/imports/product-finder/product-finder.agent.ts';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';

let dresser: Shopping;
beforeEach(async () => {
  dresser = await startShopping();
});

const at = (path: string) => dresser.shop.url + path;
const read = (path: string, options?: { web?: boolean }) =>
  readProduct(dresser.server, at(path), options);

/** What a model says about one product. */
const FACTS = {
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

describe('opening the page of a product', () => {
  it('gets every size and its stock from a Shopify shop', async () => {
    expect(await read('/products/field-jumper?variant=1')).toMatchObject({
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

  it.each([
    ['/walled', 'blocked'],
    ['/quiet-wall', 'blocked'],
    ['/nothing', 'gone'],
    ['/broken', 'down'],
    ['/shirts', 'other'],
  ])('says why %s could not be read: %s', async (path, state) => {
    expect(await read(path)).toMatchObject({ state });
    expect(dresser.ai.calls).toHaveLength(0);
  });
});

describe('with a model that can search', () => {
  beforeEach(() => {
    dresser.useAI();
    dresser.ai.answers['link:product'] = FACTS;
  });

  it('looks a blocked page up, on that shop only, and marks what may be out of date', async () => {
    const found = await read('/walled');

    expect(found).toMatchObject({
      state: 'ok',
      product: { how: 'search', price: 29.99, comp: [{ fibre: 'cotton', pct: 100 }] },
    });
    expect(dresser.ai.calls[0].web).toMatchObject({ allowed_domains: ['127.0.0.1'] });
    const { unsure } = toItem(found.state === 'ok' ? found.product : expect.fail());
    expect(unsure).toEqual(expect.arrayContaining(['price', 'comp']));
  });

  it('does not search for a page that is gone, or when that is not wanted', async () => {
    await read('/nothing');
    await read('/walled', { web: false });

    expect(dresser.ai.calls).toHaveLength(0);
  });

  it('still says that the page is blocked when the search finds nothing', async () => {
    dresser.ai.answers['link:product'] = { ...FACTS, found: false, name: null };

    expect(await read('/walled')).toMatchObject({ state: 'blocked' });
  });

  it('checks what a search by code found: made-up addresses are dropped, pictures are stored here', async () => {
    const aMatch = (details: object) => ({
      brand: null,
      image: null,
      price: null,
      currency: null,
      colour: null,
      code: null,
      composition: null,
      why: 'Same code',
      ...details,
    });
    dresser.ai.answers['link:search'] = {
      matches: [
        aMatch({ name: 'Shirt', url: at('/en_gb/productpage.1023456002.html') }),
        aMatch({ name: 'Ghost', url: at('/made-up') }),
        aMatch({
          name: 'Walled shirt',
          url: at('/walled'),
          image: at('/img/white.jpg'),
          price: 12,
        }),
        aMatch({ name: 'Bad', url: 'javascript:alert(1)' }),
      ],
    };

    const found = await findProducts(dresser.server, '1023456002', codeOf('1023456002'));

    expect(found.map(({ name }) => name)).toEqual(['Regular Fit Oxford shirt', 'Walled shirt']);
    for (const { image } of found) {
      expect(dresser.server.media.row(image!)).toBeTruthy();
    }
    expect(dresser.ai.calls[0].web).toMatchObject({ user_location: { country: 'GB' } });
  });
});

describe('downloading a picture', () => {
  it('never takes a tracking pixel or a blank for a garment', async () => {
    const picture = await shopPicture(dresser.server, [at('/o.png'), at('/img/blank.png')]);

    expect(picture).toBeNull();
  });

  it('takes the real one, in a useful size', async () => {
    const pictures = [at('/o.png'), at('/img/blue.jpg?w=100')];

    const picture = await shopPicture(dresser.server, pictures);

    expect(dresser.server.media.row(picture!)).toMatchObject({ kind: 'shop', w: 600 });
    expect(dresser.shop.seen).toContain('/img/blue.jpg?w=1200');
  });
});

describe('page text that somebody pasted', () => {
  const TEXT =
    'ARKET\nWaffle Jumper\n£69.00\nColour: Oatmeal\nComposition\n60% cotton, 40% acrylic\nMachine wash at 30°\nYou may also like\nLinen shirt £59.00';
  const COTTON_AND_ACRYLIC = [
    { fibre: 'cotton', pct: 60 },
    { fibre: 'acrylic', pct: 40 },
  ];

  it('is read without a key', async () => {
    const { product } = await productFromText(dresser.server, TEXT);

    expect(product).toMatchObject({
      name: 'Waffle Jumper',
      price: 69,
      currency: 'GBP',
      colour: 'Oatmeal',
      brand: 'Arket',
      comp: COTTON_AND_ACRYLIC,
      care: { temp: 30 },
    });
  });

  it('must really hold the words and the price that a model says it copied', async () => {
    dresser.useAI();
    dresser.ai.answers['link:product'] = {
      ...FACTS,
      name: 'Waffle jumper',
      brand: 'Arket',
      composition: '100% cashmere',
      price: 5,
    };

    const { product } = await productFromText(dresser.server, TEXT);

    expect(product!.comp).toEqual(COTTON_AND_ACRYLIC);
    expect(product!.price).toBeUndefined();
  });
});
