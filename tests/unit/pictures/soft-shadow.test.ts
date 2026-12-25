import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { withSoftShadow } from '../../../server/modules/pictures/soft-shadow.ts';

/** A navy square of 400 in the middle of a clear canvas. */
const square = () =>
  sharp({ create: { width: 1000, height: 1200, channels: 4, background: '#0000' } })
    .composite([
      {
        input: { create: { width: 400, height: 400, channels: 4, background: '#2f4a78' } },
        left: 300,
        top: 400,
      },
    ])
    .png()
    .toBuffer();

async function pixelReader(picture: Buffer) {
  const { data, info } = await sharp(picture).raw().toBuffer({ resolveWithObject: true });
  return (x: number, y: number) => {
    const start = (y * info.width + x) * 4;
    return [...data.subarray(start, start + 4)];
  };
}

describe('the soft shadow of a product picture', () => {
  it('leaves the garment as it is', async () => {
    const at = await pixelReader(await withSoftShadow(await square()));

    expect(at(500, 600)).toEqual([0x2f, 0x4a, 0x78, 255]);
    expect(at(301, 401)).toEqual([0x2f, 0x4a, 0x78, 255]);
  });

  it('is black, faint, and lies more below the garment than above', async () => {
    const at = await pixelReader(await withSoftShadow(await square()));

    const [red, green, blue, below] = at(500, 805);
    const [, , , above] = at(500, 394);
    expect(Math.max(red, green, blue)).toBeLessThan(5);
    expect(below).toBeGreaterThan(above);
    expect(below).toBeLessThan(90);
  });

  it('keeps the rest of the canvas clear', async () => {
    const at = await pixelReader(await withSoftShadow(await square()));

    expect(at(5, 5)[3]).toBe(0);
    expect(at(995, 1195)[3]).toBe(0);
  });
});
