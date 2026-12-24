// Colour maths: between bytes, hex and Lab, how far apart two colours are, and the few colours a picture is made of.
export type Lab = [L: number, a: number, b: number];
export interface Swatch {
  lab: Lab;
  share: number;
}

const LINEAR_LIGHT = Float32Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255;
  return value > 0.04045 ? ((value + 0.055) / 1.055) ** 2.4 : value / 12.92;
});
const CUBE_ROOT_STEPS = 4096;
const CUBE_ROOT = Float32Array.from({ length: CUBE_ROOT_STEPS + 1 }, (_, step) => {
  const value = step / CUBE_ROOT_STEPS;
  return value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
});
const cubeRoot = (value: number) =>
  CUBE_ROOT[Math.min(CUBE_ROOT_STEPS, (value * CUBE_ROOT_STEPS + 0.5) | 0)];

export function lin(byte: number) {
  if (byte < 0) {
    return LINEAR_LIGHT[0];
  }
  return LINEAR_LIGHT[byte > 255 ? 255 : byte | 0];
}

/** RGB bytes to Lab, three floats per pixel. `step` is the number of bytes per pixel in the source. */
export function toLab(pixels: Uint8Array, count: number, step = 3): Float32Array {
  const lab = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const red = LINEAR_LIGHT[pixels[i * step]];
    const green = LINEAR_LIGHT[pixels[i * step + 1]];
    const blue = LINEAR_LIGHT[pixels[i * step + 2]];
    const x = cubeRoot(red * 0.4339 + green * 0.3762 + blue * 0.1899);
    const y = cubeRoot(red * 0.2126 + green * 0.7152 + blue * 0.0722);
    const z = cubeRoot(red * 0.0178 + green * 0.1095 + blue * 0.8727);
    lab[i * 3] = 116 * y - 16;
    lab[i * 3 + 1] = 500 * (x - y);
    lab[i * 3 + 2] = 200 * (y - z);
  }
  return lab;
}

export const hexLab = (hex: string): Lab => {
  const rgb = parseInt(hex.slice(1), 16);
  return [...toLab(Uint8Array.of(rgb >> 16, (rgb >> 8) & 255, rgb & 255), 1)] as Lab;
};

export function labHex([L, a, b]: Lab) {
  const lightness = (L + 16) / 116;
  const x = cubed(lightness + a / 500) * 0.95047;
  const y = cubed(lightness);
  const z = cubed(lightness - b / 200) * 1.08883;
  return (
    '#' +
    hexByte(3.2406 * x - 1.5372 * y - 0.4986 * z) +
    hexByte(-0.9689 * x + 1.8758 * y + 0.0415 * z) +
    hexByte(0.0557 * x - 0.204 * y + 1.057 * z)
  );
}
const cubed = (value: number) => (value > 0.206893 ? value ** 3 : (value - 16 / 116) / 7.787);
/** Linear light from 0 to 1 as two hex digits. */
function hexByte(light: number) {
  const value =
    light <= 0.0031308 ? 12.92 * light : 1.055 * Math.max(0, light) ** (1 / 2.4) - 0.055;
  return Math.round(255 * Math.max(0, Math.min(1, value)))
    .toString(16)
    .padStart(2, '0');
}

const RADIANS = Math.PI / 180;
/** Grows from 0 to 1 with the chroma. Both corrections of CIEDE2000 for blue and for near-greys use it. */
const chromaWeight = (chroma: number) => Math.sqrt(chroma ** 7 / (chroma ** 7 + 25 ** 7));
const hueOf = (a: number, b: number) => (a || b ? (Math.atan2(b, a) / RADIANS + 360) % 360 : 0);

/** CIEDE2000: how different two colours look. About 2 is just visible. */
export function deltaE([L1, a1, b1]: Lab, [L2, a2, b2]: Lab) {
  const greyShift = 0.5 * (1 - chromaWeight((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2));
  const shiftedA1 = a1 * (1 + greyShift);
  const shiftedA2 = a2 * (1 + greyShift);
  const chroma1 = Math.hypot(shiftedA1, b1);
  const chroma2 = Math.hypot(shiftedA2, b2);
  const hue1 = hueOf(shiftedA1, b1);
  const hue2 = hueOf(shiftedA2, b2);
  const hasHues = !!(chroma1 * chroma2);
  const hueStep = hasHues ? hueDifference(hue1, hue2) : 0;
  const hue = hasHues ? meanHue(hue1, hue2) : hue1 + hue2;
  const lightness = (L1 + L2) / 2;
  const chroma = (chroma1 + chroma2) / 2;

  const hueWeight =
    1 -
    0.17 * Math.cos((hue - 30) * RADIANS) +
    0.24 * Math.cos(2 * hue * RADIANS) +
    0.32 * Math.cos((3 * hue + 6) * RADIANS) -
    0.2 * Math.cos((4 * hue - 63) * RADIANS);
  const lightnessScale =
    1 + (0.015 * (lightness - 50) ** 2) / Math.sqrt(20 + (lightness - 50) ** 2);
  const chromaScale = 1 + 0.045 * chroma;
  const hueScale = 1 + 0.015 * chroma * hueWeight;
  const blueRotation =
    -2 * chromaWeight(chroma) * Math.sin(60 * Math.exp(-(((hue - 275) / 25) ** 2)) * RADIANS);

  const byLightness = (L2 - L1) / lightnessScale;
  const byChroma = (chroma2 - chroma1) / chromaScale;
  const byHue = (2 * Math.sqrt(chroma1 * chroma2) * Math.sin((hueStep / 2) * RADIANS)) / hueScale;
  return Math.sqrt(
    byLightness * byLightness +
      byChroma * byChroma +
      byHue * byHue +
      blueRotation * byChroma * byHue,
  );
}
/** From one hue to the other the short way round, in degrees. */
function hueDifference(hue1: number, hue2: number) {
  const step = hue2 - hue1;
  if (Math.abs(step) <= 180) {
    return step;
  }
  return step + (hue2 > hue1 ? -360 : 360);
}
function meanHue(hue1: number, hue2: number) {
  const sum = hue1 + hue2;
  if (Math.abs(hue1 - hue2) <= 180) {
    return sum / 2;
  }
  return (sum + (sum < 360 ? 360 : -360)) / 2;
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
