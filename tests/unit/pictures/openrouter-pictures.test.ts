// Pictures through OpenRouter: the real price of a model before the first order, and only what that model takes.
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import {
  choose,
  forgetPictures,
  learnChosen,
  learnPictures,
  modelOf,
  type Shot,
} from '../../../server/ai/picture-models.ts';
import { startFakePictures } from '../../fakes/pictures.ts';

let f: Awaited<ReturnType<typeof startFakePictures>>;
const was = { ...process.env };
beforeAll(async () => {
  f = await startFakePictures();
});
afterAll(async () => {
  process.env = was;
  await f.close();
});
beforeEach(() => {
  process.env = { ...was, ...f.env, IMAGE_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'fake' };
  delete process.env.IMAGE_MODEL;
  delete process.env.IMAGE_PRICE_USD;
  forgetPictures();
  f.seen.length = 0;
});
const shot = (what: Shot['what'], n: number): Shot => ({
  what,
  prompt: 'p',
  images: Array.from({ length: n }, () => Buffer.alloc(0)),
  n: 1,
  ratio: 2 / 3,
});
const of = (name: string) => modelOf('openrouter:' + name)!;
const price = (name: string, s: Shot) => +of(name).price(s, 1).toFixed(3);
test('an unknown price is counted high until the list has been read, then as it is', async () => {
  expect(price('bytedance-seed/seedream-5-5', shot('flatlay', 1))).toBe(0.2);
  for (const m of [
    'bytedance-seed/seedream-5-5',
    'google/gemini-nano-banana-3',
    'krea/krea-2-large',
  ]) {
    await learnPictures(m);
  }
  expect(
    price('bytedance-seed/seedream-5-5', shot('flatlay', 1)),
    'one picture and one sent along',
  ).toBe(0.033);
  expect(
    price('bytedance-seed/seedream-5-5', shot('tryon', 4)),
    'the large size and four sent along',
  ).toBe(0.072);
  expect(price('google/gemini-nano-banana-3', shot('flatlay', 1))).toBe(0.041);
  expect(price('openai/gpt-image-2.5-sunburst', shot('flatlay', 1))).toBeGreaterThan(0.05);
  await learnPictures('nobody/knows');
  expect(price('nobody/knows', shot('flatlay', 1))).toBe(0.2);
});
test('a model gets the sizes and the number of pictures it takes', async () => {
  await learnPictures('krea/krea-2-large');
  await learnPictures('words/only');
  expect(of('krea/krea-2-large').refs).toBe(1);
  expect(of('krea/krea-2-large').body(shot('tryon', 1), ['data:x'], 1)).toMatchObject({
    resolution: '1K',
    aspect_ratio: '2:3',
    input_references: [{ image_url: { url: 'data:x' } }],
  });
  expect(of('words/only').use, 'it cannot see a photo').toEqual([]);
});
test('the prices of the models in use are asked for once, at the start', async () => {
  process.env.IMAGE_MODEL = 'bytedance-seed/seedream-5-5';
  expect(choose('flat')!.name).toBe('bytedance-seed/seedream-5-5');
  await learnChosen();
  await learnChosen();
  expect(f.seen.filter(x => x.includes('/images/models/'))).toEqual([
    'GET /openrouter/v1/images/models/bytedance-seed/seedream-5-5/endpoints',
  ]);
  expect(choose('outfit')!.price(shot('tryon', 4), 1)).toBeLessThan(0.1);
  forgetPictures();
  process.env.IMAGE_PROVIDER = 'openai';
  process.env.OPENAI_API_KEY = 'fake';
  process.env.IMAGE_MODEL = '';
  f.seen.length = 0;
  await learnChosen();
  expect(f.seen).toEqual([]);
});
