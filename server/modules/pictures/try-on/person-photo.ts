// The person's own photo, trimmed for the picture model.
import sharp from 'sharp';
import { nearest } from '../../../ai/picture-models.ts';

const RATIOS: [name: string, value: number][] = [
  ['9:16', 9 / 16],
  ['2:3', 2 / 3],
  ['3:4', 3 / 4],
  ['4:5', 4 / 5],
  ['1:1', 1],
];

/** Trimmed a little at the sides to a shape every model can return, so the answer lines up with it. Head and feet are never cut. */
export async function framePhoto(photo: Buffer): Promise<{ image: Buffer; ratio: number }> {
  const meta = await sharp(photo).metadata();
  const width = meta.width!;
  const height = meta.height!;
  const ratio = shapeFor(width / height);
  const trimmed = Math.min(width, Math.round(height * ratio));
  let framed = await sharp(photo)
    .extract({ left: Math.floor((width - trimmed) / 2), top: 0, width: trimmed, height })
    .toBuffer();
  const missing = Math.max(0, Math.round(height * ratio) - trimmed);
  if (missing > 2) {
    const left = missing >> 1;
    framed = await sharp(framed)
      .extend({ left, right: missing - left, extendWith: 'mirror' })
      .toBuffer();
  }
  const image = await sharp(framed)
    .resize({ height: 2048, withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();
  return { image, ratio };
}

/** The widest shape that only trims a little, else the closest one. */
function shapeFor(own: number): number {
  const trims = RATIOS.findLast(([, value]) => value <= own * 1.01 && value > own * 0.86);
  const closest = RATIOS.find(([name]) => name === nearest(own));
  return (trims ?? closest)?.[1] ?? 3 / 4;
}
