// A lamp or a window makes one side of a photo brighter. This takes that slope out and nothing else:
// only what the garment and the ground around it show alike is light, a colour that fades by design is not.
import { clothDist, lin, palette, toLab } from './colour.ts';

/** Brightness as a smooth surface over the photo: 1, x, y and the squares, with x and y from -1 to 1. */
type Surface = number[];
export interface Light {
  surface: Surface;
  strength: number;
  /** the mean over the garment, so that its overall brightness stays */
  mean: number;
}

const TERMS = 6;
const ROUNDS = 6;
const FEWEST_SAMPLES = 400;
const MOST_SAMPLES = 60_000;
/** Below this the two surfaces do not tell the same story. */
const AGREEMENT = 0.6;
/** At most this much of the log brightness is changed anywhere, about a factor of 1.6. */
const LIMIT = 0.5;
const SAME_CLOTH = 14;

const termsAt = (x: number, y: number) => [1, x, y, x * x - 1 / 3, x * y, y * y - 1 / 3];
const slopeAt = (surface: Surface, terms: number[]) =>
  terms.reduce((sum, term, k) => (k ? sum + term * surface[k] : sum), 0);

/** Gaussian elimination with pivoting. Null when the equations do not settle it. */
function solve(matrix: number[][], right: number[]): number[] | null {
  const n = right.length;
  const rows = matrix.map((row, i) => [...row, right[i]]);
  for (let column = 0; column < n; column++) {
    let pivot = column;
    for (let row = column + 1; row < n; row++) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) {
        pivot = row;
      }
    }
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    if (Math.abs(rows[column][column]) < 1e-9) {
      return null;
    }
    for (let row = 0; row < n; row++) {
      if (row !== column) {
        const factor = rows[row][column] / rows[column][column];
        rows[row] = rows[row].map((value, k) => value - factor * rows[column][k]);
      }
    }
  }
  return rows.map((row, i) => row[n] / row[i]);
}

function weightedFit(samples: number[][], values: number[], weights: number[]): Surface | null {
  const matrix = Array.from({ length: TERMS }, () => new Array<number>(TERMS).fill(0));
  const right = new Array<number>(TERMS).fill(0);
  samples.forEach((terms, i) => {
    for (let row = 0; row < TERMS; row++) {
      right[row] += weights[i] * terms[row] * values[i];
      for (let column = 0; column < TERMS; column++) {
        matrix[row][column] += weights[i] * terms[row] * terms[column];
      }
    }
  });
  for (let k = 1; k < TERMS; k++) {
    matrix[k][k] += samples.length * 0.004; // rather too flat than wild
  }
  return solve(matrix, right);
}

/** Folds, prints and seams are far from the surface and lose their weight round by round. */
function robustFit(samples: number[][], values: number[]): Surface | null {
  let weights = values.map(() => 1);
  let surface: Surface | null = null;
  for (let round = 0; round < ROUNDS; round++) {
    const fitted = weightedFit(samples, values, weights);
    if (!fitted) {
      return null;
    }
    surface = fitted;
    const errors = samples.map((terms, i) => values[i] - fitted[0] - slopeAt(fitted, terms));
    const sorted = errors.map(Math.abs).sort((a, b) => a - b);
    const spread = 3 * (sorted[sorted.length >> 1] * 1.48 + 0.01);
    weights = errors.map(error => Math.max(0, 1 - (error / spread) ** 2) ** 2);
  }
  return surface;
}

/** The surface through the most common cloth of an area, or null when no cloth covers enough of it. */
function surfaceOf(
  rgb: Uint8Array,
  lab: Float32Array,
  width: number,
  height: number,
  area: Uint8Array,
  leastShare: number,
): Surface | null {
  const main = palette(lab, i => !!area[i], 13, 5)[0];
  if (!main || main.share < leastShare) {
    return null;
  }
  const samples: number[][] = [];
  const values: number[] = [];
  const step = Math.max(1, Math.round(Math.sqrt((width * height) / MOST_SAMPLES)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = y * width + x;
      if (area[i] && clothDist(lab, main.lab, i * 3) < SAME_CLOTH) {
        const [red, green, blue] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]].map(lin);
        samples.push(termsAt((x / width) * 2 - 1, (y / height) * 2 - 1));
        values.push(Math.log(0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.004));
      }
    }
  }
  return samples.length < FEWEST_SAMPLES ? null : robustFit(samples, values);
}

/** How a surface runs across the garment, without its mean. */
function profile(surface: Surface, samples: number[][]) {
  const values = samples.map(terms => slopeAt(surface, terms));
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return { mean, values: values.map(value => value - mean) };
}
const dot = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + value * b[i], 0);

/** `inside` and `outside` keep clear of the outline, where the garment throws its own shadow. */
export function findLight(
  rgb: Uint8Array,
  width: number,
  height: number,
  inside: Uint8Array,
  outside: Uint8Array,
): Light | null {
  const lab = toLab(rgb, width * height);
  const garment = surfaceOf(rgb, lab, width, height, inside, 0.5);
  const ground = garment && surfaceOf(rgb, lab, width, height, outside, 0.55);
  if (!garment || !ground) {
    return null;
  }
  const samples: number[][] = [];
  const step = Math.max(1, Math.round(Math.sqrt((width * height) / 8000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (inside[y * width + x]) {
        samples.push(termsAt((x / width) * 2 - 1, (y / height) * 2 - 1));
      }
    }
  }
  const onGarment = profile(garment, samples).values;
  const { values: onGround, mean } = profile(ground, samples);
  const shared = dot(onGarment, onGround);
  const groundPower = dot(onGround, onGround);
  const agreement = shared / Math.sqrt(dot(onGarment, onGarment) * groundPower + 1e-12);
  if (!(agreement >= AGREEMENT)) {
    return null;
  }
  return { surface: ground, mean, strength: Math.min(1, shared / groundPower) };
}

/** What to multiply linear light by at a place in the photo, x and y from 0 to 1. */
export function gainAt({ surface, strength, mean }: Light, x: number, y: number): number {
  const slope = strength * (slopeAt(surface, termsAt(x * 2 - 1, y * 2 - 1)) - mean);
  return Math.exp(-Math.max(-LIMIT, Math.min(LIMIT, slope)));
}

const TO_BYTE = Uint8Array.from({ length: 4097 }, (_, i) => {
  const value = i / 4096;
  return Math.round(
    255 * (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055),
  );
});
/** Evens out a crop of the photo in place. `at` turns a pixel of the crop into a place in the photo. */
export function evenOut(
  rgb: Uint8Array,
  width: number,
  height: number,
  light: Light,
  at: (x: number, y: number) => [number, number],
) {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const gain = gainAt(light, ...at(x, y));
      const pixel = (y * width + x) * 3;
      for (let channel = pixel; channel < pixel + 3; channel++) {
        rgb[channel] = TO_BYTE[Math.min(4096, (lin(rgb[channel]) * gain * 4096 + 0.5) | 0)];
      }
    }
  }
}
