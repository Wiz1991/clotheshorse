// Links, codes and words through the real routes, with every outside service faked.
import { beforeEach, describe, expect, it } from 'vitest';
import { tidyMedia } from '../../../server/modules/imports/intake/uploads.ts';
import type { Draft } from '../../../shared/types.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';

const DAY = 864e5;
const SHIRT = '/en_gb/productpage.1023456002.html';

let dresser: Shopping;
beforeEach(async () => {
  dresser = await startShopping();
});

const at = (path: string) => dresser.shop.url + path;
const media = (id?: string) => dresser.server.media.row(id!);
/** Sends a text the way the app does, and gives the draft once it is done. */
const lookUp = async (text: string, draft?: string): Promise<Draft> => {
  const reply = await dresser.post('/api/lookup', { text, ...(draft && { draft }) });
  expect(reply.status).toBe(200);
  return (await dresser.drafts()).find(({ id }) => id === reply.body.data.id)!;
};

describe('a shared link', () => {
  it('becomes a draft with facts and care, without any key', async () => {
    const draft = await lookUp(`Look at this! ${at(SHIRT)}?utm_source=app`);

    expect(draft).toMatchObject({
      from: 'link',
      state: 'ready',
      item: {
        name: 'Regular Fit Oxford shirt',
        type: 'shirt',
        colour: 'Light blue',
        price: 19.99,
        currency: 'GBP',
        comp: [{ fibre: 'cotton', pct: 100 }],
        care: { wash: 'machine', temp: 40 },
        src: { price: 'shop', comp: 'shop' },
      },
    });
    expect(draft.step).toBeUndefined();
    expect(draft.error).toBeUndefined();
    expect(draft.item.url).not.toContain('utm_');
  });

  it('leaves the size to the person, with those of the shop to choose from', async () => {
    const { sizes, unsure } = await lookUp(at(SHIRT));

    expect(sizes).toEqual(expect.arrayContaining(['S', 'M']));
    expect(unsure).toContain('size');
  });

  it('brings a picture, a cut-out and a swatch', async () => {
    const { item } = await lookUp(at(SHIRT));

    expect(media(item.photos!.shop)).toBeTruthy();
    expect(media(item.photos!.cut)).toBeTruthy();
    expect(item.hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('does not bring a draft back that was thrown away while the page was read', async () => {
    const { store } = dresser.server;
    const reply = await dresser.post('/api/lookup', { text: at('/boots') });

    store.change(() => store.del('draft', reply.body.data.id));

    expect(await dresser.drafts()).toHaveLength(0);
  });
});

describe('a shop that keeps servers out', () => {
  it('fails with advice, and the link is kept', async () => {
    const draft = await lookUp(at('/walled'));

    expect(draft.state).toBe('failed');
    expect(draft.item.url).toBe(at('/walled'));
    expect(draft.error).toMatch(/paste|copy|share/i);
  });

  it('can be helped with the text of the page, for the same draft', async () => {
    const failed = await lookUp(at('/walled'));
    const text = `Cable knit jumper\nHollin Knit\n£120.00\nColour: Navy\nComposition: 80% wool, 20% nylon\nHand wash at 30°\n${'Free delivery over fifty pounds. '.repeat(10)}`;

    const draft = await lookUp(text, failed.id);

    expect(draft).toMatchObject({
      id: failed.id,
      state: 'ready',
      item: { type: 'knit', price: 120, colour: 'Navy', url: at('/walled') },
    });
    expect(draft.item.comp).toEqual([
      { fibre: 'wool', pct: 80 },
      { fibre: 'polyamide', pct: 20 },
    ]);
  });

  it('is looked up by a search when there is a key, and the draft says so', async () => {
    dresser.useAI();
    dresser.ai.answers['link:product'] = {
      found: true,
      name: 'Cable jumper',
      brand: 'Hollin Knit',
      colour: 'Navy',
      price: 120,
      currency: 'GBP',
      sizes: ['M', 'L'],
      composition: '100% wool',
      care: null,
      images: [at('/img/blue.jpg')],
      code: null,
    };

    const draft = await lookUp(at('/walled'));

    expect(dresser.ai.calls.some(({ what, web }) => what === 'link:product' && web)).toBe(true);
    expect(draft).toMatchObject({
      state: 'ready',
      item: { name: 'Cable jumper', type: 'knit', price: 120 },
    });
    expect(draft.notes?.join(' ')).toContain('web search');
    expect(draft.item.photos?.shop).toBeTruthy();
    const spent = dresser.server.store.db.$client.prepare('select distinct what from spend').all();
    expect(spent).toEqual([{ what: 'link' }, { what: 'words' }]);
  });
});

describe('a code or a few words', () => {
  it('get a clear answer without a key', async () => {
    const code = await lookUp('Uniqlo 450535 navy');

    expect(code).toMatchObject({ from: 'code', state: 'failed', item: { code: '450535' } });
    expect(code.error).toMatch(/link|key/i);
    expect((await lookUp('navy oxford shirt')).error).toContain('not set up on this server');
  });

  it('give pictures to choose from with a key, and the chosen one fills the same draft', async () => {
    const trap = (url: string) => ({
      name: 'Trap',
      brand: null,
      url,
      image: null,
      price: null,
      currency: null,
      colour: null,
      code: null,
      why: '',
    });
    dresser.useAI();
    dresser.ai.answers['link:search'] = {
      matches: [
        {
          name: 'Regular Fit Oxford shirt',
          brand: 'H&M',
          url: at(SHIRT),
          image: at('/img/blue.jpg'),
          price: 19.99,
          currency: 'GBP',
          colour: 'Light blue',
          code: '1023456002',
          why: 'Same name',
        },
        trap('javascript:alert(1)'),
        trap(at('/made-up')),
      ],
    };

    const draft = await lookUp('h&m light blue oxford shirt');

    expect(draft.state).toBe('ready');
    const candidates = draft.candidates!;
    expect(candidates.map(({ url }) => url)).toEqual([at(SHIRT)]);
    expect(media(candidates[0].image)).toBeTruthy();

    const picked = await lookUp(candidates[0].url, draft.id);

    expect(picked).toMatchObject({
      id: draft.id,
      state: 'ready',
      item: { name: 'Regular Fit Oxford shirt', price: 19.99 },
    });
    expect(picked.candidates).toBeUndefined();
  });
});

describe('what is refused', () => {
  it('fetches nothing from a private address', async () => {
    withEnv({ DRESSER_ALLOW_PRIVATE_FETCH: '0' });

    const draft = await lookUp('http://127.0.0.1:1/products/shirt');

    expect(draft.state).toBe('failed');
    expect(dresser.shop.seen).toHaveLength(0);
  });

  it.each(['', 'x'])('refuses "%s", which is too short', async text => {
    expect((await dresser.post('/api/lookup', { text })).status).toBe(400);
  });

  it('refuses a draft that does not exist, and somebody who is not signed in', async () => {
    const unknown = await dresser.post('/api/lookup', { text: 'shirt', draft: 'nope' });
    const stranger = await dresser.call(
      'POST',
      '/api/lookup',
      { text: 'shirt' },
      { cookie: 'a=b' },
    );

    expect(unknown.status).toBe(404);
    expect(stranger.status).toBe(401);
  });
});

describe('pictures nobody uses any more', () => {
  it('are cleared after a day, and the others stay', async () => {
    const { server } = dresser;
    const shop = (await lookUp(at('/boots'))).item.photos!.shop!;
    const stray = await server.media.save(await server.media.read(shop), 'receipt');

    await tidyMedia(server);
    expect(media(stray.id)).toBeTruthy();

    await tidyMedia(server, Date.now() + 2 * DAY);
    expect(media(stray.id)).toBeFalsy();
    expect(media(shop)).toBeTruthy();
  });
});
