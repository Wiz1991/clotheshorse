import { type Px, toGrey } from '../photo/pixels.ts';

/** Below this a difference is noise of the camera. */
const NOISE = 6;

/** How much fine detail there is. Only for comparing pictures of the same thing taken right after each other: the one that moved less has more. */
export function measureDetail(picture: Px): number {
  const { values, width, height } = toGrey(picture);
  let sum = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      const contrast =
        4 * values[at] - values[at - 1] - values[at + 1] - values[at - width] - values[at + width];
      if (Math.abs(contrast) > NOISE) {
        sum += contrast * contrast;
      }
    }
  }
  return sum / ((width - 2) * (height - 2));
}
