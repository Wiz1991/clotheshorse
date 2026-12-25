import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import type { Media } from '../../../server/core/media.ts';
import { clothCloseup } from '../../../server/modules/pictures/try-on/cloth-closeup.ts';
import { cutOf, cutWords, sizeWords } from '../../../server/modules/pictures/try-on/cut-words.ts';
import { studioPrompt } from '../../../server/modules/pictures/try-on/studio.prompt.ts';
import { tryPrompt } from '../../../server/modules/pictures/try-on/try-on.prompt.ts';
import { blank } from '../../../server/modules/wardrobe/garment-fields.ts';
import { STUDIO_POSES } from '../../../shared/studio.ts';
import type { Item } from '../../../shared/types.ts';
import { photoForAnother } from '../../../web/src/features/try-on/try-ons.ts';

const garment = (more: Partial<Item>): Item => ({ ...blank(1), name: 'T-shirt', ...more });

describe('the cut of a garment', () => {
  it.each([
    ['AIRism Cotton Oversized Crew Neck T-Shirt', 'oversized'],
    ['Over-sized relaxed tee', 'oversized'],
    ['Wide-leg trousers', 'relaxed'],
    ['Slim jeans', 'slim'],
    ['Regular fit polo', 'regular'],
    ['Loose knit jumper', undefined],
    ['Tight weave shirt', undefined],
    ['Wide stripe shirt', undefined],
  ])('is read from the name: %s', (name, cut) => {
    expect(cutOf(garment({ name }))).toBe(cut);
  });

  it('is taken from the tags of the person before what was seen in a photo', () => {
    const tee = garment({ tags: ['slim'], labels: { kinds: ['oversized tee'] } });

    expect(cutOf(tee)).toBe('slim');
  });

  it('is taken from the description when nobody named it', () => {
    expect(cutOf(garment({ labels: { kinds: ['oversized tee'] } }))).toBe('oversized');
  });

  it('is described for legs in another way than for a shirt', () => {
    expect(cutWords(garment({ name: 'Relaxed fit', type: 'jeans' }))).toMatch(/legs/);
    expect(cutWords(garment({ name: 'Relaxed fit' }))).toMatch(/sleeves/);
  });

  it('says nothing about shoes', () => {
    expect(cutWords(garment({ name: 'Slim trainers', type: 'sneaker' }))).toBe('');
  });
});

describe('the size beside the usual one', () => {
  it.each([
    ['M', 'M', 'in the size this person usually wears'],
    ['XL', 'M', '2 sizes larger than this person usually wears'],
    ['S', 'M', '1 size smaller than this person usually wears'],
    ['2XL', 'XL', '1 size larger than this person usually wears'],
    ['40', 'M', ''],
    ['M', '', ''],
  ])('%s for somebody who wears %s', (size, top, words) => {
    expect(sizeWords(garment({ size }), { top })).toBe(words);
  });
});

describe('what the picture model is asked for', () => {
  it('names the cut, and says that the clothes in the photo are no guide', () => {
    const tee = garment({ name: 'Oversized T-shirt', size: 'M' });

    const prompt = tryPrompt([tee], {}, { sizes: { top: 'M' } });

    expect(prompt).toMatch(/oversized t-shirt \(picture 2\)/i);
    expect(prompt).toMatch(/shoulder seams dropped/);
    expect(prompt).toMatch(/in the size this person usually wears/);
    expect(prompt).toMatch(/do not follow their outline/);
  });

  it('names the cloth and the picture that shows it from close up', () => {
    const polo = garment({ type: 'knit', texture: 'rib' });

    const prompt = tryPrompt([polo], {}, { cloths: [{ item: polo, picture: 3 }], face: 4 });

    expect(prompt).toMatch(/ribbed knit/);
    expect(prompt).toMatch(/Picture 3 is a close-up of the cloth/);
    expect(prompt).toMatch(/Picture 4 is a close-up of the same person/);
  });

  it('for a studio photo asks for another pose each time one is chosen', () => {
    const prompts = STUDIO_POSES.map(pose => studioPrompt({}, { pose }));

    expect(new Set(prompts).size).toBe(STUDIO_POSES.length);
    expect(studioPrompt({}, { pose: 'walking' })).toMatch(/Pose: walking/);
  });

  it('for a studio photo keeps the build and takes the face from the close photo', () => {
    const prompt = studioPrompt({ height: 177 }, { side: 3 });

    expect(prompt).toMatch(/Picture 2 is a close-up/);
    expect(prompt).toMatch(/Picture 3 shows them turned/);
    expect(prompt).toMatch(/177 cm/);
    expect(prompt).toMatch(/Do not make them slimmer/);
  });
});

describe('the close-up of the cloth', () => {
  const draw = (width: number) =>
    sharp({ create: { width, height: 1200, channels: 4, background: '#40502f' } })
      .extend({ top: 40, bottom: 40, left: 40, right: 40, background: '#00000000' })
      .png()
      .toBuffer();
  const noFiles = { exists: async () => false } as unknown as Media;

  it('is cut out of the picture of a ribbed garment', async () => {
    const buf = await draw(1000);

    const piece = await clothCloseup(noFiles, garment({ texture: 'rib' }), { buf, plain: true });

    const { width, height } = await sharp(piece!).metadata();
    expect([width, height]).toEqual([400, 400]);
  });

  it.each([
    ['cloth without relief', 'jersey', 1000, true],
    ['a small picture', 'rib', 300, true],
    ['a picture with somebody in it', 'rib', 1000, false],
  ] as const)('is left out for %s', async (_, texture, width, plain) => {
    const buf = await draw(width);

    expect(await clothCloseup(noFiles, garment({ texture }), { buf, plain })).toBeNull();
  });
});

describe('the photo for another picture of the same clothes', () => {
  const bodyPhotos = [
    { id: 'f', kind: 'front' as const, at: 1 },
    { id: 's', kind: 'side' as const, at: 1 },
  ];
  const after = (photo: string) => photoForAnother({ bodyPhotos } as never, { photo } as never);

  it('stays the same for another side', () => {
    expect(after('s')).toBe('s');
  });

  it('is left to the server from the front, so that a studio photo made since is used', () => {
    expect(after('f')).toBeUndefined();
    expect(after('gone')).toBeUndefined();
  });
});
