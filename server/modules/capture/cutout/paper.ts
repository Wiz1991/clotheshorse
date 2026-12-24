// A white sheet of paper or a grey card lying beside the garment. It shows the colour of the light.
import { type Lab, palette } from '../colour.ts';
import { type Blob, blobs, fillOf } from './shapes.ts';

/** Flat and even: a sheet of paper or a grey card, not a white shoe. */
export function isEven(
  lab: Float32Array,
  id: Int32Array,
  own: number,
  blob: Blob,
  width: number,
): boolean {
  let sum = 0;
  let squares = 0;
  let count = 0;
  for (let y = blob.y0; y <= blob.y1; y += 2) {
    for (let x = blob.x0; x <= blob.x1; x += 2) {
      if (id[y * width + x] === own) {
        const lightness = lab[(y * width + x) * 3];
        sum += lightness;
        squares += lightness * lightness;
        count++;
      }
    }
  }
  return count > 20 && Math.sqrt(Math.max(0, squares / count - (sum / count) ** 2)) < 5;
}

/** A sheet on the background that was not marked as an object: a bright, even, straight-sided patch that differs from its surroundings. */
export function strayPaper(
  lab: Float32Array,
  garment: Float32Array,
  width: number,
  height: number,
): Lab | undefined {
  const ground = palette(lab, i => garment[i] < 0.1, 9, 3)[0]?.lab;
  if (!ground) {
    return;
  }
  const leastLight = Math.max(66, ground[0] + 9);
  const bright = new Uint8Array(garment.length);
  for (let i = 0; i < bright.length; i++) {
    if (
      garment[i] < 0.1 &&
      lab[i * 3] > leastLight &&
      Math.hypot(lab[i * 3 + 1], lab[i * 3 + 2]) < 18
    ) {
      bright[i] = 1;
    }
  }
  const { id, list } = blobs(bright, width, height);
  let best = 0;
  for (let k = 1; k < list.length; k++) {
    const blob = list[k];
    const share = blob.n / bright.length;
    if (share < 0.006 || share > 0.25 || !isSquarish(blob)) {
      continue;
    }
    if (isEven(lab, id, k, blob, width) && (!best || blob.n > list[best].n)) {
      best = k;
    }
  }
  return best ? palette(lab, i => id[i] === best, 14, 1)[0].lab : undefined;
}

function isSquarish(blob: Blob) {
  const proportion = (blob.x1 - blob.x0 + 1) / (blob.y1 - blob.y0 + 1);
  return fillOf(blob) > 0.72 && proportion > 0.4 && proportion < 2.5;
}
