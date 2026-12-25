// A garment ready to be measured: alone, cropped to its edges and at a fixed height.
import sharp from 'sharp';
import { boundsOf } from '../../../../shared/pose.ts';
import { lab } from '../../capture/colour-space.ts';
import { maskOf } from './plain-ground.ts';

export interface GarmentPixels {
  width: number;
  height: number;
  /** 1 on the garment */
  mask: Uint8Array;
  L: Float32Array;
  a: Float32Array;
  b: Float32Array;
}
interface Rgba {
  data: Buffer;
  width: number;
  height: number;
}

/** `degrees` turns it upright first. Null when there is nothing on the ground. */
export async function garmentPixels(
  picture: Buffer,
  height: number,
  degrees = 0,
): Promise<GarmentPixels | null> {
  let { image, mask } = await withoutGround(picture);
  if (degrees) {
    image = await turned(image, degrees);
    mask = opaque(image, 128);
  }
  const box = boundsOf(mask, image.width, image.height);
  if (!box) {
    return null;
  }
  const { data, info } = await fromRgba(image)
    .extract({ left: box.x, top: box.y, width: box.w, height: box.h })
    .resize({ height })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return toPixels({ data, width: info.width, height: info.height });
}

const fromRgba = ({ data, width, height }: Rgba) =>
  sharp(data, { raw: { width, height, channels: 4 } });

async function withoutGround(picture: Buffer): Promise<{ image: Rgba; mask: Uint8Array }> {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const mask = maskOf(data, width, height);
  for (let i = 0; i < mask.length; i++) {
    data[i * 4 + 3] = mask[i] ? 255 : 0;
  }
  return { image: { data, width, height }, mask };
}

async function turned(image: Rgba, degrees: number): Promise<Rgba> {
  const { data, info } = await fromRgba(image)
    .rotate(degrees, { background: '#0000' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function opaque({ data, width, height }: Rgba, least: number) {
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i++) {
    mask[i] = data[i * 4 + 3] >= least ? 1 : 0;
  }
  return mask;
}

function toPixels(image: Rgba): GarmentPixels {
  const { data, width, height } = image;
  const total = width * height;
  const L = new Float32Array(total);
  const a = new Float32Array(total);
  const b = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const colour = lab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    L[i] = colour[0];
    a[i] = colour[1];
    b[i] = colour[2];
  }
  return { width, height, mask: opaque(image, 201), L, a, b };
}
