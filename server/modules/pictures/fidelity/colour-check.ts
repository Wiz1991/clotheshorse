// Has the garment kept its colour? The mean colour is compared in matching places, so a coloured sleeve is not hidden by the rest.
import { clothDeltaE, type Lab } from '../../capture/colour-space.ts';
import type { Finding } from './finding.ts';
import type { GarmentPixels } from './garment-pixels.ts';
import { howFarPast, median, quantile } from './statistics.ts';

const COLUMNS = 7;
const ROWS = 8;
const FEWEST_CELLS = 4;

/** Null when too little of both garments lies in the same places. */
export function compareColour(real: GarmentPixels, made: GarmentPixels): Finding | null {
  const realCells = cellColours(real);
  const madeCells = cellColours(made);
  const pairs: [real: Lab, made: Lab][] = [];
  realCells.forEach((realColour, i) => {
    const madeColour = madeCells[i];
    if (realColour && madeColour) {
      pairs.push([realColour, madeColour]);
    }
  });
  if (pairs.length < FEWEST_CELLS) {
    return null;
  }
  const from = middleColour(pairs.map(([realColour]) => realColour));
  const to = middleColour(pairs.map(([, madeColour]) => madeColour));
  const overall = clothDeltaE(from, to);
  const moved = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  // what is left in single places once the whole garment is moved back
  const local = quantile(
    pairs.map(([realColour, [L, a, b]]) =>
      clothDeltaE(realColour, [L - moved[0], a - moved[1], b - moved[2]]),
    ),
    0.92,
  );
  return {
    name: 'Colour',
    fault: Math.max(howFarPast(overall, 4.5, 14), howFarPast(local, 9, 22) * 0.8),
    weight: 0.8,
    note:
      overall > 4.5
        ? `The colour is ${describeChange(from, to)} the real one.`
        : 'Part of it has another colour than the real one.',
  };
}

/** The mean colour of each cell of a grid. Null where the garment does not fill the cell. */
function cellColours(pixels: GarmentPixels): (Lab | null)[] {
  const colours: (Lab | null)[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      colours.push(cellColour(pixels, column, row));
    }
  }
  return colours;
}

function cellColour(
  { mask, L, a, b, width, height }: GarmentPixels,
  column: number,
  row: number,
): Lab | null {
  const left = Math.floor((column * width) / COLUMNS);
  const right = Math.floor(((column + 1) * width) / COLUMNS);
  const top = Math.floor((row * height) / ROWS);
  const bottom = Math.floor(((row + 1) * height) / ROWS);
  let count = 0;
  let sumL = 0;
  let sumA = 0;
  let sumB = 0;
  for (let y = top; y < bottom; y++) {
    for (let i = y * width + left; i < y * width + right; i++) {
      if (mask[i]) {
        count++;
        sumL += L[i];
        sumA += a[i];
        sumB += b[i];
      }
    }
  }
  const isFilled = count > (right - left) * (bottom - top) * 0.85;
  return isFilled ? [sumL / count, sumA / count, sumB / count] : null;
}

const middleColour = (colours: Lab[]): Lab => [
  median(colours.map(([L]) => L)),
  median(colours.map(([, a]) => a)),
  median(colours.map(([, , b]) => b)),
];

function describeChange(from: Lab, to: Lab) {
  const lightness = to[0] - from[0];
  const chroma = Math.hypot(to[1], to[2]) - Math.hypot(from[1], from[2]);
  const tint = Math.hypot(to[1] - from[1], to[2] - from[2]);
  if (Math.abs(lightness) > tint) {
    return lightness > 0 ? 'lighter than' : 'darker than';
  }
  if (Math.abs(chroma) > tint * 0.7) {
    return chroma > 0 ? 'stronger in colour than' : 'greyer than';
  }
  return 'a different shade from';
}
