import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { contactSheet } from '../../../server/modules/shop/finds/contact-sheet.ts';

const aPicture = (background: string) =>
  sharp({ create: { width: 60, height: 90, channels: 3, background } })
    .png()
    .toBuffer();
const pixel = async (sheet: Buffer, left: number, top: number) => [
  ...(await sharp(sheet).extract({ left, top, width: 1, height: 1 }).raw().toBuffer()),
];

describe('a sheet of pictures', () => {
  it('puts the pictures side by side, in order', async () => {
    const sheet = await contactSheet([await aPicture('#ff0000'), await aPicture('#0000ff')]);

    const [red] = await pixel(sheet, 150, 160);
    const [, , blue] = await pixel(sheet, 450, 160);

    expect(red).toBeGreaterThan(200);
    expect(blue).toBeGreaterThan(200);
  });
  it('stays within the size a model looks at, however many there are', async () => {
    const picture = await aPicture('#4b4f3a');

    const { width, height } = await sharp(await contactSheet(Array(40).fill(picture))).metadata();

    expect(Math.max(width, height)).toBeLessThanOrEqual(1568);
  });
});
