// How a picture is framed for a product box: every garment about as large, whatever is around it.
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { maskOf } from '../../../server/modules/pictures/fidelity/plain-ground.ts';
import { makeTile } from '../../../server/modules/pictures/tile-picture.ts';
import { boundsOf } from '../../../shared/pose.ts';

interface Shot {
  width: number;
  height: number;
  garment: { left: number; top: number; width: number; height: number };
  ground?: string;
}

/** A plain dark garment somewhere on a plain ground. */
const shoot = ({ width, height, garment, ground = '#ffffff' }: Shot) => {
  const { left, top, ...size } = garment;
  const cloth = { create: { ...size, channels: 3 as const, background: '#26304f' } };
  return sharp({ create: { width, height, channels: 3, background: ground } })
    .composite([{ input: cloth, left, top }])
    .jpeg({ quality: 95 })
    .toBuffer();
};

async function measure(tile: Buffer) {
  const { data, info } = await sharp(tile)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const { x, y, w, h } = boundsOf(maskOf(data, width, height), width, height)!;
  return {
    shape: width / height,
    share: Math.max(w / width, h / height),
    middle: [(x + w / 2) / width, (y + h / 2) / height],
  };
}

describe('a garment on an even ground', () => {
  it.each<[string, Shot]>([
    [
      'small in a wide white edge',
      { width: 800, height: 1200, garment: { left: 300, top: 500, width: 200, height: 240 } },
    ],
    [
      'close to the edges',
      { width: 800, height: 1000, garment: { left: 15, top: 15, width: 770, height: 970 } },
    ],
    [
      'not in the middle of a wide picture',
      { width: 1400, height: 700, garment: { left: 60, top: 100, width: 420, height: 500 } },
    ],
    [
      'long and narrow, on grey',
      {
        width: 500,
        height: 1500,
        garment: { left: 150, top: 60, width: 200, height: 1380 },
        ground: '#eeeeec',
      },
    ],
  ])('is as large as any other and in the middle: %s', async (_, shot) => {
    const { shape, share, middle } = await measure(await makeTile(await shoot(shot), 480));

    expect(shape).toBeCloseTo(5 / 6, 1);
    expect(share).toBeGreaterThan(0.71);
    expect(share).toBeLessThan(0.77);
    expect(middle[0]).toBeCloseTo(0.5, 1);
    expect(middle[1]).toBeCloseTo(0.5, 1);
  });
});

it('a garment that runs out of the picture keeps the frame of the photographer', async () => {
  const picture = await shoot({
    width: 800,
    height: 1200,
    garment: { left: 200, top: 300, width: 400, height: 900 },
  });

  const { width, height } = await sharp(await makeTile(picture, 480)).metadata();

  expect([width, height]).toEqual([480, 720]);
});

it('a cut-out is left as it is', async () => {
  const cutOut = await sharp({
    create: { width: 1000, height: 1200, channels: 4, background: '#0000' },
  })
    .png()
    .toBuffer();

  const { width, height, hasAlpha } = await sharp(await makeTile(cutOut, 480)).metadata();

  expect([width, height, hasAlpha]).toEqual([480, 576, true]);
});
