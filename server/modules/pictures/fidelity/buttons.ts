// Small round parts in one straight column down the front: buttons.
import { blur } from './blur.ts';
import type { Finding } from './finding.ts';
import type { GarmentPixels } from './garment-pixels.ts';
import { median } from './statistics.ts';

/** Null when neither has a row of buttons. */
export function compareButtons(
  real: GarmentPixels | null,
  made: GarmentPixels | null,
): Finding | null {
  const before = real ? countButtons(real) : 0;
  const after = made ? countButtons(made) : 0;
  if (!before && !after) {
    return null;
  }
  return {
    name: 'Buttons',
    fault: before === after ? 0 : 1,
    weight: 0.45,
    note: buttonNote(before, after),
    fine: `${before} in both.`,
  };
}
function buttonNote(before: number, after: number) {
  if (before && after) {
    return `About ${before} buttons became ${after}. Count them.`;
  }
  return before
    ? 'The row of buttons is gone or no longer even.'
    : 'It has a row of buttons that cannot be seen on the real one.';
}

interface Spot {
  x: number;
  y: number;
}
/** The strip down the middle of the garment: 1 where it is clearly lighter, or clearly darker, than around it. */
interface Strip {
  marks: Uint8Array;
  width: number;
  height: number;
}
const FEWEST_BUTTONS = 4;

/** 0 when there is no such column. */
function countButtons(pixels: GarmentPixels): number {
  const { L, width, height } = pixels;
  const around = blur(L, width, height, Math.round(height * 0.022));
  return Math.max(
    countInColumn(findSpots(markStrip(pixels, around, 1)), height),
    countInColumn(findSpots(markStrip(pixels, around, -1)), height),
  );
}

/** `sign` 1 looks for light buttons, -1 for dark ones. */
function markStrip(
  { L, mask, width, height }: GarmentPixels,
  around: Float32Array,
  sign: 1 | -1,
): Strip {
  const left = Math.floor(width * 0.36);
  const stripWidth = Math.ceil(width * 0.64) - left;
  const marks = new Uint8Array(stripWidth * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < stripWidth; x++) {
      const i = y * width + left + x;
      marks[y * stripWidth + x] = mask[i] && sign * (L[i] - around[i]) > 7 ? 1 : 0;
    }
  }
  return { marks, width: stripWidth, height };
}

/** The middles of all marks that are round and of a button's size. Clears the marks. */
function findSpots(strip: Strip): Spot[] {
  const { marks, width, height } = strip;
  const spots: Spot[] = [];
  for (let i = 0; i < marks.length; i++) {
    if (!marks[i]) {
      continue;
    }
    const { left, right, top, bottom, area } = takeMark(strip, i);
    const markWidth = right - left + 1;
    const markHeight = bottom - top + 1;
    const proportion = markWidth / markHeight;
    const isButton =
      markHeight >= height * 0.007 &&
      markHeight <= height * 0.035 &&
      proportion > 0.55 &&
      proportion < 1.8 &&
      area > markWidth * markHeight * 0.4;
    if (isButton) {
      spots.push({ x: (left + right) / 2, y: (top + bottom) / 2 });
    }
  }
  return spots;
}

/** Clears the mark that `start` belongs to and measures it. */
function takeMark({ marks, width, height }: Strip, start: number) {
  const box = { left: width, right: 0, top: height, bottom: 0, area: 0 };
  const pixels = [start];
  marks[start] = 0;
  const take = (pixel: number) => {
    if (marks[pixel]) {
      marks[pixel] = 0;
      pixels.push(pixel);
    }
  };
  for (const pixel of pixels) {
    // the list grows while it is walked through
    const x = pixel % width;
    const y = (pixel - x) / width;
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
    if (x < width - 1) {
      take(pixel + 1);
    }
    if (x > 0) {
      take(pixel - 1);
    }
    if (y < height - 1) {
      take(pixel + width);
    }
    if (y > 0) {
      take(pixel - width);
    }
  }
  return { ...box, area: pixels.length };
}

/** The most spots that lie under each other, when they are spread over the front at even distances. */
function countInColumn(spots: Spot[], height: number): number {
  let column: Spot[] = [];
  for (const { x } of spots) {
    const below = spots.filter(spot => Math.abs(spot.x - x) <= height * 0.008);
    if (below.length > column.length) {
      column = below;
    }
  }
  if (column.length < FEWEST_BUTTONS) {
    return 0;
  }
  const heights = column.map(spot => spot.y).sort((a, b) => a - b);
  const gaps = heights.slice(1).map((y, i) => y - heights[i]);
  const usual = median(gaps);
  const even = gaps.filter(gap => Math.abs(gap - usual) < usual * 0.35);
  const isLong = heights.at(-1)! - heights[0] > height * 0.25;
  return isLong && even.length >= gaps.length * 0.6 ? column.length : 0;
}
