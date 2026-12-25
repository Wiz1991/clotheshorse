// Small copies of the photo and the result, and the person in them.
import sharp from 'sharp';
import { type Bounds, standing } from '../../../../shared/pose.ts';
import { type Lab, lab } from '../../capture/colour-space.ts';

/** A small RGBA copy, upright, quick to compare. */
export interface SmallPicture {
  data: Buffer;
  width: number;
  height: number;
}
/** With a width it is stretched to fit, else the proportions stay. */
export async function smallPicture(
  picture: Buffer,
  height: number,
  width?: number,
): Promise<SmallPicture> {
  const { data, info } = await sharp(picture)
    .rotate()
    .resize(width ? { width, height, fit: 'fill' } : { height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

export function colourAt({ data, width }: SmallPicture, x: number, y: number): Lab {
  const i = (y * width + x) * 4;
  return lab(data[i], data[i + 1], data[i + 2]);
}

export interface Person {
  /** 1 on the person */
  mask: Uint8Array;
  box: Bounds;
}
/** The person against a calm background. Null when it is too busy to say, or when nobody is there. */
export function findPerson({ data, width, height }: SmallPicture): Person | null {
  const seen = standing(data, width, height);
  return seen.k === 'person' ? { mask: seen.m, box: seen.b } : null;
}
