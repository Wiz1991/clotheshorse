// Pictures through OpenRouter: what a model takes, learned before the first order.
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
test('what the models in use take is asked for once, at the start', async () => {
  process.env.IMAGE_MODEL = 'bytedance-seed/seedream-5-5';
  expect(choose('flat')!.name).toBe('bytedance-seed/seedream-5-5');
  await learnChosen();
  await learnChosen();
  expect(f.seen.filter(x => x.includes('/images/models/'))).toEqual([
    'GET /openrouter/v1/images/models/bytedance-seed/seedream-5-5/endpoints',
  ]);
  forgetPictures();
  process.env.IMAGE_PROVIDER = 'openai';
  process.env.OPENAI_API_KEY = 'fake';
  process.env.IMAGE_MODEL = '';
  f.seen.length = 0;
  await learnChosen();
  expect(f.seen).toEqual([]);
});
