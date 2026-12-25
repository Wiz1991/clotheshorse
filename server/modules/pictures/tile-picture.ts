// A picture as a product box shows it: the garment is as large, and as far from the edges, as in every other box, however the shop or the camera framed it.
import sharp from 'sharp';
import { boundsOf } from '../../../shared/pose.ts';
import { maskOf } from './fidelity/plain-ground.ts';

/** The shape of the cut-outs and the drawings. */
const SHAPE = 5 / 6;
/** How much of the width and of the height the garment may take. The same as a cut-out has inside the margin of its box. */
const GARMENT_SHARE = 0.74;
/** Large enough to find the garment, small enough to be quick. */
const LOOK_AT = 400;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** `width` wide. A picture without an even ground around the garment, or with one that runs out of the picture, keeps its own frame. */
export async function makeTile(picture: Buffer, width: number): Promise<Buffer> {
  const frame = await findFrame(picture);
  const framed = frame ? await cutOut(picture, frame) : sharp(picture);
  return framed.resize({ width }).webp({ quality: 84 }).toBuffer();
}

/** The part of the picture to show, which can reach beyond its edges. */
async function findFrame(picture: Buffer): Promise<Box | null> {
  const { width, hasAlpha } = await sharp(picture).metadata();
  if (hasAlpha) {
    return null;
  }
  const { data, info } = await sharp(picture)
    .resize({ width: LOOK_AT, height: LOOK_AT, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const garment = boundsOf(maskOf(data, info.width, info.height), info.width, info.height);
  if (!garment) {
    return null;
  }
  const { x, y, w, h } = garment;
  const isCutOff = x <= 1 || y <= 1 || x + w >= info.width - 1 || y + h >= info.height - 1;
  if (isCutOff) {
    return null;
  }
  const scale = width / info.width;
  const frameWidth = Math.max(w, h * SHAPE) / GARMENT_SHARE;
  const frameHeight = frameWidth / SHAPE;
  const left = Math.round((x + w / 2 - frameWidth / 2) * scale);
  const top = Math.round((y + h / 2 - frameHeight / 2) * scale);
  return {
    left,
    top,
    width: Math.round(frameWidth * scale),
    height: Math.round(frameHeight * scale),
  };
}

/** What lies beyond the edges is filled with the ground, continued from there. */
async function cutOut(picture: Buffer, frame: Box) {
  const { width, height } = await sharp(picture).metadata();
  const left = Math.max(0, frame.left);
  const top = Math.max(0, frame.top);
  const right = Math.min(width, frame.left + frame.width);
  const bottom = Math.min(height, frame.top + frame.height);
  const part = await sharp(picture)
    .extract({ left, top, width: right - left, height: bottom - top })
    .extend({
      left: left - frame.left,
      top: top - frame.top,
      right: frame.left + frame.width - right,
      bottom: frame.top + frame.height - bottom,
      extendWith: 'copy',
    })
    .png({ compressionLevel: 1 })
    .toBuffer();
  return sharp(part);
}
