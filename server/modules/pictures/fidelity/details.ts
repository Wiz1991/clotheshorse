// Pockets, prints and seams: lines that are on one of the two garments only.
import { blur } from './blur.ts';
import type { Finding } from './finding.ts';
import type { GarmentPixels } from './garment-pixels.ts';
import { howFarPast, median } from './statistics.ts';

const COLUMNS = 48;
const ROWS = 56;
const CELLS = COLUMNS * ROWS;

interface LineMap {
  /** for each cell the strongest edge in it, above the level of the ordinary surface */
  strength: Float32Array;
  /** 1 where the cell lies well inside the garment */
  inside: Uint8Array;
}
/** Lines that hang together. */
interface Group {
  cells: number;
  where: string;
}

export function compareDetails(real: GarmentPixels, made: GarmentPixels): Finding {
  const realLines = mapLines(real);
  const madeLines = mapLines(made);
  const added = largestExtra(madeLines, realLines, 1.5);
  const missing = largestExtra(realLines, madeLines, 3);
  const shared = { name: 'Details', weight: 0.6 };
  if (added.cells >= 9) {
    return {
      ...shared,
      fault: 0.6 + howFarPast(added.cells, 9, 40) * 0.4,
      note: `There is something ${added.where} that the real one does not have.`,
    };
  }
  return {
    ...shared,
    fault: missing.cells >= 12 ? 0.4 + howFarPast(missing.cells, 12, 60) * 0.4 : 0,
    note: `Something ${missing.where} is missing or much fainter.`,
  };
}

function mapLines(pixels: GarmentPixels): LineMap {
  const { width, height } = pixels;
  const smooth = (channel: Float32Array) => blur(channel, width, height, 1);
  const [L, a, b] = [smooth(pixels.L), smooth(pixels.a), smooth(pixels.b)];
  const rim = Math.round(height * 0.025);
  const cover = blur(new Float32Array(pixels.mask), width, height, rim);
  const isInside = (x: number, y: number) =>
    cover[y * width + x] >= 0.999 && x >= rim && y >= rim && x < width - rim && y < height - rim;
  const edgeAt = (i: number) =>
    Math.hypot(L[i] - L[i - 1], L[i] - L[i - width]) +
    0.7 * Math.hypot(a[i] - a[i - 1], a[i] - a[i - width], b[i] - b[i - 1], b[i] - b[i - width]);

  const strength = new Float32Array(CELLS);
  const inside = new Uint8Array(CELLS);
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const left = Math.floor((column * width) / COLUMNS);
      const right = Math.max(left + 1, Math.floor(((column + 1) * width) / COLUMNS));
      const top = Math.floor((row * height) / ROWS);
      const bottom = Math.floor(((row + 1) * height) / ROWS);
      const strongest = strongestEdge(left, right, top, bottom, width, isInside, edgeAt);
      if (strongest !== null) {
        inside[row * COLUMNS + column] = 1;
        strength[row * COLUMNS + column] = strongest;
      }
    }
  }
  const ordinary = median([...strength].filter((_, cell) => inside[cell]));
  return {
    strength: strength.map((value, cell) => (inside[cell] ? Math.max(0, value - ordinary) : 0)),
    inside,
  };
}

/** Null when a part of the cell is not well inside the garment. */
function strongestEdge(
  left: number,
  right: number,
  top: number,
  bottom: number,
  width: number,
  isInside: (x: number, y: number) => boolean,
  edgeAt: (pixel: number) => number,
): number | null {
  let strongest: number | null = null;
  for (let y = Math.max(1, top); y < bottom; y++) {
    for (let x = Math.max(1, left); x < right; x++) {
      if (!isInside(x, y)) {
        return null;
      }
      strongest = Math.max(strongest ?? 0, edgeAt(y * width + x));
    }
  }
  return strongest;
}

/** The largest group of lines in `lines` that have no partner near the same place in `others`. */
function largestExtra(lines: LineMap, others: LineMap, least: number): Group {
  const extra: number[] = [];
  for (let cell = 0; cell < CELLS; cell++) {
    if (!lines.inside[cell] || !others.inside[cell] || lines.strength[cell] < least) {
      continue;
    }
    if (lines.strength[cell] > strongestNear(others, cell) * 1.8 + least * 0.6) {
      extra.push(cell);
    }
  }
  return describeGroup(largestGroup(extra));
}

function strongestNear({ strength }: LineMap, cell: number) {
  const REACH = 3;
  const column = cell % COLUMNS;
  const row = Math.floor(cell / COLUMNS);
  let strongest = 0;
  for (let y = Math.max(0, row - REACH); y <= Math.min(ROWS - 1, row + REACH); y++) {
    for (let x = Math.max(0, column - REACH); x <= Math.min(COLUMNS - 1, column + REACH); x++) {
      strongest = Math.max(strongest, strength[y * COLUMNS + x]);
    }
  }
  return strongest;
}

/** Only what hangs together is a pocket or a print; scattered cells are creases. */
function largestGroup(cells: number[]): number[] {
  const left = new Set(cells);
  let largest: number[] = [];
  for (const start of cells) {
    if (!left.delete(start)) {
      continue;
    }
    const group = [start];
    for (const cell of group) {
      // the group grows while it is walked through
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const neighbour = cell + dy * COLUMNS + dx;
          if (left.delete(neighbour)) {
            group.push(neighbour);
          }
        }
      }
    }
    if (group.length > largest.length) {
      largest = group;
    }
  }
  return largest;
}

function describeGroup(cells: number[]): Group {
  const count = cells.length || 1;
  const x = cells.reduce((sum, cell) => sum + (cell % COLUMNS), 0) / count / COLUMNS;
  const y = cells.reduce((sum, cell) => sum + Math.floor(cell / COLUMNS), 0) / count / ROWS;
  return { cells: cells.length, where: heightWords(y) + sideWords(x) };
}
function heightWords(y: number) {
  if (y < 0.36) {
    return 'near the top';
  }
  return y > 0.7 ? 'near the hem' : 'in the middle';
}
function sideWords(x: number) {
  if (x < 0.4) {
    return ', on the left';
  }
  return x > 0.6 ? ', on the right' : '';
}
