// Brings a colour that was measured on a picture and the name it has on a label or in a shop together.
import { hexOf } from '../wardrobe/garment-words.ts';
import { deltaE, hexLab } from './colour.ts';

/** Shop pictures often show a whole outfit, so the measured colour counts only when it fits the colour the shop or the person names. */
export function shade(
  named: string | undefined,
  seen: { hex: string; name: string },
): { hex: string; fits: boolean } {
  const h = named ? hexOf(named) : null;
  if (!h) {
    return { hex: seen.hex, fits: true };
  }
  const d = deltaE(hexLab(h), hexLab(seen.hex));
  const word = named!
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .some(w => w.length > 2 && !/^(?:dark|light|pale|deep|and)$/.test(w) && seen.name.includes(w));
  return d < (word ? 26 : 14) ? { hex: seen.hex, fits: true } : { hex: h, fits: false };
}
