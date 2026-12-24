// Naming a garment from its photos.
import { beforeEach, describe, expect, it } from 'vitest';
import { identify } from '../../../server/modules/capture/identify.ts';
import type { Draft } from '../../../shared/types.ts';
import { aPhoto } from '../../fixtures/photo.ts';
import { type Shopping, startShopping } from '../../fixtures/shopping.ts';

describe('a draft with a photo and a brand from its label', () => {
  let dresser: Shopping;
  let draft: Draft;
  beforeEach(async () => {
    dresser = await startShopping();
    const front = (await dresser.server.media.save(await aPhoto('#a9c0dc'), 'raw')).id;
    draft = {
      id: 'd1',
      from: 'photos',
      state: 'working',
      item: { photos: { front }, brand: 'Arket', src: { brand: 'label' } },
      unsure: [],
      created: 1,
    };
  });

  it('stays as it is without a key', async () => {
    expect(await identify(dresser.server, draft)).toEqual({});
  });

  it('gets a name without a fibre, marks doubts, and keeps the brand of the label', async () => {
    dresser.useAI();
    dresser.ai.answers.identify = {
      type: 'knit',
      name: 'Merino crew jumper',
      colour: 'Navy',
      hex: '#1f2a44',
      pattern: 'plain',
      texture: 'knit',
      brand: 'Other',
      dressiness: 3.4,
      warmth: 'heavy',
      rain: false,
      unsure: ['colour'],
    };

    const { item, unsure } = await identify(dresser.server, draft);

    expect(item).toMatchObject({
      type: 'knit',
      name: 'Crew jumper',
      brand: 'Arket',
      f: 3.5,
      src: { type: 'photo', colour: 'guess', brand: 'label' },
    });
    expect(item!.comp).toBeUndefined();
    expect(unsure).toEqual(['colour']);
    expect(dresser.ai.calls.at(-1)!.images).toBe(1);
  });
});
