// Colour maths: from Lab back to a colour, how far apart two colours are, and the few colours a picture is made of.
import {
  convertLab65ToRgb,
  convertLrgbToRgb,
  differenceCiede2000,
  formatHex,
  modeLab65,
  modeRgb,
  useMode,
} from 'culori/fn';
import { type Lab, lab } from '../../../shared/clothes/lab.ts';

export { hexLab, type Lab, LIGHT, lab } from '../../../shared/clothes/lab.ts';
export interface Swatch {
  lab: Lab;
  share: number;
}

useMode(modeRgb);
useMode(modeLab65);

const byteOf = (value: number) => Math.round(255 * Math.min(1, Math.max(0, value)));
/** From an amount of light, 0 to 1, to the byte that is stored. */
export const toByte = (light: number) => byteOf(convertLrgbToRgb({ r: light, g: 0, b: 0 }).r);

export const named = ([l, a, b]: Lab) => ({ mode: 'lab65' as const, l, a, b });
export function rgb(colour: Lab): [number, number, number] {
  const { r, g, b } = convertLab65ToRgb(named(colour));
  return [byteOf(r), byteOf(g), byteOf(b)];
}
export const labHex = (colour: Lab) => formatHex(convertLab65ToRgb(named(colour)));

const ciede2000 = differenceCiede2000();
const ciede2000OfCloth = differenceCiede2000(2);
/** How different two colours look. About 2 is just visible. */
export const deltaE = (one: Lab, other: Lab) => ciede2000(named(one), named(other));
/** The textile trade halves the weight of lightness, which also forgives the shadows of a home photo. */
export const clothDeltaE = (one: Lab, other: Lab) => ciede2000OfCloth(named(one), named(other));

/** RGB bytes to Lab, three floats per pixel. `step` is the number of bytes per pixel in the source. */
export function toLab(pixels: Uint8Array, count: number, step = 3): Float32Array {
  const all = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const at = i * step;
    all.set(lab(pixels[at], pixels[at + 1], pixels[at + 2]), i * 3);
  }
  return all;
}

/** Distance that mostly ignores light and shade, for deciding whether two patches are the same cloth. */
export const clothDist = (
  one: ArrayLike<number>,
  other: ArrayLike<number>,
  oneAt = 0,
  otherAt = 0,
) =>
  Math.hypot(
    (one[oneAt] - other[otherAt]) * 0.45,
    one[oneAt + 1] - other[otherAt + 1],
    one[oneAt + 2] - other[otherAt + 2],
  );

interface Bin {
  count: number;
  /** sums over the pixels in it */
  L: number;
  a: number;
  b: number;
}
/** Pixels sorted into small boxes of similar colour, the fullest first. */
function colourBins(lab: Float32Array, use: (pixel: number) => boolean): Bin[] {
  const bins = new Map<number, Bin>();
  for (let i = 0; i < lab.length / 3; i++) {
    if (!use(i)) {
      continue;
    }
    const L = lab[i * 3];
    const a = lab[i * 3 + 1];
    const b = lab[i * 3 + 2];
    const key = (((L / 7) | 0) << 16) | ((((a + 128) / 6) | 0) << 8) | (((b + 128) / 6) | 0);
    let bin = bins.get(key);
    if (!bin) {
      bin = { count: 0, L: 0, a: 0, b: 0 };
      bins.set(key, bin);
    }
    bin.count++;
    bin.L += L;
    bin.a += a;
    bin.b += b;
  }
  return [...bins.values()].sort((one, other) => other.count - one.count);
}

/** The few colours that make up a set of pixels, largest first. Folds and shadows of one cloth count as one colour. */
export function palette(
  lab: Float32Array,
  use: (pixel: number) => boolean,
  merge = 12,
  max = 6,
): Swatch[] {
  const bins = colourBins(lab, use);
  const colours: { lab: Lab; count: number }[] = [];
  for (const { count, L, a, b } of bins) {
    const mean: Lab = [L / count, a / count, b / count];
    let nearest: (typeof colours)[number] | undefined;
    let nearestDistance = merge;
    for (const colour of colours) {
      const distance = clothDist(colour.lab, mean);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = colour;
      }
    }
    if (!nearest) {
      colours.push({ lab: mean, count });
      continue;
    }
    const before = nearest.count;
    const together = before + count;
    nearest.lab = nearest.lab.map(
      (value, axis) => (value * before + mean[axis] * count) / together,
    ) as Lab;
    nearest.count = together;
  }
  const total = bins.reduce((sum, bin) => sum + bin.count, 0);
  return colours
    .sort((one, other) => other.count - one.count)
    .slice(0, max)
    .map(colour => ({ lab: colour.lab, share: colour.count / Math.max(1, total) }));
}
