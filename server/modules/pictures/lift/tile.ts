// A garment without its background, on the same canvas as every other tile.
import sharp from 'sharp';
import { plainCut } from '../fidelity/plain-ground.ts';

/** The proper cut-out first, the simple one when that is not sure. */
export async function tile(picture: Buffer): Promise<Buffer> {
  try {
    const { cutout } = await import('../../capture/cutout.ts');
    const { image, confident } = await cutout(picture);
    if (confident) {
      return await sharp(image)
        .resize(1000, 1200, { fit: 'contain', background: '#0000' })
        .png()
        .toBuffer();
    }
  } catch {
    /* not available: the ground is plain, so the simple way works */
  }
  return plainCut(picture);
}
