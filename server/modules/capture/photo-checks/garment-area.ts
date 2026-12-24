// Which part of the photo is looked at: the garment itself, or for close-ups the middle.

import { flood } from '../cutout/flood.ts';
import { blobs, solid } from '../cutout/shapes.ts';
import type { Found } from '../cutout/work.ts';

export interface SmallCopy {
  rgb: Buffer;
  lab: Float32Array;
  width: number;
  height: number;
}

/** A slow answer from the model is not waited for: the plain method is good enough for advice. */
export async function seeGarment(
  finding: Promise<Found>,
  patience: number,
  small: SmallCopy,
): Promise<Found> {
  const found = await Promise.race([
    finding.catch(() => null),
    new Promise<null>(resolve => setTimeout(() => resolve(null), patience).unref()),
  ]);
  return found ?? findPlainly(small);
}

function findPlainly({ lab, width, height }: SmallCopy): Found {
  const { garment, ok } = flood(lab, width, height);
  const { id, list } = blobs(solid(garment), width, height);
  let largest = 0;
  for (let k = 1; k < list.length; k++) {
    if (list[k].n > list[largest].n) {
      largest = k;
    }
  }
  const mask = new Uint8Array(id.length);
  if (largest) {
    for (let i = 0; i < mask.length; i++) {
      mask[i] = id[i] === largest ? 1 : 0;
    }
  }
  const share = list[largest].n / mask.length;
  return { mask, width, height, share, confident: ok, method: 'plain' };
}

/** The found garment at the size of the small copy. The whole picture when nothing was found. */
export function garmentArea(found: Found, { width, height }: SmallCopy): Uint8Array {
  if (!found.confident && found.share < 0.02) {
    return new Uint8Array(width * height).fill(1);
  }
  if (found.width === width && found.height === height) {
    return found.mask;
  }
  const area = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const fromY = Math.min(found.height - 1, ((y * found.height) / height) | 0);
    for (let x = 0; x < width; x++) {
      const fromX = Math.min(found.width - 1, ((x * found.width) / width) | 0);
      area[y * width + x] = found.mask[fromY * found.width + fromX];
    }
  }
  return area;
}

/** Without the outermost `margin`, a share of the width and of the height. */
export function middleArea({ width, height }: SmallCopy, margin: number): Uint8Array {
  const area = new Uint8Array(width * height);
  const marginX = width * margin;
  const marginY = height * margin;
  for (let y = Math.ceil(marginY); y < height - marginY; y++) {
    for (let x = Math.ceil(marginX); x < width - marginX; x++) {
      area[y * width + x] = 1;
    }
  }
  return area;
}
