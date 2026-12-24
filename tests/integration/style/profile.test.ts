import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mostWorn } from '../../../server/modules/shop/finds/style-from-pictures.ts';
import { shapeOf } from '../../../shared/stylist.ts';
import type { Look } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { garment } from '../../fakes/shop.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { startShopSearch } from '../../fixtures/shop-search.ts';

const SKIN = '#c89f7f';
/** Plain skin colour all over: enough to measure one spot. */
const facePhoto = () =>
  sharp({ create: { width: 600, height: 800, channels: 3, background: SKIN } })
    .jpeg()
    .toBuffer();
const ADVICE = {
  sum: 'Warm, deep colours suit you.',
  suits: ['Straight trousers.', 'Warm colours near the face'],
  avoid: ['Skinny jeans'],
  pieces: [],
  ideas: [],
};
const LIKED = {
  words: 'Loose, layered and in earth colours.',
  onYou: ['Keep the trousers straight.'],
  loves: [
    { type: null, tone: 'olive', cut: null, pattern: null },
    { type: 'hoodie', tone: null, cut: null, pattern: null },
    { type: 'jeans', tone: null, cut: 'wide', pattern: null },
    { type: null, tone: null, cut: null, pattern: null },
  ],
};

let ai: FakeAI;
let dresser: TestDresser;
beforeEach(async () => {
  ai = await startFakeAI();
  withEnv({ ANTHROPIC_BASE_URL: ai.url, ANTHROPIC_API_KEY: 'fake' });
  dresser = await startDresser({ modules: ['style'], sample: true });
  ai.answers.style = ADVICE;
  ai.answers['style:liked'] = LIKED;
  ai.answers['style:build'] = { build: 'athletic' };
  ai.answers['style:spots'] = {
    skin: { x: 0.5, y: 0.5 },
    hair: null,
    eye: null,
    white: null,
    bald: null,
  };
});
afterEach(async () => {
  vi.restoreAllMocks();
  await dresser.close();
  await ai.close();
});

const look = async () => (await dresser.state()).settings.look;
const setLook = (change: Look) => dresser.patch('/api/settings', { look: change });
const questions = (what: string) => ai.calls.filter(call => call.what === what);
const addPhoto = async (kind: 'face' | 'front') => {
  const { media, store } = dresser.server;
  const photo = await media.save(await facePhoto(), 'body');
  store.change(() => store.put('bodyphoto', { id: photo.id, kind, at: Date.now() }));
};
const getAdvice = async (photos: boolean) => {
  await dresser.post('/api/style/advice', { photos });
  await dresser.jobsDone();
};
const likePictures = async (count = 2) => {
  const data = await garment('#585b3b');
  const files = Array.from({ length: count }, () => ({
    name: 'look.jpg',
    type: 'image/jpeg',
    data,
  }));
  return dresser.upload('/api/style/liked', files);
};

