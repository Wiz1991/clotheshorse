// The colour of the cloth in a finished picture, and moving it to the colour in the shop.
import sharp from 'sharp';
import { type Lab, lab, rgb } from '../../capture/colour-space.ts';

const FEWEST_PATCHES = 6;

/** Measured the same way as on the shop's picture: small patches, the middle one of many. Null when too little cloth is seen. */
export async function clothOf(picture: Buffer): Promise<Lab | null> {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const reach = Math.round(width * 0.015);
  const patches: Lab[] = [];
  for (let y = reach; y < height - reach; y += reach * 3) {
    for (let x = reach; x < width - reach; x += reach * 3) {
      const colour = patchColour(data, width, x, y, reach);
      if (colour) {
        patches.push(colour);
      }
    }
  }
  if (patches.length < FEWEST_PATCHES) {
    return null;
  }
  const middleOf = (channel: number) => {
    const values = patches.map(patch => patch[channel]).sort((a, b) => a - b);
    return values[values.length >> 1];
  };
  return [middleOf(0), middleOf(1), middleOf(2)];
}

/** The mean colour around a pixel. Null when a part of it is no cloth. */
function patchColour(rgba: Buffer, width: number, x: number, y: number, reach: number): Lab | null {
  let red = 0;
  let green = 0;
  let blue = 0;
  let count = 0;
  for (let dy = -reach; dy <= reach; dy += 2) {
    for (let dx = -reach; dx <= reach; dx += 2) {
      const i = ((y + dy) * width + x + dx) * 4;
      if (rgba[i + 3] < 200) {
        return null;
      }
      red += rgba[i];
      green += rgba[i + 1];
      blue += rgba[i + 2];
      count++;
    }
  }
  return lab(Math.round(red / count), Math.round(green / count), Math.round(blue / count));
}

/** Moves the whole picture by an even step in colour, which takes out the usual warm or cool cast. */
export async function shiftColour(picture: Buffer, [byL, byA, byB]: Lab): Promise<Buffer> {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]) {
      const [L, a, b] = lab(data[i], data[i + 1], data[i + 2]);
      const moved = rgb([Math.max(0, Math.min(100, L + byL)), a + byA, b + byB]);
      data[i] = moved[0];
      data[i + 1] = moved[1];
      data[i + 2] = moved[2];
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}
