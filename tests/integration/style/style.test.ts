// The person's own colours, the advice that is made from them, and who gets to see what.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { advise } from '../../../server/modules/style/advice/advise.ts';
import { describePerson } from '../../../server/modules/style/advice/describe-person.ts';
import { ctxOf, outfits } from '../../../shared/logic.ts';
import type { State } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { aHead, colourDistance, HAIR, SKIN, SPOTS } from '../../fixtures/head.ts';
import { clientWith, cookieIn } from '../../fixtures/requests.ts';

let ai: FakeAI;
let dresser: TestDresser;

beforeAll(async () => {
  ai = await startFakeAI();
});
afterAll(() => ai.close());
beforeEach(async () => {
  ai.calls.length = 0;
  withEnv({ ANTHROPIC_BASE_URL: ai.url, ANTHROPIC_API_KEY: undefined });
  dresser = await startDresser({ modules: ['style'], sample: true });
});
afterEach(() => dresser.close());

const useModel = () => withEnv({ ANTHROPIC_API_KEY: 'fake' });
const lookOf = async () => (await dresser.state()).settings.look;
const setLook = (look: object) => dresser.patch('/api/settings', { look });
async function addPhotoOfFace() {
  const { media, store } = dresser.server;
  const { id } = await media.save(await aHead(), 'body');
  store.change(() => store.put('bodyphoto', { id, kind: 'face', at: Date.now() }));
  return id;
}

describe('The colours in a photo of the person', () => {
  const measure = (photo: string, points?: object) =>
    dresser.post('/api/style/colours', { photo, ...(points && { points }) });

  it('are measured where somebody taps, without a key', async () => {
    const photo = await addPhotoOfFace();

    const answer = await measure(photo, { skin: SPOTS.skin });

    expect(answer.status).toBe(200);
    expect(answer.body.data.hair).toBeUndefined();
    expect(ai.calls).toHaveLength(0);
  });

  it('need a key when nobody taps', async () => {
    expect((await measure(await addPhotoOfFace())).status).toBe(409);
  });

  it('are measured where the model points, and nothing is saved', async () => {
    useModel();
    const spot = ([x, y]: readonly number[]) => ({ x, y });
    ai.answers['style:spots'] = {
      skin: spot(SPOTS.skin),
      hair: spot(SPOTS.hair),
      eye: spot(SPOTS.eyes),
      white: null,
      bald: false,
    };

    const { body } = await measure(await addPhotoOfFace());

    expect(colourDistance(body.data.skin, SKIN)).toBeLessThan(3);
    expect(colourDistance(body.data.hair, HAIR)).toBeLessThan(3);
    expect(ai.calls[0].images).toBe(1);
    expect(await lookOf()).toEqual({});
  });

  it('are not to be had from a photo without a face', async () => {
    useModel();
    ai.answers['style:spots'] = { skin: null, hair: null, eye: null, white: null, bald: null };

    expect((await measure(await addPhotoOfFace())).body.code).toBe('no_face');
  });
});

