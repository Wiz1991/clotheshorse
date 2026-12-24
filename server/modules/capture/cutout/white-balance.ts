// Taking the tint of the light out of a photo.
import type { Lab } from '../colour.ts';

/** Paper is known to be neutral, so a strong tint on it is the light. A sheet or floor with a strong tint has a colour of its own. */
const MOST_TINT = { paper: 34, ground: 11 };
const LEAST_TINT = 2;
/** Only a pale ground says anything about the light. */
const PALE = 78;

/** Red, green and blue gains that make the reference neutral. Paper is trusted; a pale background only when its tint is slight, because sheets and floors have colours of their own. */
export function balance(paper: Lab | undefined, ground: Lab | undefined): number[] | null {
  const reference = paper ?? ground;
  if (!reference) {
    return null;
  }
  const [lightness, a, b] = reference;
  const tint = Math.hypot(a, b);
  if (tint < LEAST_TINT || tint > (paper ? MOST_TINT.paper : MOST_TINT.ground)) {
    return null;
  }
  if (!paper && lightness < PALE) {
    return null;
  }
  const { rgb, Y } = linearLight(reference);
  const strength = paper ? 1 : 0.7;
  const gains = rgb
    .map(value => (Y / value) ** strength)
    .map(gain => Math.max(0.62, Math.min(1.7, gain)));
  const brightness =
    gains[0] * 0.2126 * rgb[0] + gains[1] * 0.7152 * rgb[1] + gains[2] * 0.0722 * rgb[2];
  return gains.map(gain => (gain * Y) / brightness);
}

function linearLight([L, a, b]: Lab) {
  const lightness = (L + 16) / 116;
  const cubed = (value: number) => (value > 0.206893 ? value ** 3 : (value - 16 / 116) / 7.787);
  const X = cubed(lightness + a / 500) * 0.95047;
  const Y = cubed(lightness);
  const Z = cubed(lightness - b / 200) * 1.08883;
  const rgb = [
    3.2406 * X - 1.5372 * Y - 0.4986 * Z,
    -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
    0.0557 * X - 0.204 * Y + 1.057 * Z,
  ].map(value => Math.max(0.02, value));
  return { rgb, Y };
}

const LINEAR = Float32Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255;
  return value > 0.04045 ? ((value + 0.055) / 1.055) ** 2.4 : value / 12.92;
});
/** What each byte becomes when its light is multiplied by the gain. */
export const gainTable = (gain: number) =>
  Uint8Array.from({ length: 256 }, (_, byte) => {
    const light = Math.min(1, LINEAR[byte] * gain);
    return Math.round(
      255 * (light <= 0.0031308 ? 12.92 * light : 1.055 * light ** (1 / 2.4) - 0.055),
    );
  });
