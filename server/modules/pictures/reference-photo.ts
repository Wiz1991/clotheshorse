// A photo that goes along with an order, for one thing only: a close-up of cloth, the back of a garment, a face.
import sharp from 'sharp';

const LONGEST = 1024;

export const referencePhoto = (photo: Buffer): Promise<Buffer> =>
  sharp(photo)
    .resize({ width: LONGEST, height: LONGEST, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#fff' })
    .jpeg({ quality: 92 })
    .toBuffer();
