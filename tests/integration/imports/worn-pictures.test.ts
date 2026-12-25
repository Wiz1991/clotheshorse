// Shops that show a garment on somebody: the picture of the garment alone is found when there is one, and made when there is none.
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { as, OWNER } from '../../../server/core/user.ts';
import { inColour, look, pick, siblings } from '../../../server/modules/imports/gallery.ts';
import { runLift } from '../../../server/modules/imports/intake/lift-job.ts';
import { garmentPicture } from '../../../server/modules/imports/product/garment-pictures.ts';
import type { Product } from '../../../server/modules/imports/product/product-types.ts';
import { liftPrompt } from '../../../server/modules/pictures/lift/lift.prompt.ts';
import { Away } from '../../../server/storage/storage.ts';
import type { Draft } from '../../../shared/types.ts';
import type { Call } from '../../fakes/ai.ts';
import { figure, shirt } from '../../fakes/drawn.ts';
import { type FakePictures, startFakePictures } from '../../fakes/pictures.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';

const GREEN = '#5f7d70';
const DARK_RED = '#7a2f35';
const LIGHT_GROUND = '#efefed';

const onSomebody = (face: 'a' | 'b' = 'a') => figure({ top: GREEN, face, wall: '#e9e9e7' });
const byItself = (fill = GREEN) => shirt({ fill, ground: LIGHT_GROUND });
const closeUp = async () =>
  sharp(await byItself())
    .extract({ left: 380, top: 420, width: 240, height: 300 })
    .resize(800, 1000)
    .png()
    .toBuffer();
/** Several pictures beside or over each other on one light ground. */
const together = (width: number, pictures: { input: Buffer; left: number }[]) =>
  sharp({ create: { width, height: 1200, channels: 3, background: LIGHT_GROUND } })
    .composite(pictures.map(picture => ({ ...picture, top: 0 })))
    .png()
    .toBuffer();

describe('finding the pictures of a product on its page', () => {
  const MAIN = 'https://cdn.shop.example/goods/489429/item/us_57_489429_3x4.jpg?width=400';

  it('takes every picture of the product once, and none of other products', () => {
    const page = `
      <img src="${MAIN}">
      <img src="https://cdn.shop.example/goods/489429/chip/57_489429_chip.jpg">
      <script>{
        "a":"https:\\u002F\\u002Fcdn.shop.example\\u002Fgoods\\u002F489429\\u002Fsub\\u002Fus_489429_sub3_3x4.jpg",
        "b":"https:\\/\\/cdn.shop.example\\/goods\\/489429\\/sub\\/us_489429_sub3_3x4.jpg?width=600"
      }</script>
      <a href="https://shop.example/products/489429/00">x</a>
      <img src="//cdn.shop.example/goods/489429/sub/us_489429_sub14_3x4.jpg">
      <img src="https://cdn.shop.example/goods/470000/item/us_09_470000.jpg">
      <img src="https://ads.example/489429.jpg">`;

    expect(siblings(page, [MAIN], [], '489429')).toEqual([
      'https://cdn.shop.example/goods/489429/sub/us_489429_sub3_3x4.jpg',
      'https://cdn.shop.example/goods/489429/sub/us_489429_sub14_3x4.jpg',
    ]);
  });

  it('takes only pictures described with its name when there is no number to go by', () => {
    const found = siblings(
      '<img src="https://a.example/x.jpg">',
      ['https://a.example/front.jpg'],
      ['https://a.example/back.jpg'],
    );

    expect(found).toEqual(['https://a.example/back.jpg']);
  });

  describe('in the colour that the address of the page names', () => {
    const BLUE = 'https://i.example/450535/goods_12_450535_3x4.jpg';
    const PICTURES = [
      'https://i.example/450535/goods_38_450535_3x4.jpg',
      BLUE,
      'https://i.example/450535/sub/goods_450535_sub12.jpg',
    ];

    it('takes the picture with the number of that colour', () => {
      const page = 'https://s.example/E450535-000?colorDisplayCode=12';

      expect(inColour(page, PICTURES, '450535')).toEqual([BLUE]);
    });

    it('takes none when the address names no colour', () => {
      expect(inColour('https://s.example/E450535-000', PICTURES, '450535')).toEqual([]);
    });
  });
});

