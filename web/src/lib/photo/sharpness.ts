import type { Box, GreyPicture } from './pixels.ts';

/** How far to each side of an edge the whole step is looked for. */
const REACH = 4;
const MIN_SLOPE = 5;
const MIN_STEP = 14;
/** A step this high counts as the edge of a letter when text is looked for. */
const TEXT_STEP = 45;
const MAX_TEXT_GAP = 60;
const MAX_GAPS = 4e4;
/** Fewer edges than this say nothing. */
const MIN_EDGES = 60;
/** Edges are counted by height, 26 levels, and by crispness, 50 levels. */
const HEIGHT_LEVELS = 26;
const CRISP_LEVELS = 50;

interface Scan {
  /** distance in the array between two neighbours along the scan */
  step: number;
  /** distance in the array between two scan lines */
  lineStep: number;
  length: number;
  lines: [from: number, to: number];
  range: [from: number, to: number];
}

export interface Sharpness {
  sharp: number;
  edges: number;
  gap: number;
  pairs: number;
}

/**
 * Sharpness from edge width: at each strong edge, how much of the whole step happens within two pixels?
 * About 1 for a crisp edge, .25 for a smear. Unlike "how much detail is there", this reads the same for plain black cloth as for a white shirt.
 * Across and down are measured apart and the worse one counts, because a moving hand blurs in one direction only.
 */
export function measureSharpness(grey: GreyPicture, box: Box): Sharpness {
  const [left, top, right, bottom] = box;
  const { width, height } = grey;
  const across: Scan = {
    step: 1,
    lineStep: width,
    length: width,
    lines: [Math.max(0, top), Math.min(height, bottom)],
    range: [left, right],
  };
  const down: Scan = {
    step: width,
    lineStep: 1,
    length: height,
    lines: [Math.max(0, left), Math.min(width, right)],
    range: [top, bottom],
  };
  const gaps: number[] = [];
  const acrossEdges = countEdges(grey.values, across, gaps);
  const downEdges = countEdges(grey.values, down, null);
  const readings = [acrossEdges, downEdges]
    .filter(({ count }) => count >= MIN_EDGES)
    .map(readCrispness)
    .filter(reading => reading !== null);

  gaps.sort((a, b) => a - b);
  return {
    sharp: readings.length ? Math.min(...readings) : 0,
    edges: acrossEdges.count + downEdges.count,
    gap: gaps[gaps.length >> 1] ?? 0,
    pairs: gaps.length,
  };
}

interface EdgeCount {
  histogram: Uint32Array;
  count: number;
}

/** Counts the edges by height and crispness. The distances between edges as strong as those of text are added to `gaps`. */
function countEdges(values: Float32Array, scan: Scan, gaps: number[] | null): EdgeCount {
  const { step } = scan;
  const histogram = new Uint32Array(HEIGHT_LEVELS * CRISP_LEVELS);
  const from = Math.max(REACH + 1, scan.range[0]);
  const to = Math.min(scan.length - REACH - 1, scan.range[1]);
  let count = 0;
  for (let line = scan.lines[0]; line < scan.lines[1]; line++) {
    let previous = -1;
    for (let position = from; position < to; position++) {
      const at = line * scan.lineStep + position * step;
      const slope = Math.abs(values[at + step] - values[at - step]);
      if (slope < MIN_SLOPE || !isSteepest(values, at, step, slope)) {
        continue;
      }
      const height = measureStep(values, at, step);
      if (height < MIN_STEP) {
        continue;
      }
      const heightLevel = Math.min(HEIGHT_LEVELS - 1, Math.trunc(height / 10));
      const crispLevel = Math.min(CRISP_LEVELS - 1, Math.trunc((slope / height) * CRISP_LEVELS));
      histogram[heightLevel * CRISP_LEVELS + crispLevel]++;
      count++;
      if (gaps && height > TEXT_STEP) {
        if (previous >= 0 && position - previous < MAX_TEXT_GAP && gaps.length < MAX_GAPS) {
          gaps.push(position - previous);
        }
        previous = position;
      }
    }
  }
  return { histogram, count };
}

/** Only the steepest point of each edge counts. */
const isSteepest = (values: Float32Array, at: number, step: number, slope: number) =>
  slope >= Math.abs(values[at] - values[at - 2 * step]) &&
  slope > Math.abs(values[at + 2 * step] - values[at]);

/** From the darkest to the lightest point close to an edge. */
function measureStep(values: Float32Array, at: number, step: number): number {
  let lowest = 255;
  let highest = 0;
  for (let offset = -REACH; offset <= REACH; offset++) {
    const value = values[at + offset * step];
    if (value < lowest) {
      lowest = value;
    }
    if (value > highest) {
      highest = value;
    }
  }
  return highest - lowest;
}

/** The strongest edges only, then the crisp quarter of those: folds and shadows are soft in a perfect photo too. */
function readCrispness({ histogram, count }: EdgeCount): number | null {
  const wanted = Math.max(MIN_EDGES, count * 0.12);
  const strongest = new Uint32Array(CRISP_LEVELS);
  let taken = 0;
  for (let height = HEIGHT_LEVELS - 1; height >= 0 && taken < wanted; height--) {
    for (let level = 0; level < CRISP_LEVELS; level++) {
      const edges = histogram[height * CRISP_LEVELS + level];
      strongest[level] += edges;
      taken += edges;
    }
  }
  let crisper = 0;
  for (let level = CRISP_LEVELS - 1; level >= 0; level--) {
    crisper += strongest[level];
    if (crisper >= taken * 0.25) {
      return (level + 0.5) / CRISP_LEVELS;
    }
  }
  return null;
}