describe('Advice', () => {
  const idea = (details: object = {}) => ({
    type: 'knit',
    name: 'Rust merino crew',
    colour: 'Rust',
    hex: '#a9502a',
    texture: 'knit',
    pattern: 'plain',
    cut: 'straight',
    dressiness: 3,
    fibre: 'Merino wool',
    rain: false,
    why: 'Warm and strong enough for your dark eyes.',
    ...details,
  });
  const SUMMARY = 'Warm, deep colours suit you.';
  const adviceNow = async () => (await dresser.state()).advice;

  beforeEach(useModel);

  describe('for somebody with a profile', () => {
    beforeEach(async () => {
      await dresser.patch('/api/settings', {
        name: 'Wilhelmina',
        body: { height: 183, chest: 92, waist: 76 },
        look: {
          eyes: '#3b2418',
          skin: '#a07e56',
          hair: '#1d1a19',
          born: 2001,
          seems: 'younger',
          rules: [{ id: 'a', say: 'never', type: 'polo', at: 1 }],
        },
      });
      await addPhotoOfFace();
      ai.answers.style = {
        sum: SUMMARY,
        suits: null,
        avoid: null,
        pieces: null,
        ideas: [
          idea(),
          idea({ type: 'polo', name: 'Navy polo', hex: '#232d4b', texture: 'jersey' }),
          idea({ type: 'gilet', name: 'Padded gilet', hex: '#29324f', texture: 'twill' }),
          idea({ hex: 'reddish' }),
        ],
      };
    });
    const askForAdvice = async () => {
      const answer = await dresser.post('/api/style/advice', {});
      await dresser.jobsDone();
      return answer;
    };

    it('leaves the last word to the rules', async () => {
      expect((await askForAdvice()).status).toBe(200);

      const { ideas, why, sum } = (await adviceNow())!;
      expect(ideas.map(one => one.name)).toEqual(['Rust merino crew']);
      expect(why[ideas[0].id]).toBe('Warm and strong enough for your dark eyes');
      expect(sum).toBe(SUMMARY);
      expect((await dresser.state()).notices).toEqual([]);
    });

    it('tells the model what the person looks like, not who they are', async () => {
      await askForAdvice();

      const { images, text } = ai.calls[0];
      expect(images).toBe(0);
      expect(text).toMatch(/height 183 cm/);
      expect(text).toMatch(/looks younger/);
      expect(text).toMatch(/Will not wear: polo/i);
      expect(text).not.toMatch(/Wilhelmina|Uniqlo|£|GBP/);
    });

    it('sends pictures only when asked to, and keeps what was seen in them for the next time', async () => {
      await advise(dresser.server, { photos: true });
      expect(ai.calls.at(-1)!.images).toBe(1);

      await advise(dresser.server);
      expect(ai.calls.at(-1)!.images).toBe(0);
      expect(ai.calls.at(-1)!.text).toContain(SUMMARY);
    });
  });

  it('can be deleted', async () => {
    ai.answers.style = { sum: 'One', suits: null, avoid: null, pieces: null, ideas: [] };
    await advise(dresser.server);
    expect((await adviceNow())!.sum).toBe('One');

    expect((await dresser.delete('/api/style/advice')).status).toBe(200);

    expect(await adviceNow()).toBeUndefined();
  });
});

describe('The profile', () => {
  const EYES_AND_TONES = { eyes: '#3b2418', tones: { navy: 0.5 } };

  it('is saved piece by piece', async () => {
    await setLook(EYES_AND_TONES);
    await setLook({ born: 2001 });

    expect(await lookOf()).toEqual({ ...EYES_AND_TONES, born: 2001 });
  });

  it('can be emptied again, and is still described in plain words', async () => {
    await setLook({ ...EYES_AND_TONES, born: 2001 });

    await setLook({ eyes: null });

    expect((await lookOf()).eyes).toBeUndefined();
    expect(describePerson(dresser.server)).not.toMatch(/undefined|NaN|null/);
  });

  it.each([
    ['a colour in words', { eyes: 'blue' }],
    ['a year of birth long ago', { born: 1700 }],
    ['a tone that does not exist', { tones: { mauve: 1 } }],
    ['a rule that is none', { rules: [{ id: 'a', say: 'maybe', at: 1 }] }],
  ])('refuses %s', async (_, look) => {
    expect((await setLook(look)).status).toBe(400);
  });
});

describe('A tablet on the wall', () => {
  beforeEach(() =>
    dresser.patch('/api/settings', {
      dept: 'men',
      body: { height: 165, chest: 92, waist: 70, hip: 92, inseam: 70 },
      look: {
        eyes: '#5f83a6',
        skin: '#f3e7db',
        hair: '#c9a873',
        born: 2001,
        seems: 'younger',
        note: 'private words',
      },
    }),
  );
  const loadOnTablet = async () => {
    const { code } = (await dresser.post('/api/tablets/code')).body;
    const stranger = clientWith('', () => dresser.server);
    const paired = await stranger.post('/api/tablets/pair', { code, name: 'Hall' });
    const tablet = clientWith(cookieIn(paired.cookies[0]), () => dresser.server);
    return tablet.get('/api/state');
  };

  it('gets the shape, but no measurements, birth year or notes', async () => {
    const { body, text } = await loadOnTablet();

    const { role, settings } = body as State;
    expect(role).toBe('tablet');
    expect(settings.body).toEqual({});
    expect(text).not.toMatch(/private words|"born"|"seems"|"inseam":70/);
    expect(settings.look.derived?.shape).toMatchObject({ tall: 'short', legs: 'short' });
  });

  it.each(['casual', 'smartcasual'] as const)('picks the same %s outfits', async occasion => {
    const mine = await dresser.state();
    const { body: theirs } = await loadOnTablet();
    const outfitsFrom = (state: State) =>
      outfits(state.items, { ...ctxOf(state, occasion), now: mine.now }, { n: 4 }).map(one =>
        one.ids.join(),
      );

    expect(outfitsFrom(theirs)).toEqual(outfitsFrom(mine));
  });
});