describe('advice from photos of the person', () => {
  beforeEach(async () => {
    // the sample brings measurements, and those say more about a build than a photo
    await dresser.patch('/api/settings', { body: {} });
    await addPhoto('face');
    await addPhoto('front');
  });

  it('saves the colouring and the build it saw', async () => {
    await getAdvice(true);

    const saved = await look();
    expect(saved.skin).toMatch(/^#c[78]9/);
    expect(saved.src?.skin).toBe('photo');
    expect(saved.build).toBe('athletic');
  });
  it('never replaces what the person chose', async () => {
    await setLook({ skin: '#604134', build: 'slim' });

    await getAdvice(true);

    expect(await look()).toMatchObject({ skin: '#604134', build: 'slim' });
  });
  it('goes on without the colours when they cannot be measured', async () => {
    ai.answers['style:spots'] = { odd: 'answer' };

    await getAdvice(true);

    expect((await dresser.state()).advice?.sum).toBe(ADVICE.sum);
    expect((await look()).skin).toBeUndefined();
  });
  it('goes on without a face photo that is damaged', async () => {
    const { store } = dresser.server;
    const face = store.all('bodyphoto').find(photo => photo.kind === 'face')!;
    const read = dresser.server.media.read.bind(dresser.server.media);
    vi.spyOn(dresser.server.media, 'read').mockImplementation(async id =>
      id === face.id ? Buffer.from('damaged') : read(id),
    );

    await getAdvice(true);

    expect(questions('style:spots')).toEqual([]);
    expect((await look()).build).toBe('athletic');
    expect(questions('style')[0].images).toBe(1);
    expect((await dresser.state()).advice?.sum).toBe(ADVICE.sum);
  });
  it('sends no photo and changes nothing about the person unless asked', async () => {
    await getAdvice(false);

    expect(questions('style:spots')).toEqual([]);
    expect(questions('style')[0].images).toBe(0);
    expect((await look()).build).toBeUndefined();
  });
});

describe('reading the photos of the person', () => {
  const read = () => dresser.post('/api/style/read');
  beforeEach(() => dresser.patch('/api/settings', { body: {} }));

  it('finds colouring and build with one press', async () => {
    await addPhoto('face');
    await addPhoto('front');

    const answer = await read();

    expect(answer.body.data.problem).toBeUndefined();
    const saved = await look();
    expect(saved.skin).toMatch(/^#c[78]9/);
    expect(saved.build).toBe('athletic');
    expect(saved.src).toMatchObject({ skin: 'photo', build: 'photo' });
  });
  it('keeps what one photo shows, and says what is wrong with the other', async () => {
    await addPhoto('face');
    await addPhoto('front');
    ai.answers['style:build'] = { build: null };

    const answer = await read();

    expect(answer.body.data.problem).toMatch(/front photo/);
    expect((await look()).skin).toBeDefined();
  });
  it('replaces an earlier reading, and never what was changed by hand', async () => {
    await addPhoto('face');
    await addPhoto('front');
    await read();
    await setLook({ skin: '#604134', src: { ...(await look()).src, skin: 'you' } });
    ai.answers['style:build'] = { build: 'broad' };

    await read();

    expect(await look()).toMatchObject({ skin: '#604134', build: 'broad' });
  });
  it('does not ask about the same photo again for advice when the build cannot be seen in it', async () => {
    await addPhoto('front');
    ai.answers['style:build'] = { build: null };
    await getAdvice(true);

    await getAdvice(true);

    expect(questions('style:build')).toHaveLength(1);
  });
  it('reads only the new photo for advice when one was read before', async () => {
    await addPhoto('front');
    await read();
    await addPhoto('face');

    await getAdvice(true);

    expect(questions('style:build')).toHaveLength(1);
    expect(questions('style:spots')).toHaveLength(1);
    expect((await look()).skin).toBeDefined();
  });
  it('asks for a photo when there is none', async () => {
    expect((await read()).body.code).toBe('no_photo');
    expect(ai.calls).toEqual([]);
  });
  it('is less sure of a build than measurements are', async () => {
    await addPhoto('front');
    await read();
    await dresser.patch('/api/settings', { body: { height: 180, waist: 70 } });

    expect(shapeOf((await dresser.state()).settings).build).toBe('slim');
  });
});

describe('advice about the clothes they own', () => {
  it('looks at the pictures and keeps what was said about each piece', async () => {
    const { store, media } = dresser.server;
    const photo = await media.save(await garment('#4b4f3a'), 'cut');
    store.change(() =>
      store.all('item').forEach(item => store.put('item', { ...item, photos: { cut: photo.id } })),
    );
    ai.answers.style = {
      ...ADVICE,
      pieces: [
        { number: 1, works: true, text: 'The straight cut balances your shoulders.' },
        { number: 1, works: false, text: 'Said twice' },
        { number: 400, works: false, text: 'There is no such piece' },
      ],
    };

    await getAdvice(false);

    const { advice, items } = await dresser.state();
    expect(questions('style')[0].images).toBe(1);
    expect(advice).toMatchObject({
      suits: ['Straight trousers', 'Warm colours near the face'],
      avoid: ['Skinny jeans'],
      pieces: [{ works: true, text: 'The straight cut balances your shoulders' }],
    });
    expect(items.map(item => item.id)).toContain(advice!.pieces![0].id);
  });
});

describe('a garment picture that cannot be read', () => {
  it.each(['missing', 'damaged'])('does not shift the advice when it is %s', async how => {
    const { store, media } = dresser.server;
    const data = await garment('#4b4f3a');
    for (const item of store.all('item')) {
      const photo = await media.save(data, 'cut');
      store.change(() => store.put('item', { ...item, photos: { cut: photo.id } }));
    }
    const [first, second, third] = mostWorn(store.all('item'));
    const read = media.read.bind(media);
    vi.spyOn(media, 'read').mockImplementation(async id => {
      if (id !== second.photos.cut) {
        return read(id);
      }
      if (how === 'missing') {
        throw new Error('gone');
      }
      return Buffer.from('damaged');
    });
    ai.answers.style = {
      ...ADVICE,
      pieces: [
        { number: 1, works: true, text: 'One' },
        { number: 2, works: false, text: 'Two' },
      ],
    };

    await getAdvice(false);

    const said = (await dresser.state()).advice!.pieces!;
    expect(said.map(({ id }) => id)).toEqual([first.id, third.id]);
  });
});

describe('pictures of looks somebody likes', () => {
  it('become words and likes, and are not kept', async () => {
    const files = () => dresser.server.store.all('bodyphoto').length;
    const before = files();

    expect((await likePictures()).status).toBe(200);

    const saved = await look();
    expect(saved.liked).toMatchObject({
      words: LIKED.words,
      onYou: ['Keep the trousers straight'],
      pictures: 2,
    });
    expect(saved.rules).toMatchObject([
      { say: 'love', tone: 'olive', from: 'pictures' },
      { say: 'love', type: 'hoodie', from: 'pictures' },
      { say: 'love', type: 'jeans', cut: 'wide', from: 'pictures' },
    ]);
    expect(files()).toBe(before);
  });
  it('never contradict what the person said', async () => {
    await setLook({ rules: [{ id: 'mine', say: 'never', type: 'hoodie', at: 1 }] });

    await likePictures();

    const hoodies = (await look()).rules!.filter(rule => rule.type === 'hoodie');
    expect(hoodies).toMatchObject([{ id: 'mine', say: 'never' }]);
  });
  it('are read with the person in mind, and with what earlier pictures said', async () => {
    await setLook({ build: 'broad' });
    await likePictures(1);
    await likePictures(2);

    const [first, second] = questions('style:liked');
    expect(first.text).toContain('broad');
    expect(first.text).not.toContain('Earlier pictures');
    expect(second.text).toContain(LIKED.words);
    expect((await look()).liked!.pictures).toBe(3);
  });
  it('can be forgotten, and likes added by hand stay', async () => {
    await setLook({ rules: [{ id: 'mine', say: 'love', type: 'coat', at: 1 }] });
    await likePictures();

    await dresser.delete('/api/style/liked');

    const saved = await look();
    expect(saved.liked).toBeUndefined();
    expect(saved.rules!.map(rule => rule.id)).toEqual(['mine']);
  });
  it('are refused when there are too many or one is not a picture', async () => {
    const broken = await dresser.upload('/api/style/liked', [
      { name: 'look.jpg', type: 'image/jpeg', data: Buffer.from('not a picture') },
    ]);

    expect(broken.body.code).toBe('bad_image');
    expect((await likePictures(10)).body.code).toBe('too_many');
    expect((await look()).liked).toBeUndefined();
  });
});

describe('a search for clothes', () => {
  it('compares pieces with the person in mind, and tells the web nothing about them', async () => {
    const search = await startShopSearch();
    try {
      await search.photographClothes();
      search.shop.goods.trousers.sizes = { 32: true };
      search.offers({ page: 'trousers', for: '(?:trousers|chinos|jeans)' });
      await search.dresser.patch('/api/settings', {
        body: { height: 183, chest: 97, waist: 86 },
        look: { skin: '#a07e56', eyes: '#3b2418', born: 1997 },
      });

      await search.find();

      expect(search.questions('finds:compare')[0].text).toMatch(
        /Build: tall, average[\s\S]*medium skin/,
      );
      for (const what of ['finds:search', 'finds:style']) {
        expect(search.questions(what)[0].text).not.toMatch(
          /skin|eyes|#a07e56|183|1997|\b97\b|\b86\b/i,
        );
      }
    } finally {
      await search.close();
    }
  });
});
