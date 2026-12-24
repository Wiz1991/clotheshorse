// Colours by name, and how far apart two of them look.
import { channelsOf, hsl } from '../clothes/colour.ts';
import type { Tone } from '../types.ts';

export const TONES: Record<Tone, { name: string; hex: string; warm: -1 | 0 | 1 }> = {
  white: { name: 'White', hex: '#f7f7f5', warm: 0 },
  cream: { name: 'Cream', hex: '#e9e2d0', warm: 1 },
  beige: { name: 'Beige', hex: '#bfa67f', warm: 1 },
  brown: { name: 'Brown', hex: '#54382a', warm: 1 },
  grey: { name: 'Grey', hex: '#8b8f96', warm: -1 },
  charcoal: { name: 'Charcoal', hex: '#3a3c42', warm: 0 },
  black: { name: 'Black', hex: '#1b1b1d', warm: 0 },
  navy: { name: 'Navy', hex: '#232d4b', warm: -1 },
  blue: { name: 'Blue', hex: '#2f5597', warm: -1 },
  sky: { name: 'Light blue', hex: '#a9c0dc', warm: -1 },
  teal: { name: 'Teal', hex: '#1f5a5c', warm: -1 },
  green: { name: 'Green', hex: '#2f4f3c', warm: 0 },
  olive: { name: 'Olive', hex: '#585b3b', warm: 1 },
  yellow: { name: 'Yellow', hex: '#d9b03a', warm: 1 },
  orange: { name: 'Rust', hex: '#a9502a', warm: 1 },
  red: { name: 'Red', hex: '#b3302b', warm: 1 },
  burgundy: { name: 'Burgundy', hex: '#642331', warm: 0 },
  pink: { name: 'Pink', hex: '#dba7ac', warm: 0 },
  purple: { name: 'Purple', hex: '#553a68', warm: -1 },
};

/** The family a colour belongs to, as people would call it. */
export function toneOf(hex: string): Tone {
  const { h, s, l } = hsl(hex);
  if (l < 0.15 || (l < 0.2 && s < 0.15)) {
    return 'black';
  }
  if (l > 0.93 || (l > 0.88 && s < 0.12)) {
    return 'white';
  }
  if (s < 0.1 || (h > 190 && h < 260 && s < 0.16)) {
    return greyTone(l);
  }
  if (h < 14) {
    return redTone(s, l);
  }
  if (h < 50) {
    return brownTone(h, s, l);
  }
  if (h < 95) {
    return yellowTone(s, l);
  }
  if (h < 150) {
    return 'green';
  }
  if (h < 200) {
    return tealTone(h, l);
  }
  if (h < 262) {
    return blueTone(l);
  }
  if (h < 318) {
    return l > 0.72 ? 'pink' : 'purple';
  }
  return pinkTone(h, l);
}
function greyTone(l: number): Tone {
  if (l < 0.33) {
    return 'charcoal';
  }
  return l > 0.9 ? 'white' : 'grey';
}
function redTone(s: number, l: number): Tone {
  if (l < 0.32) {
    return s < 0.35 ? 'brown' : 'burgundy';
  }
  return l > 0.7 ? 'pink' : 'red';
}
function brownTone(h: number, s: number, l: number): Tone {
  if (l > 0.76) {
    return 'cream';
  }
  if (l < 0.33) {
    return 'brown';
  }
  if (s > 0.52) {
    return h >= 38 ? 'yellow' : 'orange';
  }
  return l < 0.42 ? 'brown' : 'beige';
}
function yellowTone(s: number, l: number): Tone {
  if (l > 0.76) {
    return 'cream';
  }
  if (s > 0.5 && l > 0.45) {
    return 'yellow';
  }
  return l < 0.5 ? 'olive' : 'beige';
}
function tealTone(h: number, l: number): Tone {
  if (l > 0.7) {
    return 'sky';
  }
  return h < 165 ? 'green' : 'teal';
}
function blueTone(l: number): Tone {
  if (l < 0.32) {
    return 'navy';
  }
  return l > 0.66 ? 'sky' : 'blue';
}
function pinkTone(h: number, l: number): Tone {
  if (l < 0.34) {
    return 'burgundy';
  }
  return l > 0.62 || h < 345 ? 'pink' : 'red';
}

type Lab = [lightness: number, greenToRed: number, blueToYellow: number];
/** CIE L*a*b*, in which distances are close to what an eye sees. */
export function lab(hex: string): Lab {
  const [red, green, blue] = channelsOf(hex).map(linear);
  const x = labCurve((red * 0.4124 + green * 0.3576 + blue * 0.1805) / 0.95047);
  const y = labCurve(red * 0.2126 + green * 0.7152 + blue * 0.0722);
  const z = labCurve((red * 0.0193 + green * 0.1192 + blue * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function linear(channel: number) {
  const value = channel / 255;
  return value > 0.04045 ? ((value + 0.055) / 1.055) ** 2.4 : value / 12.92;
}
const labCurve = (value: number) =>
  value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;

export const colourDistance = (one: string, other: string) => {
  const [a, b] = [lab(one), lab(other)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};
/** The same colour to somebody looking into a wardrobe: navy is not burgundy, off-white is white. */
export const sameColour = (one: string, other: string) => colourDistance(one, other) < 10;
export const nearest = <T>(hex: string, all: T[], hexOf: (one: T) => string): T =>
  [...all].sort(
    (one, other) => colourDistance(hexOf(one), hex) - colourDistance(hexOf(other), hex),
  )[0];
