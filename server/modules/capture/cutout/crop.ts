// Which part of the photo becomes the picture, and at what size.
import { EMPTY, type FoundGarment, type Photo } from './find-garment.ts';

/** The largest the garment may be on the canvas, so every item has the same margins. */
export const GARMENT_WIDTH = 860;
export const GARMENT_HEIGHT = 1040;

export interface Crop {
  /** in pixels of the photo */
  left: number;
  top: number;
  width: number;
  height: number;
  /** the same part of the mask; x1 and y1 are the first pixels outside */
  mask: { x0: number; y0: number; x1: number; y1: number };
  /** size of the crop in the picture */
  outWidth: number;
  outHeight: number;
  /** pixels of the picture for one of the mask */
  perMaskPixel: number;
}

/** The original is cropped around the garment and brought to its final size in one step, so detail is only resampled once. */
export function planCrop(photo: Photo, found: FoundGarment, on: Uint8Array, degrees: number): Crop {
  const box = garmentBox(on, found.width, found.height, degrees);
  if (box.x1 <= box.x0) {
    throw new Error(EMPTY);
  }
  const length = Math.max(box.x1 - box.x0, box.y1 - box.y0);
  const margin = Math.max(4, Math.round(length * 0.03));
  const x0 = Math.max(0, box.x0 - margin);
  const y0 = Math.max(0, box.y0 - margin);
  const x1 = Math.min(found.width, box.x1 + margin + 1);
  const y1 = Math.min(found.height, box.y1 + margin + 1);

  const perMask = photo.width / found.width;
  const left = Math.round(x0 * perMask);
  const top = Math.round(y0 * perMask);
  const width = Math.min(photo.width - left, Math.round((x1 - x0) * perMask));
  const height = Math.min(photo.height - top, Math.round((y1 - y0) * perMask));
  const scale = Math.min(
    GARMENT_WIDTH / (box.turnedWidth * perMask),
    GARMENT_HEIGHT / (box.turnedHeight * perMask),
  );
  return {
    left,
    top,
    width,
    height,
    mask: { x0, y0, x1, y1 },
    outWidth: Math.max(8, Math.round(width * scale)),
    outHeight: Math.max(8, Math.round(height * scale)),
    perMaskPixel: scale * perMask,
  };
}

/** The box around the garment as it lies, and its size once it is turned straight. */
function garmentBox(on: Uint8Array, width: number, height: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let x0 = width;
  let y0 = height;
  let x1 = 0;
  let y1 = 0;
  let turnedLeft = 1e9;
  let turnedRight = -1e9;
  let turnedTop = 1e9;
  let turnedBottom = -1e9;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!on[y * width + x]) {
        continue;
      }
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      const turnedX = x * cos - y * sin;
      const turnedY = x * sin + y * cos;
      turnedLeft = Math.min(turnedLeft, turnedX);
      turnedRight = Math.max(turnedRight, turnedX);
      turnedTop = Math.min(turnedTop, turnedY);
      turnedBottom = Math.max(turnedBottom, turnedY);
    }
  }
  return {
    x0,
    y0,
    x1,
    y1,
    turnedWidth: turnedRight - turnedLeft + 1,
    turnedHeight: turnedBottom - turnedTop + 1,
  };
}
