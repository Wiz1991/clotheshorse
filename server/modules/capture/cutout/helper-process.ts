// The helper process itself: takes one photo after the other and sends the answers back. Started by ../cutout.ts.
import sharp from 'sharp';
import { EMPTY, type FoundGarment, findGarment, type Photo } from './find-garment.ts';
import { loadModel } from './model.ts';
import type { Cutout } from './render.ts';
import { render } from './render.ts';

// From the bytes of a photo to an answer. This runs in the helper process.

/** The last few answers, found again by comparing tiny copies: the same photo can come twice, saved anew. */
interface Remembered {
  key: Uint8Array;
  found: FoundGarment;
}
const recent: Remembered[] = [];
const MOST_REMEMBERED = 3;

async function work(file: Uint8Array): Promise<Cutout> {
  const photo = await readPhoto(file);
  const found = await findOrRecall(photo);
  const { share, confident, method, why } = found;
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

async function findOrRecall(photo: Photo): Promise<FoundGarment> {
  const key = await tinyCopy(photo);
  const old = recent.find(({ key: other }) =>
    other.every((value, i) => Math.abs(value - key[i]) < 4),
  );
  if (old && hasSameShape(old.found, photo)) {
    return old.found;
  }
  const found = await findGarment(photo, await loadModel());
  recent.unshift({ key, found });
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

export interface Ask {
  id: number;
  photo: Uint8Array;
}
export interface Reply {
  id: number;
  ok?: Cutout;
  error?: string;
}

async function answer({ id, photo }: Ask): Promise<Reply> {
  try {
    return { id, ok: await work(photo) };
  } catch (e) {
    return { id, error: String((e as Error)?.message ?? e) };
  }
}

sharp.cache(false);
sharp.concurrency(2);
let queue = Promise.resolve();
process.on('disconnect', () => process.exit(0));
process.on('message', (ask: Ask) => {
  queue = queue.then(async () => {
    const reply = await answer(ask);
    process.send!(reply);
  });
});