describe('telling a garment by itself from anything else', () => {
  it.each([
    ['green', GREEN, LIGHT_GROUND],
    ['nearly white', '#f4f1ea', '#c9ccd0'],
    ['black', '#1b1b1d', LIGHT_GROUND],
    ['pink', '#e39aa6', LIGHT_GROUND],
    ['the colour of skin', '#c99a78', LIGHT_GROUND],
  ])('recognises one that is %s', async (_, fill, ground) => {
    expect((await look(await shirt({ fill, ground }), 'tee')).alone).toBe(true);
  });

  it('is not misled by somebody wearing it', async () => {
    expect((await look(await onSomebody(), 'tee')).alone).toBe(false);
  });

  it('is not misled by a close-up', async () => {
    expect((await look(await closeUp(), 'tee')).alone).toBe(false);
  });

  it('is not misled by two garments side by side', async () => {
    const two = await together(2000, [
      { input: await byItself(), left: 0 },
      { input: await byItself(DARK_RED), left: 1000 },
    ]);

    expect(await look(two, 'tee')).toMatchObject({ alone: false, why: 'several' });
  });

  it('is not misled by a fan of the same garment in several colours', async () => {
    const fan = await together(1500, [
      { input: await shirt({ fill: '#b5202c' }), left: 0 },
      { input: await shirt({ fill: '#1f2a44' }), left: 500 },
      { input: await shirt({ fill: GREEN }), left: 250 },
    ]);

    expect((await look(fan, 'tee')).alone).toBe(false);
  });
});

describe('choosing a picture without a model', () => {
  const dresser = { log: { info() {} } } as unknown as Dresser;
  const TEE = { type: 'tee' } as const;
  const WITHOUT_ASKING = true;

  it('takes the garment by itself wherever it is in the list, but not in another colour', async () => {
    const pictures = [
      await onSomebody(),
      await closeUp(),
      await byItself(DARK_RED),
      await byItself(),
    ];

    expect(await pick(dresser, pictures, TEE, 1)).toMatchObject({ main: 3, worn: false });
  });

  it('still gives one when none is certain', async () => {
    const pictures = [await onSomebody(), await closeUp(), await byItself(DARK_RED)];

    expect(await pick(dresser, pictures, TEE, 1, WITHOUT_ASKING)).toMatchObject({
      main: expect.any(Number),
    });
  });

  it('says when somebody wears it', async () => {
    const choice = await pick(dresser, [await onSomebody()], TEE, 1, WITHOUT_ASKING);

    expect(choice.worn).toBe(true);
  });

  it('rather takes somebody wearing it than the wrong colour', async () => {
    const pictures = [await onSomebody(), await byItself(DARK_RED)];

    expect(await pick(dresser, pictures, TEE, 1, WITHOUT_ASKING)).toMatchObject({
      main: 0,
      worn: true,
    });
  });
});

describe('what the picture service is asked to make', () => {
  const prompt = liftPrompt(
    { type: 'jacket', name: 'Down Parka <b>', colour: 'Olive', pattern: 'check', hex: '#45463c' },
    { views: 2, parts: ['1 hood'], wrong: ['Hood: missing'] },
  );

  it('names the garment, its pattern and its parts', () => {
    expect(prompt).toMatch(/olive checked .*jacket/);
    expect(prompt).toContain('Keep the checks exactly');
    expect(prompt).toContain('It has: 1 hood');
  });

  it('leaves out the person and other clothes', () => {
    expect(prompt).toContain('no skin, hair, hands');
    expect(prompt).toContain('every other piece of clothing');
  });

  it('says what was wrong the last time', () => {
    expect(prompt).toContain('Hood missing');
  });

  it('has no markup from the name of the product', () => {
    expect(prompt).not.toContain('<b>');
  });
});

