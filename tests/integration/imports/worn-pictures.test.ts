// Shops that show a garment on somebody: the picture of the garment alone is found when there is one, and made when there is none.

import sharp from 'sharp';
import { afterEach, beforeEach, expect, describe as group, test } from 'vitest';
import { as, OWNER } from '../../../server/core/user.ts';
import { inColour, look, pick, siblings } from '../../../server/modules/imports/gallery.ts';
import { runLift } from '../../../server/modules/imports/intake.ts';
import { garmentPicture } from '../../../server/modules/imports/product.ts';
import { liftPrompt } from '../../../server/modules/pictures/lift.ts';
import { Away } from '../../../server/storage/storage.ts';
import { figure, shirt } from '../../fakes/drawn.ts';
import { startFakePictures } from '../../fakes/pictures.ts';
import { type Rig, rig } from '../../fakes/rig.ts';

const TOP = '#5f7d70';
const worn = (top = TOP, face: 'a' | 'b' = 'a') => figure({ top, face, wall: '#e9e9e7' });
const alone = (fill = TOP) => shirt({ fill, ground: '#efefed' });
const close = async () =>
  sharp(await alone())
    .extract({ left: 380, top: 420, width: 240, height: 300 })
    .resize(800, 1000)
    .png()
    .toBuffer();

group('finding the pictures', () => {
  const main = 'https://cdn.shop.example/goods/489429/item/us_57_489429_3x4.jpg?width=400';
  test('every picture of the product, once, and nothing of other products', () => {
    const html = `<img src="${main}"><img src="https://cdn.shop.example/goods/489429/chip/57_489429_chip.jpg"><script>{"a":"https:\\u002F\\u002Fcdn.shop.example\\u002Fgoods\\u002F489429\\u002Fsub\\u002Fus_489429_sub3_3x4.jpg","b":"https:\\/\\/cdn.shop.example\\/goods\\/489429\\/sub\\/us_489429_sub3_3x4.jpg?width=600"}</script><a href="https://shop.example/products/489429/00">x</a><img src="//cdn.shop.example/goods/489429/sub/us_489429_sub14_3x4.jpg"><img src="https://cdn.shop.example/goods/470000/item/us_09_470000.jpg"><img src="https://ads.example/489429.jpg">`;
    expect(siblings(html, [main], [], '489429')).toEqual([
      'https://cdn.shop.example/goods/489429/sub/us_489429_sub3_3x4.jpg',
      'https://cdn.shop.example/goods/489429/sub/us_489429_sub14_3x4.jpg',
    ]);
  });
  test('without a number to go by, pictures described with its name count, and nothing is guessed', () => {
    expect(
      siblings(
        '<img src="https://a.example/x.jpg">',
        ['https://a.example/front.jpg'],
        ['https://a.example/back.jpg'],
      ),
    ).toEqual(['https://a.example/back.jpg']);
  });
});
test('the colour in the address picks its picture', () => {
  const l = [
    'https://i.example/450535/goods_38_450535_3x4.jpg',
    'https://i.example/450535/goods_12_450535_3x4.jpg',
    'https://i.example/450535/sub/goods_450535_sub12.jpg',
  ];
  expect(inColour('https://s.example/E450535-000?colorDisplayCode=12', l, '450535')).toEqual([
    l[1],
  ]);
  expect(inColour('https://s.example/E450535-000', l, '450535')).toEqual([]);
});
group('telling a garment from somebody wearing it', () => {
  test('one garment on plain ground, whole and by itself', async () => {
    for (const fill of [TOP, '#f4f1ea', '#1b1b1d', '#e39aa6', '#c99a78' /* the colour of skin */]) {
      expect(
        (
          await look(
            await shirt({ fill, ground: fill === '#f4f1ea' ? '#c9ccd0' : '#efefed' }),
            'tee',
          )
        ).alone,
        fill,
      ).toBe(true);
    }
    expect(await look(await worn(), 'tee')).toMatchObject({ alone: false });
    expect(await look(await close(), 'tee')).toMatchObject({ alone: false });
    const two = await sharp({
      create: { width: 2000, height: 1200, channels: 3, background: '#efefed' },
    })
      .composite([
        { input: await alone(), left: 0, top: 0 },
        { input: await alone('#7a2f35'), left: 1000, top: 0 },
      ])
      .png()
      .toBuffer();
    expect(await look(two, 'tee')).toMatchObject({ alone: false, why: 'several' });
    const fan = await sharp({
      create: { width: 1500, height: 1200, channels: 3, background: '#efefed' },
    })
      .composite([
        { input: await shirt({ fill: '#b5202c' }), left: 0, top: 0 },
        { input: await shirt({ fill: '#1f2a44' }), left: 500, top: 0 },
        { input: await shirt({ fill: TOP }), left: 250, top: 0 },
      ])
      .png()
      .toBuffer();
    expect((await look(fan, 'tee')).alone, 'the same in several colours').toBe(false);
  });
  test('the garment alone wins wherever it is in the list, but not in another colour', async () => {
    const r = { log: { info() {} } } as any;
    const all = [await worn(), await close(), await alone('#7a2f35'), await alone()];
    expect(await pick(r, all, { type: 'tee' }, 1)).toMatchObject({ main: 3, worn: false });
    expect(await pick(r, all.slice(0, 3), { type: 'tee' }, 1, true)).toMatchObject({
      main: expect.any(Number),
    });
    expect((await pick(r, [await worn()], { type: 'tee' }, 1, true)).worn).toBe(true);
    expect(
      await pick(r, [await worn(), await alone('#7a2f35')], { type: 'tee' }, 1, true),
      'rather somebody wearing it than the wrong colour',
    ).toMatchObject({ main: 0, worn: true });
  });
});
test('the order names the garment and leaves out the person and other clothes', () => {
  const p = liftPrompt(
    { type: 'jacket', name: 'Down Parka <b>', colour: 'Olive', pattern: 'check', hex: '#45463c' },
    { views: 2, parts: ['1 hood'], wrong: ['Hood: missing'] },
  );
  expect(p).toMatch(/olive checked .*jacket/);
  expect(p).toContain('no skin, hair, hands');
  expect(p).toContain('every other piece of clothing');
  expect(p).toContain('Keep the checks exactly');
  expect(p).toContain('It has: 1 hood');
  expect(p).toContain('Hood missing');
  expect(p).not.toContain('<b>');
});

