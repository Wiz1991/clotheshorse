// Is the whole garment in the picture, and large enough?
import type { CheckResult } from '../../../../shared/types.ts';
import type { Found } from '../cutout/work.ts';
import { say } from './check.ts';

export function checkFrame(found: Found): { cut: number; result: CheckResult } {
  const cut = cutShare(found);
  return { cut, result: sayFrame(found, cut) };
}

function sayFrame({ share, confident, method }: Found, cut: number) {
  if (share < 0.02 || (!confident && method === 'plain')) {
    return say('frame', 'warn', 'Outline unclear', 'Use a plain background');
  }
  if (cut > 0.035) {
    return say('frame', 'bad', 'Cut off', 'Step back');
  }
  if (share < 0.1) {
    return say('frame', 'warn', 'Too far away', 'Move closer');
  }
  return say('frame', 'ok', 'Fully in the picture');
}

/** How much of the garment's outline is the edge of the picture. */
function cutShare({ mask, width, height }: Found) {
  let atEdge = 0;
  for (let x = 0; x < width; x++) {
    atEdge += mask[x] + mask[(height - 1) * width + x];
  }
  for (let y = 0; y < height; y++) {
    atEdge += mask[y * width] + mask[y * width + width - 1];
  }
  let outline = 0;
  for (let y = 1; y < height; y++) {
    for (let x = 1; x < width; x++) {
      const i = y * width + x;
      if (mask[i] !== mask[i - 1] || mask[i] !== mask[i - width]) {
        outline++;
      }
    }
  }
  return atEdge / Math.max(1, outline + atEdge);
}