describe('adding a garment from a shop that shows it on somebody', () => {
  const PAGE = '/p/7654321';
  const FRONT = '/img/7654321-1.png';
  const BACK = '/img/7654321-2.png';
  let dresser: Shopping;
  let pictures: FakePictures;
  /** What the model says about the next pictures that were made, first one first. After that they are fine. */
  let verdicts: object[];

  const LOOKS_THE_SAME = {
    person: false,
    others: false,
    parts: [{ part: 'Collar', same: true, note: null }],
    overall: 'same',
  };
  const SHOWS_THE_PERSON = { ...LOOKS_THE_SAME, person: true };
  const HAS_ANOTHER_COLLAR = {
    ...LOOKS_THE_SAME,
    parts: [{ part: 'Collar', same: false, note: 'V instead of round' }],
    overall: 'different',
  };
  const WORN_FRONT_AND_BACK = {
    pictures: [
      {
        n: 1,
        shows: 'worn',
        side: 'front',
        whole: true,
        same_colour: true,
        garment: { left: 240, top: 200, right: 760, bottom: 500 },
      },
      { n: 2, shows: 'worn', side: 'back', whole: true, same_colour: true, garment: null },
    ],
    cloth: {
      n: 1,
      points: [
        { x: 450, y: 330 },
        { x: 550, y: 330 },
        { x: 500, y: 420 },
      ],
    },
  };

  beforeEach(async () => {
    dresser = await startShopping();
    pictures = await startFakePictures({
      draw: async () => shirt({ fill: '#64806f', ground: '#f3f3f1' }),
    });
    putPicture(FRONT, await onSomebody('a'));
    putPicture(BACK, await onSomebody('b'));
    putPage([FRONT, BACK]);
    verdicts = [];
    dresser.ai.answers.gallery = WORN_FRONT_AND_BACK;
    dresser.ai.answers.judge = (call: Call) =>
      call.text.includes('computer-made')
        ? (verdicts.shift() ?? LOOKS_THE_SAME)
        : { parts: ['Round collar'] };
  });
  afterEach(() => pictures.close());

  const putPicture = (path: string, picture: Buffer) => {
    dresser.shop.pages[path] = [200, 'image/png', picture];
  };
  /** `images` stand in the data of the product, `body` further down the page. */
  const putPage = (images: string[], body = '') => {
    const product = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: 'Waffle tee',
      color: 'Green',
      brand: 'Northcote',
      sku: '7654321',
      image: images.map(path => dresser.shop.url + path),
      offers: {
        '@type': 'Offer',
        price: 25,
        priceCurrency: 'GBP',
        availability: 'InStock',
      },
    };
    dresser.shop.pages[PAGE] = [
      200,
      'text/html',
      `<html><head><title>Waffle tee</title><script type="application/ld+json">${JSON.stringify(product)}</script></head><body><h1>Waffle tee</h1><p>100% cotton</p>${body}</body></html>`,
    ];
  };
  const usePictureService = () => {
    dresser.useAI();
    withEnv(pictures.env);
  };
  const addFromShop = async (): Promise<Draft> => {
    const reply = await dresser.post('/api/lookup', { text: dresser.shop.url + PAGE });
    return (await dresser.drafts()).find(draft => draft.id === reply.body.data.id)!;
  };
  const readMedia = (id: string) => as(OWNER, () => dresser.server.media.read(id));

  describe('when a picture of it alone is further down the page', () => {
    let draft: Draft;

    beforeEach(async () => {
      usePictureService();
      putPicture('/img/7654321-9.png', await byItself());
      putPage([FRONT], `<img src="${dresser.shop.url}/img/7654321-9.png">`);
      draft = await addFromShop();
    });

    it('takes that real picture', async () => {
      const photos = draft.item.photos!;

      expect(draft.state).toBe('ready');
      expect(photos).toMatchObject({ shop: expect.any(String) });
      expect(photos.worn).toBeUndefined();
      expect(photos.flat).toBeUndefined();
      const { width, height } = await sharp(await readMedia(photos.shop!)).metadata();
      expect([width, height]).toEqual([1000, 1200]);
    });

    it('has nothing made and asks nothing', () => {
      expect(pictures.orders).toHaveLength(0);
      expect(dresser.ai.calls.filter(call => call.what === 'gallery')).toHaveLength(0);
    });
  });

  describe('when there is none, and a picture service', () => {
    beforeEach(usePictureService);

    it('has it taken off the person, and keeps the pictures of the shop', async () => {
      const draft = await addFromShop();

      const photos = draft.item.photos!;
      expect(draft.state).toBe('ready');
      expect(draft.notes).toBeUndefined();
      expect(photos).toMatchObject({ worn: 'done', flat: expect.any(String) });
      expect(photos.more).toHaveLength(2);
      expect(photos.cut, 'nobody is cut out as if they were clothes').toBeUndefined();
      const leftBehind = as(OWNER, () => dresser.server.store.kv(`lift:${photos.shop}`));
      expect(leftBehind).toBeNull();
    });

    it('sends both views, cut to the garment, and names what to keep', async () => {
      await addFromShop();

      expect(pictures.orders).toHaveLength(1);
      const [order] = pictures.orders;
      expect(order.images).toHaveLength(2);
      const { width, height } = await sharp(order.images[0]).metadata();
      expect(height! / width!, 'without the head and the legs').toBeLessThan(1.3);
      expect(order.prompt).toContain('taken off');
      expect(order.prompt).toContain('Round collar');
    });

    it('gives the cloth the colour that was measured in the picture of the shop', async () => {
      const { item } = await addFromShop();

      const [red, green, blue] = await sharp(await readMedia(item.photos!.flat!))
        .extract({ left: 480, top: 600, width: 8, height: 8 })
        .resize(1, 1)
        .removeAlpha()
        .raw()
        .toBuffer();
      expect(Math.abs(red - 0x5f)).toBeLessThan(7);
      expect(Math.abs(green - 0x7d)).toBeLessThan(7);
      expect(Math.abs(blue - 0x70)).toBeLessThan(7);
      expect(item.hex).toMatch(/^#5[ef]7[cde](6f|7[01])$/);
    });

    it('tries once more when the first one is wrong', async () => {
      verdicts = [HAS_ANOTHER_COLLAR];

      const { item } = await addFromShop();

      expect(pictures.orders).toHaveLength(2);
      expect(item.photos!.flat).toBeTruthy();
    });

    it('says what was wrong with the first, gives up after the second, and says that this is the photo of the shop', async () => {
      verdicts = [SHOWS_THE_PERSON, SHOWS_THE_PERSON];

      const { item, notes } = await addFromShop();

      expect(pictures.orders).toHaveLength(2);
      expect(pictures.orders[1].prompt).toContain('a part of the person was still visible');
      expect(item.photos!.flat).toBeUndefined();
      expect(item.photos!.worn).toBe('done');
      expect(notes?.join()).toContain('this is the shop photo');
    });
  });

  it('only cuts the photo to the garment without a picture service', async () => {
    dresser.useAI();

    const draft = await addFromShop();

    expect(draft.state).toBe('ready');
    expect(draft.notes).toBeUndefined();
    const photos = draft.item.photos!;
    expect(photos).toMatchObject({ worn: 'done', shop: expect.any(String) });
    expect(photos.flat).toBeUndefined();
    expect(photos.cut).toBeUndefined();
  });

  describe('for a line of an order email', () => {
    const pictureForOrder = () => {
      const product: Product = {
        name: 'Waffle tee',
        sizes: [],
        comp: [],
        images: [FRONT, BACK].map(path => dresser.shop.url + path),
        url: dresser.shop.url + PAGE,
        shop: 'Northcote',
        how: 'page',
      };
      return as(OWNER, () =>
        garmentPicture(dresser.server, product, { type: 'tee' }, { free: true }),
      );
    };

    beforeEach(usePictureService);

    it('chooses without paying for a question', async () => {
      const picture = await pictureForOrder();

      expect(picture).toMatchObject({
        photos: { worn: 'done', shop: expect.any(String) },
        lift: { views: [expect.any(String)] },
      });
      expect(dresser.ai.calls).toHaveLength(0);
    });

    it('has the picture made only once the garment is kept', async () => {
      const picture = await pictureForOrder();
      const draft: Draft = {
        id: 'd1',
        from: 'mail',
        state: 'ready',
        unsure: [],
        created: Date.now(),
        item: {
          name: 'Waffle tee',
          type: 'tee',
          colour: 'Green',
          hex: GREEN,
          photos: { ...picture!.photos, worn: 'later' },
        },
      };
      const { store } = dresser.server;
      as(OWNER, () => store.change(() => store.put('draft', draft)));
      await dresser.jobsDone();
      expect(pictures.orders).toHaveLength(0);

      expect((await dresser.post('/api/drafts/d1/accept', {})).status).toBe(200);
      await dresser.jobsDone();

      expect((await dresser.state()).items[0].photos).toMatchObject({
        worn: 'done',
        flat: expect.any(String),
      });
      expect(pictures.orders).toHaveLength(1);
      expect(pictures.orders[0].images).toHaveLength(2);
    });
  });

  describe('when another shop sells it too', () => {
    /** Its page names the colour and shows the shirt alone. */
    const putOtherShop = async (colour: string, fill = GREEN) => {
      const { shop, ai } = dresser;
      putPicture('/other/1.png', await byItself(fill));
      const product = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'Waffle tee',
        color: colour,
        brand: 'Northcote',
        sku: '7654321',
        image: [`${shop.url}/other/1.png`],
        offers: { '@type': 'Offer', price: 25, priceCurrency: 'GBP' },
      };
      shop.pages['/other/7654321'] = [
        200,
        'text/html',
        `<html><head><title>Waffle tee</title><script type="application/ld+json">${JSON.stringify(product)}</script></head><body><h1>Waffle tee</h1></body></html>`,
      ];
      const match = {
        name: 'Waffle tee',
        brand: 'Northcote',
        // the same machine under another name, as another shop would be
        url: `${shop.url.replace('127.0.0.1', 'localhost')}/other/7654321`,
        image: null,
        price: 25,
        currency: 'GBP',
        colour,
        code: '7654321',
        composition: null,
        why: 'Same number',
      };
      ai.answers.find = { matches: [match] };
    };
    const searches = () => dresser.ai.calls.filter(call => call.what === 'find');

    beforeEach(usePictureService);

    it('takes its picture of the garment alone, and has nothing made', async () => {
      await putOtherShop('Green');

      const photos = (await addFromShop()).item.photos!;

      expect(photos.shop).toBeTruthy();
      expect(photos.worn).toBeUndefined();
      expect(photos.flat).toBeUndefined();
      expect(photos.cut, 'without its background').toBeTruthy();
      expect(pictures.orders).toHaveLength(0);
    });

    it('does not count when it has another colour', async () => {
      await putOtherShop('Burgundy', DARK_RED);

      const { item } = await addFromShop();

      expect(item.photos!.flat).toBeTruthy();
      expect(pictures.orders).toHaveLength(1);
    });

    it('pays for the search once while the bucket is away', async () => {
      await putOtherShop('Green');
      const { media, store } = dresser.server;
      const save = media.save.bind(media);
      const shop = (await as(OWNER, async () => save(await onSomebody(), 'shop'))).id;
      let failures = 0;
      media.save = (async (...args: Parameters<typeof save>) => {
        if (searches().length && failures < 2) {
          failures++;
          throw new Away('test');
        }
        return save(...args);
      }) as typeof media.save;
      const draft: Draft = {
        id: 'd1',
        from: 'link',
        state: 'ready',
        unsure: [],
        created: Date.now(),
        item: {
          name: 'Waffle tee',
          type: 'tee',
          colour: 'Green',
          code: '7654321',
          photos: { shop, worn: 'busy' },
        },
      };
      as(OWNER, () => store.change(() => store.put('draft', draft)));
      const lift = () => as(OWNER, () => runLift(dresser.server, { shop }));

      await expect(lift()).rejects.toBeInstanceOf(Away);
      await expect(lift()).rejects.toBeInstanceOf(Away);
      await lift();

      expect(searches()).toHaveLength(1);
      expect(as(OWNER, () => store.get('draft', 'd1'))!.item.photos!.shop).not.toBe(shop);
      expect(as(OWNER, () => store.kv(`elsewhere:${shop}`))).toBeNull();
    });
  });

  it("has nothing made when there is a photo of one's own", async () => {
    usePictureService();
    const { media } = dresser.server;
    const front = (await as(OWNER, async () => media.save(await byItself(), 'front'))).id;
    const { id } = (await dresser.post('/api/drafts', { photos: { front } })).body.data;
    await dresser.drafts();

    await dresser.post('/api/lookup', { text: dresser.shop.url + PAGE, draft: id });

    const { photos } = (await dresser.drafts()).find(draft => draft.id === id)!.item;
    expect(photos).toMatchObject({ front, cut: expect.any(String), worn: 'done' });
    expect(photos!.shown).toBeUndefined();
    expect(pictures.orders).toHaveLength(0);
  });
});
