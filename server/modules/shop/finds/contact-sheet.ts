// Many pictures of clothes on one sheet, each with a number, so that a model sees them side by side for the price of one picture.
import sharp, { type OverlayOptions } from 'sharp';

/** Models make anything larger smaller again. */
const WIDEST = 1560;
const USUAL_CELL = 300;
const LABEL = 34;
const GAP = 10;

/** Digits drawn from bars, because a server may have no fonts. Bars: top, upper left, upper right, middle, lower left, lower right, bottom. */
const DIGITS = [
  '1110111',
  '0010010',
  '1011101',
  '1011011',
  '0111010',
  '1101011',
  '1101111',
  '1010010',
  '1111111',
  '1111011',
];
const BARS = [
  [0, 0, 12, 3],
  [0, 0, 3, 12],
  [9, 0, 3, 12],
  [0, 10, 12, 3],
  [0, 11, 3, 12],
  [9, 11, 3, 12],
  [0, 20, 12, 3],
];
function drawNumber(value: number, left: number, top: number): string {
  return [...String(value)]
    .flatMap((digit, position) =>
      BARS.filter((_, bar) => DIGITS[+digit][bar] === '1').map(
        ([x, y, width, height]) =>
          `<rect x="${left + position * 17 + x}" y="${top + y}" width="${width}" height="${height}"/>`,
      ),
    )
    .join('');
}

/** Numbered from 1, left to right and then down. `largest`: how wide one picture gets at most. */
export async function contactSheet(pictures: Buffer[], largest = USUAL_CELL): Promise<Buffer> {
  const columns = Math.min(8, Math.ceil(Math.sqrt(pictures.length * 1.3)));
  const rows = Math.ceil(pictures.length / columns);
  const cell = Math.min(largest, Math.floor(WIDEST / columns));
  const corner = (index: number) => ({
    left: (index % columns) * cell,
    top: Math.floor(index / columns) * cell,
  });
  const layers: OverlayOptions[] = [];
  for (const [index, picture] of pictures.entries()) {
    const { left, top } = corner(index);
    const input = await sharp(picture)
      .rotate()
      .resize({
        width: cell - 2 * GAP,
        height: cell - LABEL - GAP,
        fit: 'contain',
        background: '#ffffff',
      })
      .flatten({ background: '#ffffff' })
      .png()
      .toBuffer();
    layers.push({ input, left: left + GAP, top: top + LABEL });
  }
  const numbers = pictures
    .map((_, index) => {
      const { left, top } = corner(index);
      return drawNumber(index + 1, left + GAP, top + 6);
    })
    .join('');
  const width = columns * cell;
  const height = rows * cell;
  layers.push({
    input: Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${numbers}</svg>`,
    ),
    left: 0,
    top: 0,
  });
  return sharp({ create: { width, height, channels: 3, background: '#ffffff' } })
    .composite(layers)
    .jpeg({ quality: 84 })
    .toBuffer();
}
