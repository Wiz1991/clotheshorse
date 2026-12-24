// The browser's side of a photo: opening, shrinking and saving picture files.
import { checkPhoto, type Look } from './check.ts';
import type { Px } from './pixels.ts';
import type { ShotKind } from './shot.ts';

export class BadPicture extends Error {}

const HEIC_ADVICE =
  'This browser cannot open HEIC pictures. Add it from the iPhone itself, or save it as JPEG first.';
const FORMAT_ADVICE = 'That file is not a picture this app can open. JPEG, PNG and WebP work.';

export async function openPicture(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    const isHeic = /hei[cf]/i.test(file.type + (file as File).name);
    throw new BadPicture(isHeic ? HEIC_ADVICE : FORMAT_ADVICE);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2e4);
  }
}

interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The picture, or a piece of it, on a canvas of at most `longSide`. */
export function drawPicture(image: HTMLImageElement, longSide: number, crop?: Crop) {
  const source = crop ?? { x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight };
  const scale = Math.min(1, longSide / Math.max(source.w, source.h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.w * scale));
  canvas.height = Math.max(1, Math.round(source.h * scale));
  const { width, height } = canvas;
  const context = getContext(canvas);
  context.imageSmoothingQuality = 'high';
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, source.x, source.y, source.w, source.h, 0, 0, width, height);
  return canvas;
}

const getContext = (canvas: HTMLCanvasElement) =>
  canvas.getContext('2d', { willReadFrequently: true })!;

export const readPixels = (canvas: HTMLCanvasElement): ImageData =>
  getContext(canvas).getImageData(0, 0, canvas.width, canvas.height);

/** iOS keeps canvas memory until told otherwise, which matters with forty photos. */
export function freeCanvas(canvas: HTMLCanvasElement) {
  canvas.height = 0;
  canvas.width = 0;
}

const saveAsJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      blob => {
        freeCanvas(canvas);
        if (blob) {
          resolve(blob);
        } else {
          reject(new BadPicture('This picture could not be saved. Try another one.'));
        }
      },
      'image/jpeg',
      quality,
    );
  });

/** Check a picture and make the small copy that is shown while it uploads. */
export async function checkFile(file: Blob, kind: ShotKind): Promise<{ check: Look; thumb: Blob }> {
  const image = await openPicture(file);
  const canvas = drawPicture(image, 2000);
  // read before the middle is drawn: Chromium scales the small copy below differently otherwise
  const pixels = readPixels(canvas);
  const close = kind === 'texture' ? readMiddle(image) : undefined;
  const full = { w: image.naturalWidth, h: image.naturalHeight };
  const check = checkPhoto(pixels, kind, full, close);
  freeCanvas(canvas);
  return { check, thumb: await saveAsJpeg(drawPicture(image, 720), 0.82) };
}

/** A square from the middle at full size, to see the threads. */
function readMiddle(image: HTMLImageElement): Px {
  const { naturalWidth, naturalHeight } = image;
  const side = Math.min(1200, naturalWidth, naturalHeight);
  const canvas = drawPicture(image, side, {
    x: (naturalWidth - side) / 2,
    y: (naturalHeight - side) / 2,
    w: side,
    h: side,
  });
  const pixels = readPixels(canvas);
  freeCanvas(canvas);
  return pixels;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 24e6;

/** A copy that is quick to send, for a look at it only. */
export const makeSmallCopy = async (file: Blob, longSide = 1400) =>
  saveAsJpeg(drawPicture(await openPicture(file), longSide), 0.88);

/** The original as it is when the server can take it, otherwise a JPEG of it. */
export async function prepareUpload(file: Blob): Promise<Blob> {
  if (ACCEPTED_TYPES.includes(file.type) && file.size < MAX_UPLOAD_BYTES) {
    return file;
  }
  return saveAsJpeg(drawPicture(await openPicture(file), 4000), 0.93);
}
