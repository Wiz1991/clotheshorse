import { clamp, halvePicture, type Px, toGrey } from './pixels.ts';

/**
 * Is there weave or knit, or only smooth colour? The contrast of thread-sized structures in % of the local brightness.
 * It measures how much neighbouring points agree after folds and shading are taken out: threads do, sensor noise does not.
 */
export function measureWeave(picture: Px): { any: number; thread: number } {
  const quarter = halvePicture(halvePicture(picture));
  const thread = measureStructure(quarter, 2);
  return {
    any: Math.max(thread, measureStructure(quarter, 4), measureStructure(halvePicture(quarter), 4)),
    thread,
  };
}

/** Contrast of structures up to about `radius` pixels wide. */
function measureStructure(picture: Px, radius: number): number {
  const { values, width, height } = toGrey(picture);
  const sums = sumFromCorner(values, width, height);
  const side = 2 * radius + 1;
  const detail = new Float32Array(width * height);
  let brightness = 0;
  for (let y = radius; y < height - radius; y++) {
    for (let x = radius; x < width - radius; x++) {
      const at = y * width + x;
      const above = (y - radius) * (width + 1);
      const below = (y + radius + 1) * (width + 1);
      const around =
        sums[below + x + radius + 1] -
        sums[below + x - radius] -
        sums[above + x + radius + 1] +
        sums[above + x - radius];
      detail[at] = clamp(values[at] - around / side ** 2, -40, 40);
      brightness += values[at];
    }
  }

  let agreement = 0;
  let count = 0;
  for (let y = radius; y < height - radius - 1; y++) {
    for (let x = radius; x < width - radius - 1; x++) {
      const at = y * width + x;
      agreement += (detail[at] * (detail[at + 1] + detail[at + width])) / 2;
      count++;
    }
  }
  return (Math.sqrt(Math.max(0, agreement / count - 0.3)) / (brightness / count + 12)) * 100;
}

/** Each point holds the sum of everything above and left of it, so the sum of any square takes four look-ups. */
function sumFromCorner(values: Float32Array, width: number, height: number): Float64Array {
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += values[y * width + x];
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
    }
  }
  return sums;
}
