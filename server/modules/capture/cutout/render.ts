// Makes the picture: real pixels of the garment on a transparent canvas, straightened, with its edges, its light and its colours put right.
import sharp, { type Create } from 'sharp';
import { palette, toLab } from '../colour.ts';
import { evenOut, findLight, type Light } from '../even-light.ts';
import { type Crop, GARMENT_HEIGHT, GARMENT_WIDTH, planCrop } from './crop.ts';
import { sharpenOutline } from './edges.ts';
import type { Finding, FoundGarment, Photo } from './find-garment.ts';
import { fillFaintPatches } from './garment-pieces.ts';
import { paint } from './paint.ts';
import { grow, resample, shrink, solid } from './shapes.ts';
import { tilt } from './tilt.ts';
import { balance, gainTable } from './white-balance.ts';

export interface Cutout extends Omit<Finding, 'paper'> {
  image: Buffer;
  /** degrees it was straightened by */
  turned?: number;
  /** white balance applied, red green blue */
  gain?: number[];
  /** uneven light was taken out */
  evened?: boolean;
}
type Picture = Pick<Cutout, 'image' | 'turned' | 'gain' | 'evened'>;

const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 1200;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

export async function render(photo: Photo, found: FoundGarment): Promise<Picture> {
  const on = solid(found.garment);
  const turned = tilt(on, found.width, found.height);
  const crop = planCrop(photo, found, on, turned);
  const { outWidth, outHeight, perMaskPixel } = crop;

  const rgb = await cropPhoto(photo, crop);
  const { light, gain } = await studyLight(photo, found, on);
  if (light) {
    evenOut(rgb, outWidth, outHeight, light, (x, y) => [
      (crop.left + (x / outWidth) * crop.width) / photo.width,
      (crop.top + (y / outHeight) * crop.height) / photo.height,
    ]);
  }
  const alpha = sharpenOutline(cropMask(found, crop), rgb, outWidth, outHeight, perMaskPixel);
  fillFaintPatches(alpha, outWidth, outHeight);
  const gains = (gain ?? [1, 1, 1]).map(gainTable);
  const pixels = paint(rgb, alpha, outWidth, outHeight, perMaskPixel, gains);
  return {
    image: await placeOnCanvas(pixels, outWidth, outHeight, turned),
    ...(turned && { turned }),
    ...(gain && { gain: gain.map(value => +value.toFixed(3)) }),
    ...(light && { evened: true }),
  };
}

const rawPhoto = ({ rgb, width, height }: Photo) =>
  sharp(rgb, { raw: { width, height, channels: 3 } });

const cropPhoto = (photo: Photo, { left, top, width, height, outWidth, outHeight }: Crop) =>
  rawPhoto(photo)
    .extract({ left, top, width, height })
    .resize(outWidth, outHeight, { fit: 'fill', kernel: 'lanczos3' })
    .raw()
    .toBuffer();

function cropMask({ garment, width }: FoundGarment, { mask, outWidth, outHeight }: Crop) {
  const partWidth = mask.x1 - mask.x0;
  const partHeight = mask.y1 - mask.y0;
  const part = new Float32Array(partWidth * partHeight);
  for (let y = 0; y < partHeight; y++) {
    const start = (mask.y0 + y) * width + mask.x0;
    part.set(garment.subarray(start, start + partWidth), y * partWidth);
  }
  return resample(part, partWidth, partHeight, outWidth, outHeight);
}

/** Uneven light and its tint, read from the photo around the garment. Nothing is guessed when it is not sure where the garment is, except from paper. */
async function studyLight(
  photo: Photo,
  found: FoundGarment,
  on: Uint8Array,
): Promise<{ light: Light | null; gain: number[] | null }> {
  const { width, height } = found;
  if (!found.confident) {
    return { light: null, gain: balance(found.paper, undefined) };
  }
  const small = await rawPhoto(photo).resize(width, height, { fit: 'fill' }).raw().toBuffer();
  const margin = Math.round(Math.min(width, height) * 0.02);
  const around = grow(on, width, height, margin).map(isNear => 1 - isNear);
  const light = findLight(small, width, height, shrink(on, width, height, margin), around);
  const ground = palette(toLab(small, width * height), i => !!around[i], 9, 3)[0];
  const isOneColour = ground?.share > 0.6;
  return { light, gain: balance(found.paper, isOneColour ? ground.lab : undefined) };
}

async function placeOnCanvas(pixels: Buffer, width: number, height: number, degrees: number) {
  const garment = sharp(pixels, { raw: { width, height, channels: 4 } });
  const straight = degrees
    ? sharp(
        await garment
          .rotate(degrees, { background: CLEAR })
          .png({ compressionLevel: 1 })
          .toBuffer(),
      )
    : garment;
  const { data, info } = await straight
    .trim({ background: CLEAR, threshold: 1 })
    .resize({
      width: GARMENT_WIDTH,
      height: GARMENT_HEIGHT,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .png({ compressionLevel: 2 })
    .toBuffer({ resolveWithObject: true });
  const canvas = { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, channels: 4, background: CLEAR };
  return sharp({ create: canvas as Create })
    .composite([
      {
        input: data,
        left: Math.round((CANVAS_WIDTH - info.width) / 2),
        top: Math.round((CANVAS_HEIGHT - info.height) / 2),
      },
    ])
    .png({ compressionLevel: 6 })
    .toBuffer();
}
