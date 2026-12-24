// A plain ground to show a garment on, chosen so that the garment stands out.
import sharp from 'sharp';
import { lab } from './fidelity/colour.ts';

const PALE_GROUND = '#f3f3f1';
const DARKER_GROUND = '#d4d4d1';

export const ground = (hex: string) => {
  const known = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#888888';
  const value = parseInt(known.slice(1), 16);
  const [lightness] = lab(value >> 16, (value >> 8) & 255, value & 255);
  return lightness > 84 ? DARKER_GROUND : PALE_GROUND;
};
/** One ground for several garments: the darker one as soon as one of them is pale. */
export const groundForAll = (colours: string[]) =>
  colours.some(hex => ground(hex) === DARKER_GROUND) ? DARKER_GROUND : PALE_GROUND;

/** A garment on plain ground that differs from it, as JPEG. */
export async function onGround(picture: Buffer, hex = '#808080', longest = 1400): Promise<Buffer> {
  return sharp(picture)
    .resize({ width: longest, height: longest, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: ground(hex) })
    .jpeg({ quality: 93 })
    .toBuffer();
}
