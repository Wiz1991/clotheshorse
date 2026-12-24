// The subject of a picture on plain ground, by simple image maths.
import sharp from 'sharp';
import { boundsOf } from '../../../../shared/pose.ts';
import { median, quantile } from './statistics.ts';

const CLEAR = '#0000';

/** Which pixels of an RGBA picture belong to the subject: the transparency when there is any, else everything that is not joined to the edge by an even background. */
export function maskOf(rgba: Buffer, width: number, height: number): Uint8Array {
  const total = width * height;
  let clear = 0;
  for (let i = 0; i < total; i++) {
    if (rgba[i * 4 + 3] < 128) {
      clear++;
    }
  }
  return clear > total * 0.02 ? opaquePart(rgba, total) : offTheGround(rgba, width, height);
}

function opaquePart(rgba: Buffer, total: number) {
  const mask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    mask[i] = rgba[i * 4 + 3] >= 128 ? 1 : 0;
  }
  return mask;
}

/** The middle colour along the edge of the picture, and how far the ground may be from it. */
function measureGround(rgba: Buffer, width: number, height: number) {
  const edge: number[][] = [[], [], []];
  const add = (pixel: number) => {
    for (let channel = 0; channel < 3; channel++) {
      edge[channel].push(rgba[pixel * 4 + channel]);
    }
  };
  for (let x = 0; x < width; x++) {
    add(x);
    add((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    add(y * width);
    add(y * width + width - 1);
  }
  const ground = edge.map(median);
  const distances = edge[0].map((_, i) =>
    Math.max(...edge.map((values, channel) => Math.abs(values[i] - ground[channel]))),
  );
  const tolerance = Math.max(14, Math.min(34, quantile(distances, 0.8) * 1.8 + 8));
  return { ground, tolerance };
}

/** Walks in from the border; a soft shadow is followed because each step may differ a little from the last one as well. */
function offTheGround(rgba: Buffer, width: number, height: number) {
  const { ground, tolerance } = measureGround(rgba, width, height);
  const total = width * height;
  const mask = new Uint8Array(total).fill(1);
  const stack = new Int32Array(total);
  let waiting = 0;
  const visit = (pixel: number, from: number) => {
    if (!mask[pixel]) {
      return;
    }
    let distance = 0;
    let step = 0;
    for (let channel = 0; channel < 3; channel++) {
      const value = rgba[pixel * 4 + channel];
      distance = Math.max(distance, Math.abs(value - ground[channel]));
      if (from >= 0) {
        step = Math.max(step, Math.abs(value - rgba[from * 4 + channel]));
      }
    }
    const isShadow = from >= 0 && step <= 3 && distance <= tolerance * 2.2;
    if (distance <= tolerance || isShadow) {
      mask[pixel] = 0;
      stack[waiting++] = pixel;
    }
  };
  for (let x = 0; x < width; x++) {
    visit(x, -1);
    visit((height - 1) * width + x, -1);
  }
  for (let y = 0; y < height; y++) {
    visit(y * width, -1);
    visit(y * width + width - 1, -1);
  }
  while (waiting) {
    const pixel = stack[--waiting];
    const x = pixel % width;
    if (x) {
      visit(pixel - 1, pixel);
    }
    if (x < width - 1) {
      visit(pixel + 1, pixel);
    }
    if (pixel >= width) {
      visit(pixel - width, pixel);
    }
    if (pixel < total - width) {
      visit(pixel + width, pixel);
    }
  }
  return mask;
}

/** Simple background removal for a picture on plain ground, on the same 1000 x 1200 canvas as every other tile. Used only when the proper cut-out is not available. */
export async function plainCut(picture: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(picture)
    .rotate()
    .resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let mask = maskOf(data, width, height);
  // the outermost pixels are half background
  for (let round = 0; round < (height > 800 ? 2 : 1); round++) {
    mask = withoutRim(mask, width, height);
  }
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) {
      data[i * 4 + 3] = 0;
    }
  }
  const box = boundsOf(mask, width, height);
  if (!box) {
    return sharp(picture)
      .resize(1000, 1200, { fit: 'contain', background: CLEAR })
      .png()
      .toBuffer();
  }
  const garment = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left: box.x, top: box.y, width: box.w, height: box.h })
    .resize({ width: 880, height: 1080, fit: 'inside' })
    .png()
    .toBuffer();
  return sharp({ create: { width: 1000, height: 1200, channels: 4, background: CLEAR } })
    .composite([{ input: garment, gravity: 'centre' }])
    .png()
    .toBuffer();
}

function withoutRim(mask: Uint8Array, width: number, height: number) {
  const inner = mask.slice();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (
        mask[i] &&
        ((x && !mask[i - 1]) ||
          (x < width - 1 && !mask[i + 1]) ||
          (y && !mask[i - width]) ||
          (y < height - 1 && !mask[i + width]))
      ) {
        inner[i] = 0;
      }
    }
  }
  return inner;
}
