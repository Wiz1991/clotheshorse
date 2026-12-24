// Does the surface look like the same cloth? Picture models like to iron the weave away.
import { blur } from './blur.ts';
import type { Finding } from './finding.ts';
import type { GarmentPixels } from './garment-pixels.ts';
import { howFarPast, median } from './statistics.ts';

const PATCH = 24;
const FEWEST_PATCHES = 6;

/** Null when too little plain cloth is seen. */
export function compareCloth(
  real: GarmentPixels | null,
  made: GarmentPixels | null,
): Finding | null {
  const realCloth = real && surfaceDetail(real);
  const madeCloth = made && surfaceDetail(made);
  if (!realCloth || !madeCloth) {
    return null;
  }
  const fine = Math.log((madeCloth.fine + 1.2) / (realCloth.fine + 1.2));
  const coarse = Math.log((madeCloth.coarse + 1.2) / (realCloth.coarse + 1.2));
  const change = Math.abs(fine) > Math.abs(coarse) ? fine : coarse;
  return {
    name: 'Cloth',
    fault: howFarPast(Math.abs(change), 0.75, 1.7),
    weight: 0.5,
    note: `The cloth looks ${change < 0 ? 'smoother' : 'rougher'} than the real one.`,
  };
}

/** Strength of the finest and the coarser surface detail, in lightness units: the median over many small patches, so seams and prints do not count. */
function surfaceDetail({ L, mask, width, height }: GarmentPixels) {
  const smooth = blur(L, width, height, 1);
  const smoother = blur(L, width, height, 5);
  const fine: number[] = [];
  const coarse: number[] = [];
  for (let top = 0; top + PATCH <= height; top += PATCH) {
    for (let left = 0; left + PATCH <= width; left += PATCH) {
      if (!isAllCloth(mask, width, left, top)) {
        continue;
      }
      let fineSquares = 0;
      let coarseSquares = 0;
      for (let y = top; y < top + PATCH; y++) {
        for (let i = y * width + left; i < y * width + left + PATCH; i++) {
          fineSquares += (L[i] - smooth[i]) ** 2;
          coarseSquares += (smooth[i] - smoother[i]) ** 2;
        }
      }
      fine.push(Math.sqrt(fineSquares / PATCH / PATCH));
      coarse.push(Math.sqrt(coarseSquares / PATCH / PATCH));
    }
  }
  return fine.length > FEWEST_PATCHES ? { fine: median(fine), coarse: median(coarse) } : null;
}

function isAllCloth(mask: Uint8Array, width: number, left: number, top: number) {
  for (let y = top; y < top + PATCH; y++) {
    for (let i = y * width + left; i < y * width + left + PATCH; i++) {
      if (!mask[i]) {
        return false;
      }
    }
  }
  return true;
}
