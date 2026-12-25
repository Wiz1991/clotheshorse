// A plain ground to show a garment on, chosen so that the garment stands out.
import sharp from 'sharp';
import { hexLab } from '../capture/colour-space.ts';

const PALE_GROUND = '#f3f3f1';
const DARKER_GROUND = '#d4d4d1';

export const ground = (hex: string) => {
  const [lightness] = hexLab(hex);
  return lightness > 84 ? DARKER_GROUND : PALE_GROUND;
};

/** A garment on plain ground that differs from it, as JPEG. */
export async function onGround(picture: Buffer, hex = '#808080', longest = 1400): Promise<Buffer> {
  return sharp(picture)
    .resize({ width: longest, height: longest, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: ground(hex) })
    .jpeg({ quality: 93 })
    .toBuffer();
}