group('adding it from the shop', () => {
  let x: Rig;
  let pics: Awaited<ReturnType<typeof startFakePictures>>;
  const keep = { ...process.env };
  const page = (images: string[], more = '') =>
    `<html><head><title>Waffle tee</title><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: 'Waffle tee', color: 'Green', brand: 'Northcote', sku: '7654321', image: images.map(i => x.shop.url + i), offers: { '@type': 'Offer', price: 25, priceCurrency: 'GBP', availability: 'InStock' } })}</script></head><body><h1>Waffle tee</h1><p>100% cotton</p>${more}</body></html>`;
  const put = async (path: string, b: Buffer | Promise<Buffer>) => {
    x.shop.pages[path] = [200, 'image/png', await b];
  };
  const add = async () => {
    const d = (await x.call('POST', '/api/lookup', { text: x.shop.url + '/p/7654321' })).body.data;
    const all = await x.drafts();
    return all.find(y => y.id === d.id)!;
  };
  const SEEN = {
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
  const same = {
    person: false,
    others: false,
    parts: [{ part: 'Collar', same: true, note: null }],
    overall: 'same',
  };
  let says: any[];
  beforeEach(async () => {
    x = await rig();
    pics = await startFakePictures({
      draw: async () => shirt({ fill: '#64806f', ground: '#f3f3f1' }),
    });
    says = [];
    await put('/img/7654321-1.png', worn());
    await put('/img/7654321-2.png', worn(TOP, 'b'));
    x.shop.pages['/p/7654321'] = [
      200,
      'text/html',
      page(['/img/7654321-1.png', '/img/7654321-2.png']),
    ];
    x.claude.answers.gallery = SEEN;
    x.claude.answers.judge = (c: any) =>
      c.text.includes('computer-made') ? (says.shift() ?? same) : { parts: ['Round collar'] };
  });
  afterEach(async () => {
    await x.close();
    await pics.close();
    process.env = { ...keep };
  });
  const paint = () => Object.assign(process.env, pics.env, { ANTHROPIC_API_KEY: 'fake' });

  test('the shop has it alone further down: that real picture is taken, and nothing is made or asked', async () => {
    paint();
    await put('/img/7654321-9.png', alone());
    x.shop.pages['/p/7654321'] = [
      200,
      'text/html',
      page(['/img/7654321-1.png'], `<img src="${x.shop.url}/img/7654321-9.png">`),
    ];
    const d = await add();
    expect(d.state).toBe('ready');
    expect(d.item.photos).toMatchObject({ shop: expect.any(String) });
    expect(d.item.photos!.worn).toBeUndefined();
    expect(d.item.photos!.flat).toBeUndefined();
    const m = await sharp(await as(OWNER, () => x.r.media.read(d.item.photos!.shop!))).metadata();
    expect([m.width, m.height]).toEqual([1000, 1200]);
    expect(pics.orders).toHaveLength(0);
    expect(x.claude.calls.filter(c => c.what === 'gallery')).toHaveLength(0);
  });
  test('only on somebody: cut to the garment, taken off by the picture service, compared, and the shop pictures stay', async () => {
    paint();
    const d = await add();
    const p = d.item.photos!;
    expect(d.state).toBe('ready');
    expect(p).toMatchObject({ worn: 'done', flat: expect.any(String) });
    expect(p.cut, 'nobody is cut out as if they were clothes').toBeUndefined();
    expect(p.more).toHaveLength(2);
    expect(d.notes).toBeUndefined();
    expect(pics.orders).toHaveLength(1);
    const [o] = pics.orders;
    expect(o.images).toHaveLength(2);
    const m = await sharp(o.images[0]).metadata();
    expect(m.height! / m.width!, 'without the head and the legs').toBeLessThan(1.3);
    expect(o.prompt).toContain('taken off');
    expect(o.prompt).toContain('Round collar');
    // the cloth has the colour that was measured in the shop's picture
    const px = await sharp(await as(OWNER, () => x.r.media.read(p.flat!)))
      .extract({ left: 480, top: 600, width: 8, height: 8 })
      .resize(1, 1)
      .removeAlpha()
      .raw()
      .toBuffer();
    [0x5f, 0x7d, 0x70].forEach((v, k) => expect(Math.abs(px[k] - v)).toBeLessThan(7));
    expect(d.item.hex).toMatch(/^#5[ef]7[cde](6f|7[01])$/);
    expect(
      as(OWNER, () => x.r.store.kv('lift:' + p.shop)),
      'nothing is left behind',
    ).toBeNull();
  });
  test('a bad one is made once more with what was wrong, and then given up', async () => {
    paint();
    says = [
      { ...same, person: true },
      { ...same, person: true },
    ];
    const d = await add();
    expect(pics.orders).toHaveLength(2);
    expect(pics.orders[1].prompt).toContain('a part of the person was still visible');
    expect(d.item.photos!.flat).toBeUndefined();
    expect(d.item.photos!.worn).toBe('done');
    expect(d.notes?.join()).toContain('this is the shop photo');
    says = [
      {
        ...same,
        parts: [{ part: 'Collar', same: false, note: 'V instead of round' }],
        overall: 'different',
      },
    ];
    pics.orders.length = 0;
    const e = await add();
    expect(pics.orders).toHaveLength(2);
    expect(e.item.photos!.flat).toBeTruthy();
  });
  test('without a picture service the photo is cut to the garment and that is all', async () => {
    x.key();
    const d = await add();
    expect(d.state).toBe('ready');
    expect(d.item.photos).toMatchObject({ worn: 'done', shop: expect.any(String) });
    expect(d.item.photos!.flat ?? d.item.photos!.cut).toBeUndefined();
    expect(d.notes).toBeUndefined();
  });
  test('for an order email no question is paid, and the picture is only made once the garment is kept', async () => {
    paint();
    const p = {
      name: 'Waffle tee',
      sizes: [],
      comp: [],
      images: ['/img/7654321-1.png', '/img/7654321-2.png'].map(i => x.shop.url + i),
      url: x.shop.url + '/p/7654321',
      shop: 'Northcote',
      how: 'page' as const,
    };
    const got = await as(OWNER, () => garmentPicture(x.r, p, { type: 'tee' }, { free: true }));
    expect(got).toMatchObject({
      photos: { worn: 'done', shop: expect.any(String) },
      lift: { views: [expect.any(String)] },
    });
    expect(x.claude.calls).toHaveLength(0);
    as(OWNER, () =>
      x.r.store.change(() =>
        x.r.store.put('draft', {
          id: 'd1',
          from: 'mail',
          state: 'ready',
          unsure: [],
          created: Date.now(),
          item: {
            name: 'Waffle tee',
            type: 'tee',
            colour: 'Green',
            hex: '#5f7d70',
            photos: { ...got!.photos, worn: 'later' },
          },
        }),
      ),
    );
    await x.r.jobs.idle();
    expect(pics.orders).toHaveLength(0);
    expect((await x.call('POST', '/api/drafts/d1/accept', {})).status).toBe(200);
    await x.r.jobs.idle(60_000);
    expect((await x.state()).items[0].photos).toMatchObject({
      worn: 'done',
      flat: expect.any(String),
    });
    expect(pics.orders).toHaveLength(1);
    expect(pics.orders[0].images).toHaveLength(2);
  });

  /** Another shop with the same product: its page names the colour and shows the shirt alone. */
  const otherShop = async (colour: string, fill = TOP) => {
    await put('/other/1.png', alone(fill));
    x.shop.pages['/other/7654321'] = [
      200,
      'text/html',
      page([])
        .replace('"image":[]', `"image":["${x.shop.url}/other/1.png"]`)
        .replace('"color":"Green"', `"color":"${colour}"`),
    ];
    // the same machine under another name, as another shop would be
    const url = `${x.shop.url.replace('127.0.0.1', 'localhost')}/other/7654321`;
    x.claude.answers.find = {
      matches: [
        {
          name: 'Waffle tee',
          brand: 'Northcote',
          url,
          image: null,
          price: 25,
          currency: 'GBP',
          colour,
          code: '7654321',
          why: 'Same number',
        },
      ],
    };
  };
  test('only on somebody, but another shop has it alone: that picture is taken and nothing is made', async () => {
    paint();
    await otherShop('Green');
    const { photos } = (await add()).item;
    expect(photos!.shop).toBeTruthy();
    expect(photos!.worn).toBeUndefined();
    expect(photos!.flat).toBeUndefined();
    expect(photos!.cut, 'without its background').toBeTruthy();
    expect(pics.orders).toHaveLength(0);
  });
  test('while the bucket is away the search is paid for once', async () => {
    paint();
    await otherShop('Green');
    const { media } = x.r;
    const save = media.save.bind(media);
    let failures = 0;
    media.save = (async (...args: Parameters<typeof save>) => {
      const isOther = x.claude.calls.some(call => call.what === 'find');
      if (isOther && failures < 2) {
        failures++;
        throw new Away('test');
      }
      return save(...args);
    }) as typeof media.save;
    const item = { name: 'Waffle tee', type: 'tee', colour: 'Green', code: '7654321' } as const;
    const shop = (await as(OWNER, async () => save(await worn(), 'shop'))).id;
    as(OWNER, () =>
      x.r.store.change(() =>
        x.r.store.put('draft', {
          id: 'd1',
          from: 'link',
          state: 'ready',
          unsure: [],
          created: Date.now(),
          item: { ...item, photos: { shop, worn: 'busy' } },
        }),
      ),
    );
    const lift = () => as(OWNER, () => runLift(x.r, { shop }, () => false));
    await expect(lift()).rejects.toBeInstanceOf(Away);
    await expect(lift()).rejects.toBeInstanceOf(Away);
    await lift();
    expect(x.claude.calls.filter(call => call.what === 'find')).toHaveLength(1);
    expect(as(OWNER, () => x.r.store.get('draft', 'd1'))!.item.photos!.shop).not.toBe(shop);
    expect(as(OWNER, () => x.r.store.kv('elsewhere:' + shop))).toBeNull();
  });
  test('another shop that has it in another colour does not count', async () => {
    paint();
    await otherShop('Burgundy', '#7a2f35');
    expect((await add()).item.photos!.flat).toBeTruthy();
    expect(pics.orders).toHaveLength(1);
  });
  test("with a photo of one's own nothing is made when the shop only shows it on somebody", async () => {
    paint();
    const front = (await as(OWNER, async () => x.r.media.save(await alone(), 'front'))).id;
    const draft = (await x.call('POST', '/api/drafts', { photos: { front } })).body.data;
    await x.drafts();
    await x.call('POST', '/api/lookup', { text: x.shop.url + '/p/7654321', draft: draft.id });
    const { photos } = (await x.drafts()).find(d => d.id === draft.id)!.item;
    expect(photos).toMatchObject({ front, cut: expect.any(String), worn: 'done' });
    expect(photos!.shown).toBeUndefined();
    expect(pics.orders).toHaveLength(0);
  });
});
