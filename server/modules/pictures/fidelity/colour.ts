// Colours as the eye sees them: Lab values, and how far apart two of them look.
export type Lab = [L: number, a: number, b: number];

const LINEAR = Float32Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});
const cubeRoot = (value: number) =>
  value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
const cubed = (value: number) => (value > 0.206893 ? value ** 3 : (value - 16 / 116) / 7.787);

/** From bytes. */
export function lab(red: number, green: number, blue: number): Lab {
  const R = LINEAR[red];
  const G = LINEAR[green];
  const B = LINEAR[blue];
  const x = cubeRoot((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = cubeRoot(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = cubeRoot((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function toByte(light: number) {
  const value = light <= 0.0031308 ? 12.92 * light : 1.055 * light ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(255 * value)));
}
export function rgb([L, a, b]: Lab): [number, number, number] {
  const lightness = (L + 16) / 116;
  const X = 0.95047 * cubed(lightness + a / 500);
  const Y = cubed(lightness);
  const Z = 1.08883 * cubed(lightness - b / 200);
  return [
    toByte(3.2406 * X - 1.5372 * Y - 0.4986 * Z),
    toByte(-0.9689 * X + 1.8758 * Y + 0.0415 * Z),
    toByte(0.0557 * X - 0.204 * Y + 1.057 * Z),
  ];
}

export const RADIANS = Math.PI / 180;
const cosine = (degrees: number) => Math.cos(degrees * RADIANS);
/** Part of the formula: how strongly a colour of this chroma is affected, 0 to 1. */
const chromaEffect = (chroma: number) => Math.sqrt(chroma ** 7 / (chroma ** 7 + 25 ** 7));

/** CIEDE2000. The textile trade halves the weight of lightness (2 instead of 1), which also forgives the shadows of a home photo. */
export function de2000(one: Lab, other: Lab, lightnessWeight = 2): number {
  const [L1, a1, b1] = one;
  const [L2, a2, b2] = other;
  const stretch = 0.5 * (1 - chromaEffect((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2));
  const chroma1 = Math.hypot(a1 * (1 + stretch), b1);
  const chroma2 = Math.hypot(a2 * (1 + stretch), b2);
  const hue1 = hueOf(a1 * (1 + stretch), b1);
  const hue2 = hueOf(a2 * (1 + stretch), b2);
  const isGrey = chroma1 * chroma2 === 0;
  const hueStep = isGrey ? 0 : hueDifference(hue1, hue2);

  const L = (L1 + L2) / 2;
  const chroma = (chroma1 + chroma2) / 2;
  const hue = isGrey ? hue1 + hue2 : meanHue(hue1, hue2);
  const hueEffect =
    1 -
    0.17 * cosine(hue - 30) +
    0.24 * cosine(2 * hue) +
    0.32 * cosine(3 * hue + 6) -
    0.2 * cosine(4 * hue - 63);
  const lightnessScale = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
  const chromaScale = 1 + 0.045 * chroma;
  const hueScale = 1 + 0.015 * chroma * hueEffect;
  // blue is the one region where chroma and hue are not independent
  const blueRotation =
    -2 * chromaEffect(chroma) * Math.sin(60 * Math.exp(-(((hue - 275) / 25) ** 2)) * RADIANS);

  const byLightness = (L2 - L1) / (lightnessWeight * lightnessScale);
  const byChroma = (chroma2 - chroma1) / chromaScale;
  const byHue = (2 * Math.sqrt(chroma1 * chroma2) * Math.sin((hueStep / 2) * RADIANS)) / hueScale;
  return Math.sqrt(byLightness ** 2 + byChroma ** 2 + byHue ** 2 + blueRotation * byChroma * byHue);
}

const hueOf = (a: number, b: number) => (a || b ? (Math.atan2(b, a) / RADIANS + 360) % 360 : 0);

/** From one hue to the other the short way round, in degrees. */
function hueDifference(hue1: number, hue2: number) {
  const step = hue2 - hue1;
  if (step > 180) {
    return step - 360;
  }
  return step < -180 ? step + 360 : step;
}
function meanHue(hue1: number, hue2: number) {
  const sum = hue1 + hue2;
  if (Math.abs(hue1 - hue2) <= 180) {
    return sum / 2;
  }
  return (sum + (sum < 360 ? 360 : -360)) / 2;
}
