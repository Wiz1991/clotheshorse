// Is the outline the same: proportions, sleeves, collar and hem?
import type { GarmentType } from '../../../../shared/types.ts';
import { RADIANS } from './colour.ts';
import type { Finding } from './finding.ts';
import type { GarmentPixels } from './garment-pixels.ts';
import { howFarPast, median } from './statistics.ts';

const SHOES: GarmentType[] = ['sneaker', 'boot', 'loafer', 'sandal', 'heel'];
const MOST_TURN = 18;

/** How many degrees the real garment has to be turned to lie like the made one. */
export function turnBetween(real: GarmentPixels, made: GarmentPixels): number {
  const one = centred(real);
  const other = centred(made);
  let best = overlap(one, other, 0);
  let turn = 0;
  for (let degrees = -MOST_TURN; degrees <= MOST_TURN; degrees += 3) {
    // a little is taken off for each degree, so that it is only turned for a reason
    const alike = overlap(one, other, degrees) - Math.abs(degrees) * 0.0006;
    if (alike > best + 0.004) {
      best = alike;
      turn = degrees;
    }
  }
  return turn;
}

export function compareShape(
  real: GarmentPixels,
  made: GarmentPixels,
  type: GarmentType | undefined,
): Finding {
  const whole = Math.log(made.width / made.height / (real.width / real.height));
  const realBody = type && SHOES.includes(type) ? 0 : bodyWidth(real);
  const madeBody = bodyWidth(made);
  const body = realBody && madeBody ? Math.log(madeBody / realBody) : whole;
  const proportion = Math.max(
    howFarPast(Math.abs(body), 0.075, 0.24),
    howFarPast(Math.abs(whole), 0.14, 0.4),
  );
  const outline = howFarPast(1 - stretchedOverlap(real, made), 0.14, 0.36);
  return {
    name: 'Shape',
    fault: Math.max(proportion, outline),
    weight: 0.75,
    note:
      proportion >= outline
        ? proportionNote(body, whole)
        : 'The outline is different: look at the sleeves, collar and hem.',
  };
}

function proportionNote(body: number, whole: number) {
  const howMuch = (change: number) =>
    `${Math.round(Math.abs(Math.exp(change) - 1) * 100)}% ${change < 0 ? 'narrower' : 'wider'} for its length.`;
  return Math.abs(body) > 0.075
    ? `The body came out ${howMuch(body)}`
    : `It came out ${howMuch(whole)}`;
}

/** The outline with its middle, and a length that makes two garments of equal area the same size. */
interface CentredShape {
  centreX: number;
  centreY: number;
  size: number;
  pixels: GarmentPixels;
}
function centred(pixels: GarmentPixels): CentredShape {
  const { mask, width, height } = pixels;
  let count = 0;
  let sumX = 0;
  let sumY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x]) {
        count++;
        sumX += x;
        sumY += y;
      }
    }
  }
  return { centreX: sumX / count, centreY: sumY / count, size: Math.sqrt(count), pixels };
}

/** x and y are from the centre, in sizes. */
function covers({ centreX, centreY, size, pixels }: CentredShape, fromX: number, fromY: number) {
  const x = Math.round(centreX + fromX * size);
  const y = Math.round(centreY + fromY * size);
  return (
    x >= 0 && y >= 0 && x < pixels.width && y < pixels.height && !!pixels.mask[y * pixels.width + x]
  );
}

/** What both cover, as a share of what either covers, with the first one turned. */
function overlap(one: CentredShape, other: CentredShape, degrees: number) {
  const GRID = 72;
  const cos = Math.cos(degrees * RADIANS);
  const sin = Math.sin(degrees * RADIANS);
  let both = 0;
  let either = 0;
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const x = (column / GRID - 0.5) * 2.2;
      const y = (row / GRID - 0.5) * 2.2;
      const isOne = covers(one, x * cos + y * sin, -x * sin + y * cos);
      const isOther = covers(other, x, y);
      if (isOne || isOther) {
        either++;
      }
      if (isOne && isOther) {
        both++;
      }
    }
  }
  return either ? both / either : 0;
}

/** Overlap once both are stretched to the same box: only a different outline is left, not a different proportion. */
function stretchedOverlap(real: GarmentPixels, made: GarmentPixels) {
  const GRID = 96;
  const covered = ({ mask, width, height }: GarmentPixels, column: number, row: number) =>
    mask[
      Math.floor(((row + 0.5) / GRID) * height) * width +
        Math.floor(((column + 0.5) / GRID) * width)
    ];
  let both = 0;
  let either = 0;
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const isReal = covered(real, column, row);
      const isMade = covered(made, column, row);
      if (isReal || isMade) {
        either++;
      }
      if (isReal && isMade) {
        both++;
      }
    }
  }
  return both / (either || 1);
}

/** Width of the body itself against the height: the run of cloth through the middle, below the arms. 0 when there is none. */
function bodyWidth({ mask, width, height }: GarmentPixels) {
  const widths: number[] = [];
  const middle = width >> 1;
  for (let y = Math.floor(height * 0.6); y < height * 0.88; y += 2) {
    const row = y * width;
    if (!mask[row + middle]) {
      continue;
    }
    let left = middle;
    let right = middle;
    while (left > 0 && mask[row + left - 1]) {
      left--;
    }
    while (right < width - 1 && mask[row + right + 1]) {
      right++;
    }
    widths.push(right - left + 1);
  }
  return widths.length > 10 ? median(widths) / height : 0;
}
