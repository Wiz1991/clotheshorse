// Taking the tint of the light out of a photo.
import { convertLab65ToRgb, convertRgbToLrgb } from 'culori/fn';
import { type Lab, LIGHT, named, toByte } from '../colour-space.ts';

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

function linearLight(colour: Lab) {
  const { r, g, b } = convertRgbToLrgb(convertLab65ToRgb(named(colour)));
  const rgb = [r, g, b].map(value => Math.max(0.02, value));
  return { rgb, Y: ((colour[0] + 16) / 116) ** 3 };
}

/** What each byte becomes when its light is multiplied by the gain. */
export const gainTable = (gain: number) =>
  Uint8Array.from({ length: 256 }, (_, byte) => toByte(LIGHT[byte] * gain));
