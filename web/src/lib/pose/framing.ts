import { FRAME } from './outlines.ts';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The largest upright piece from the middle of a camera picture, in whole pixels. The preview shows the same piece. */
export function cropToFrame(width: number, height: number, ratio = FRAME): Rect {
  const frameWidth = Math.min(width, Math.round(height * ratio));
  const frameHeight = Math.min(height, Math.round(frameWidth / ratio));
  return {
    x: (width - frameWidth) >> 1,
    y: (height - frameHeight) >> 1,
    w: frameWidth,
    h: frameHeight,
  };
}
