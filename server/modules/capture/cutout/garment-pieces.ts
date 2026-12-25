// Which of the shapes that were found belong to the garment: the largest piece, its twin when it is one of a pair, and small parts lying right next to it.
import { deltaE, type Lab, palette } from '../colour.ts';
import { isEven } from './paper.ts';
import { type Blob, blobs, countOn, fillOf, hollow, isEnclosed, solid } from './shapes.ts';

/** Below this much cloth in a pixel the background really shows. */
const CLEARLY_OPEN = 0.3;

export interface Pieces {
  /** the largest piece, when there is any */
  main?: Blob;
  paper?: Lab;
  /** something else of a similar size lies there too */
  hasOthers: boolean;
}

/** Clears everything in `garment` that is not part of it. */
export function keepOneGarment(
  garment: Float32Array,
  lab: Float32Array,
  width: number,
  height: number,
): Pieces {
  const on = solid(garment);
  const { id, list } = blobs(on, width, height);
  const largest = largestOf(list);
  const main = list[largest];
  const keep = new Set([largest]);
  const pieces: Pieces = { hasOthers: false, ...(largest && { main }) };
  const colourOf = (own: number) =>
    palette(lab, i => id[i] === own, 14, 1)[0]?.lab ?? ([0, 0, 0] as Lab);
  for (let k = 1; largest && k < list.length; k++) {
    const piece = list[k];
    const size = piece.n / main.n;
    if (k === largest || size < 0.004) {
      continue;
    }
    const colour = colourOf(k);
    if (size < 0.7 && couldBePaper(piece, colour) && isEven(lab, id, k, piece, width)) {
      pieces.paper = colour;
    } else if (size > 0.5 && deltaE(colour, colourOf(largest)) < 16) {
      keep.add(k);
    } else if (size < 0.2 && isNextTo(main, piece)) {
      keep.add(k);
    } else if (size > 0.3) {
      pieces.hasOthers = true;
    }
  }
  for (let i = 0; i < garment.length; i++) {
    if (on[i] && !keep.has(id[i])) {
      garment[i] = 0;
    }
  }
  return pieces;
}

function largestOf(list: Blob[]) {
  let largest = 0;
  for (let k = 1; k < list.length; k++) {
    if (!largest || list[k].n > list[largest].n) {
      largest = k;
    }
  }
  return largest;
}

const couldBePaper = (piece: Blob, [lightness, a, b]: Lab) =>
  lightness > 62 && Math.hypot(a, b) < 16 && fillOf(piece) > 0.6;

function isNextTo(main: Blob, piece: Blob) {
  const gapX = Math.max(piece.x0 - main.x1, main.x0 - piece.x1, 0);
  const gapY = Math.max(piece.y0 - main.y1, main.y0 - piece.y1, 0);
  const length = Math.max(main.x1 - main.x0, main.y1 - main.y0);
  return Math.hypot(gapX, gapY) < length * 0.035;
}

/** Pinholes are mistakes (a button, a bright thread); real gaps between sleeve and body are larger and stay open. Gives the garment's area before they were filled. */
export function fillPinholes(garment: Float32Array, width: number, height: number): number {
  const off = hollow(garment);
  const area = off.length - countOn(off);
  const { id, list } = blobs(off, width, height);
  const isPinhole = list.map(
    (hole, k) => k > 0 && hole.n < area * 0.0006 && isEnclosed(hole, width, height),
  );
  for (let i = 0; i < garment.length; i++) {
    if (isPinhole[id[i]]) {
      garment[i] = 1;
    }
  }
  return area;
}

/** A white print on dark cloth can look half like background to the model. Without a really clear spot in it, such a patch is cloth, not a gap. Changes `alpha`. */
export function fillFaintPatches(alpha: Float32Array, width: number, height: number) {
  const isFaint = Uint8Array.from(alpha, cover => (cover < 1 ? 1 : 0));
  const { id, list } = blobs(isFaint, width, height);
  const isGap = new Uint8Array(list.length);
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] < CLEARLY_OPEN) {
      isGap[id[i]] = 1;
    }
  }
  for (let i = 0; i < alpha.length; i++) {
    const patch = list[id[i]];
    if (isFaint[i] && patch && !isGap[id[i]] && isEnclosed(patch, width, height)) {
      alpha[i] = 1;
    }
  }
}
