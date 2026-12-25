// The cloth from close up, so that ribs and weave are still there when the garment is small in the picture.
import sharp from 'sharp';
import type { Item } from '../../../../shared/types.ts';
import type { Media } from '../../../core/media.ts';
import { ground } from '../ground.ts';
import { referencePhoto } from '../reference-photo.ts';
import { hasRelief } from './cloth-words.ts';

/** Below this the piece cut out of the picture shows no more than the picture itself. */
const LEAST_WIDTH = 500;

/** The person's own close-up, else a piece of the garment's picture when its cloth has relief. `plain`: only the garment is in that picture. */
export async function clothCloseup(
  media: Media,
  item: Item,
  garment: { buf: Buffer; plain: boolean },
): Promise<Buffer | null> {
  const { texture } = item.photos;
  if (texture && (await media.exists(texture))) {
    return referencePhoto(await media.read(texture));
  }
  return garment.plain && hasRelief(item) ? pieceOf(garment.buf, item.hex) : null;
}

/** From the middle of the body, below the collar. */
async function pieceOf(picture: Buffer, hex: string): Promise<Buffer | null> {
  const { data, info } = await sharp(picture).trim().png().toBuffer({ resolveWithObject: true });
  if (info.width < LEAST_WIDTH) {
    return null;
  }
  const side = Math.round(Math.min(info.width, info.height) * 0.4);
  const top = Math.min(info.height - side, Math.round(info.height * 0.35));
  return sharp(data)
    .extract({ left: Math.round((info.width - side) / 2), top, width: side, height: side })
    .flatten({ background: ground(hex) })
    .jpeg({ quality: 93 })
    .toBuffer();
}
