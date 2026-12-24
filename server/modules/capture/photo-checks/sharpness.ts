// How sharp a photo is, from the width of its edges.
import { boxBlur } from '../cutout/shapes.ts';
import { ascending, type GreyPicture, quantile } from './check.ts';

interface Edge {
  rise: number;
  width: number;
}
const FEWEST_EDGES = 60;
/** A slope is followed for at most this many pixels each way. */
const LONGEST_WALK = 24;
/** A step smaller than this ends the slope. */
const LEAST_STEP = 0.35;

/** How wide edges are, in pixels: 1 to 2 in a sharp photo, more when blurred. Each edge is compared with its own height, so black cloth and a dim room do not count as blur. */
export function edgeWidth(
  { grey, width, height }: GreyPicture,
  isWanted?: (pixel: number) => boolean,
): { width: number; edges: number } {
  const smooth = boxBlur(grey, width, height, 1);
  const leastRise = Math.max(4, noiseLevel(grey, smooth, width, height) * 9);
  const edges = findEdges(smooth, width, height, leastRise, isWanted);
  if (edges.length < FEWEST_EDGES) {
    return { width: 0, edges: edges.length };
  }
  // folds and shadows are soft in any photo: the narrow end of the strong edges tells how sharp the lens was. On 110 real photos: 2.2 to 3.9 as taken, 4.5 to 9.4 with a blur of 3 px
  edges.sort((a, b) => b.rise - a.rise);
  const widths = edges
    .slice(0, Math.max(FEWEST_EDGES, (edges.length * 0.1) | 0))
    .map(edge => edge.width)
    .sort(ascending);
  return { width: quantile(widths, 0.1), edges: edges.length };
}

/** Taken from the calmest places, so grain in a dark photo is not taken for detail. */
function noiseLevel(grey: Float32Array, smooth: Float32Array, width: number, height: number) {
  const roughness: number[] = [];
  for (let y = 8; y < height - 8; y += 16) {
    for (let x = 8; x < width - 8; x += 16) {
      let sum = 0;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const pixel = (y + dy) * width + x + dx;
          sum += Math.abs(grey[pixel] - smooth[pixel]);
        }
      }
      roughness.push(sum / 49);
    }
  }
  return quantile(roughness.sort(ascending), 0.2);
}

function findEdges(
  smooth: Float32Array,
  width: number,
  height: number,
  leastRise: number,
  isWanted?: (pixel: number) => boolean,
): Edge[] {
  const edges: Edge[] = [];
  /** `step` leads to the next pixel of the line, `place` is where on the line this one is. */
  const look = (pixel: number, step: number, place: number, length: number) => {
    if (isSteepest(smooth, pixel, step, leastRise * 0.5) && (!isWanted || isWanted(pixel))) {
      const edge = measureEdge(smooth, pixel, step, place, length);
      if (edge.rise >= leastRise) {
        edges.push(edge);
      }
    }
  };
  for (let y = 3; y < height - 3; y += 2) {
    for (let x = 3; x < width - 3; x++) {
      look(y * width + x, 1, x, width);
    }
  }
  for (let x = 3; x < width - 3; x += 2) {
    for (let y = 3; y < height - 3; y++) {
      look(y * width + x, width, y, height);
    }
  }
  return edges;
}

/** Steeper here than on both sides of it. */
function isSteepest(smooth: Float32Array, pixel: number, step: number, least: number) {
  const slope = Math.abs(smooth[pixel + step] - smooth[pixel - step]);
  return (
    slope > least &&
    slope >= Math.abs(smooth[pixel] - smooth[pixel - 2 * step]) &&
    slope > Math.abs(smooth[pixel + 2 * step] - smooth[pixel])
  );
}

/** Walks both ways from a steep place to where the slope ends. The width is the height of the edge divided by its steepest slope. */
function measureEdge(
  smooth: Float32Array,
  pixel: number,
  step: number,
  place: number,
  length: number,
): Edge {
  const slope = smooth[pixel + step] - smooth[pixel - step];
  const sign = Math.sign(slope);
  let back = 0;
  let ahead = 0;
  while (
    place - back > 1 &&
    back < LONGEST_WALK &&
    (smooth[pixel - back * step] - smooth[pixel - (back + 1) * step]) * sign > LEAST_STEP
  ) {
    back++;
  }
  while (
    place + ahead < length - 2 &&
    ahead < LONGEST_WALK &&
    (smooth[pixel + (ahead + 1) * step] - smooth[pixel + ahead * step]) * sign > LEAST_STEP
  ) {
    ahead++;
  }
  const rise = Math.abs(smooth[pixel + ahead * step] - smooth[pixel - back * step]);
  return { rise, width: rise / (Math.abs(slope) / 2) };
}
