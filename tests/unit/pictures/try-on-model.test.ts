// Which model makes a try-on: the best one for own clothes, a cheap one for a shop find, another one after a wrong colour.
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { pickModel } from '../../../server/modules/pictures/try-on-model.ts';
import type { Item, TryOn } from '../../../shared/types.ts';

const SUNBURST = 'openrouter:openai/gpt-image-2.5-sunburst';
const NANO_BANANA = 'openrouter:google/gemini-nano-banana-3';
const MUSE = 'openrouter:meta/muse-image-2';
const tee = { id: 'tee', type: 'tee' } as Item;
const jeans = { id: 'jeans', type: 'jeans' } as Item;

const dresserWith = (...tryons: TryOn[]) =>
  ({ store: { all: () => tryons } }) as unknown as Dresser;
const finished = (more: Partial<TryOn>): TryOn => ({
  id: 't1',
  ids: ['tee'],
  photo: 'me',
  state: 'ready',
  model: SUNBURST,
  created: 1,
  checks: [{ name: 'Colour', ok: false }],
  ...more,
});

beforeEach(() => {
  for (const name of ['FAL_KEY', 'FASHN_API_KEY', 'GEMINI_API_KEY', 'OPENAI_API_KEY']) {
    vi.stubEnv(name, '');
  }
  vi.stubEnv('IMAGE_PROVIDER', '');
  vi.stubEnv('IMAGE_MODEL', '');
  vi.stubEnv('OPENROUTER_API_KEY', 'fake');
  return () => vi.unstubAllEnvs();
});

describe('the model for a try-on', () => {
  test('is the most faithful one for own clothes, alone or as an outfit', () => {
    const dresser = dresserWith();

    const models = [[tee], [tee, jeans]].map(items => pickModel(dresser, items, { photo: 'me' }));

    expect(models.map(model => model?.id)).toEqual([SUNBURST, SUNBURST]);
  });

  test('is the cheap one for a shop find', () => {
    const model = pickModel(dresserWith(), [tee], { photo: 'me', deal: 'd1' });

    expect(model?.id).toBe(MUSE);
  });

  test('is another one after a picture with a wrong colour', () => {
    const own = pickModel(dresserWith(finished({})), [tee], { photo: 'me' });
    const find = pickModel(dresserWith(finished({ deal: 'd1', ids: [], model: MUSE })), [tee], {
      photo: 'me',
      deal: 'd1',
    });

    expect(own?.id).toBe(NANO_BANANA);
    expect(find?.id).toBe(SUNBURST);
  });

  test('stays the same when the colour was right, or the wrong one was of other clothes', () => {
    const right = finished({ checks: [{ name: 'Colour', ok: true }] });
    const others = finished({ ids: ['jeans'] });

    const models = [right, others].map(last =>
      pickModel(dresserWith(last), [tee], { photo: 'me' }),
    );

    expect(models.map(model => model?.id)).toEqual([SUNBURST, SUNBURST]);
  });

  test('never sends the photo to another service than the usual one', () => {
    vi.stubEnv('OPENAI_API_KEY', 'fake');
    const usual = 'openai:gpt-image-2.5-sunburst';

    const find = pickModel(dresserWith(), [tee], { photo: 'me', deal: 'd1' });
    const again = pickModel(dresserWith(finished({ model: usual })), [tee], { photo: 'me' });

    expect([find?.id, again?.id]).toEqual([usual, usual]);
  });

  test('is always the one named on the server', () => {
    vi.stubEnv('IMAGE_PROVIDER', 'openrouter');
    vi.stubEnv('IMAGE_MODEL', 'bytedance-seed/seedream-5-0-flash');
    const dresser = dresserWith(
      finished({ model: 'openrouter:bytedance-seed/seedream-5-0-flash' }),
    );

    const model = pickModel(dresser, [tee], { photo: 'me', deal: 'd1' });

    expect(model?.id).toBe('openrouter:bytedance-seed/seedream-5-0-flash');
  });
});
