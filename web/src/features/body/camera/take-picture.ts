// Pictures out of the live video.
import type { Px } from '../../../lib/photo/index.ts';
import { cropToFrame, measureDetail } from '../../../lib/pose/index.ts';
import { pause } from './pause.ts';

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** iOS keeps the memory of a canvas until told otherwise. */
export function freeCanvas(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

const getReadableContext = (canvas: HTMLCanvasElement) =>
  canvas.getContext('2d', { willReadFrequently: true })!;

/** A small copy of what the frame shows. */
export function readFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement): Px | null {
  if (!video.videoWidth) {
    return null;
  }
  const { x, y, w, h } = cropToFrame(video.videoWidth, video.videoHeight);
  const context = getReadableContext(canvas);
  context.drawImage(video, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

const LEAST_PICTURES = 4;
const BURST_TIME = 900;
const PICTURE_GAP = 110;
const JPEG_QUALITY = 0.94;
/** The size at which sharpness is measured. */
const SAMPLE = { width: 320, height: 400 };

/** How much detail there is where the person stands, head to hips. */
function measurePerson(picture: HTMLCanvasElement, sample: HTMLCanvasElement) {
  const { width, height } = picture;
  const context = getReadableContext(sample);
  context.drawImage(
    picture,
    width * 0.2,
    height * 0.06,
    width * 0.6,
    height * 0.5,
    0,
    0,
    sample.width,
    sample.height,
  );
  return measureDetail(context.getImageData(0, 0, sample.width, sample.height));
}

const saveAsJpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('This picture could not be saved. Try again.'));
        }
      },
      'image/jpeg',
      JPEG_QUALITY,
    );
  });

/** Several pictures in about a second at the full size of the camera, of which the sharpest is kept. Two canvases, however many pictures: one is the best so far. */
export async function takeSharpest(video: HTMLVideoElement, signal: AbortSignal): Promise<Blob> {
  const { x, y, w, h } = cropToFrame(video.videoWidth, video.videoHeight);
  const sample = makeCanvas(SAMPLE.width, SAMPLE.height);
  let best = makeCanvas(w, h);
  let next = makeCanvas(w, h);
  let mostDetail = -1;
  const startedAt = performance.now();
  try {
    for (
      let count = 0;
      count < LEAST_PICTURES || performance.now() - startedAt < BURST_TIME;
      count++
    ) {
      if (count) {
        await pause(PICTURE_GAP, signal);
      }
      next.getContext('2d')!.drawImage(video, x, y, w, h, 0, 0, w, h);
      const detail = measurePerson(next, sample);
      if (detail > mostDetail) {
        mostDetail = detail;
        [best, next] = [next, best];
      }
    }
    return await saveAsJpeg(best);
  } finally {
    [best, next, sample].forEach(freeCanvas);
  }
}
