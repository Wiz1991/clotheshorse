// CIE Lab: distances between colours are close to what an eye sees. Counted for every pixel of a picture, on the server and in the browser, so this makes no objects on the way as colour libraries do.
import { channelsOf } from './colour.ts';

export type Lab = [lightness: number, greenToRed: number, blueToYellow: number];

/** The amount of light, 0 to 1, behind a stored byte. */
export const LIGHT = Float32Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255;
  return value > 0.04045 ? ((value + 0.055) / 1.055) ** 2.4 : value / 12.92;
});
const curve = (value: number) => (value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);

/** From bytes. */
export function lab(red: number, green: number, blue: number): Lab {
  const [r, g, b] = [LIGHT[red], LIGHT[green], LIGHT[blue]];
  const x = curve((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = curve(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = curve((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const hexLab = (hex: string) => lab(...channelsOf(hex));
