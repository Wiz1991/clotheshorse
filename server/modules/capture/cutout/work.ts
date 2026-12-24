// From the bytes of a photo to an answer. This runs in the helper process.
import sharp from 'sharp';
import {
  EMPTY,
  type Finding,
  type FirstLook,
  type FoundGarment,
  findGarment,
  type Photo,
} from './find-garment.ts';
import { loadModel } from './model.ts';
import { type Cutout, render } from './render.ts';
import { solid } from './shapes.ts';

/** Where the garment is, on a small copy of the photo. */
export interface Found extends Finding {
  mask: Uint8Array;
  width: number;
  height: number;
}
export type Want = 'cut' | 'find';

/** The last few answers, found again by comparing tiny copies: the same photo is usually checked first and cut out a moment later, after being saved anew. */
interface Remembered {
  key: Uint8Array;
  found: FoundGarment;
  first?: FirstLook;
  /** false when it had only one look */
  isThorough: boolean;
}
const recent: Remembered[] = [];
const MOST_REMEMBERED = 3;

export async function work(file: Uint8Array, want: Want): Promise<Cutout | Found> {
  const photo = await readPhoto(file);
  const found = await findOrRecall(photo, want === 'find');
  const { share, confident, method, why } = found;
  if (want === 'find') {
    const { width, height, paper } = found;
    return { mask: solid(found.garment), width, height, share, confident, method, why, paper };
  }
  if (share < 0.004) {
    throw new Error(EMPTY);
  }
  return { ...(await render(photo, found)), share, confident, method, ...(why && { why }) };
}

async function readPhoto(file: Uint8Array): Promise<Photo> {
  const { data, info } = await sharp(file, { limitInputPixels: 80e6 })
    .rotate()
    .toColourspace('srgb')
    .removeAlpha()
    .resize({ width: 3200, height: 3200, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { rgb: data, width: info.width, height: info.height };
}

async function findOrRecall(photo: Photo, quick: boolean): Promise<FoundGarment> {
  const key = await tinyCopy(photo);
  const old = recent.find(({ key: other }) =>
    other.every((value, i) => Math.abs(value - key[i]) < 4),
  );
  if (old && (old.isThorough || quick) && hasSameShape(old.found, photo)) {
    return old.found;
  }
  const { first, ...found } = await findGarment(photo, await loadModel(), quick, old?.first);
  if (old) {
    recent.splice(recent.indexOf(old), 1);
  }
  recent.unshift({ key, found, first, isThorough: !quick });
  recent.length = Math.min(recent.length, MOST_REMEMBERED);
  return found;
}

async function tinyCopy({ rgb, width, height }: Photo) {
  const pixels = await sharp(rgb, { raw: { width, height, channels: 3 } })
    .resize(16, 16, { fit: 'fill' })
    .raw()
    .toBuffer();
  return new Uint8Array([...pixels, Math.round((width / height) * 60)]);
}

const hasSameShape = (found: FoundGarment, { width, height }: Photo) =>
  (found.width * height) / width - found.height < 2;
