// How far a garment lies turned, from its own left-right symmetry.

/** The shape on a coarse grid: enough to see symmetry, and quick to turn many times. */
interface CoarseShape {
  grid: Uint8Array;
  width: number;
  height: number;
  points: [x: number, y: number][];
  centreX: number;
  centreY: number;
}
const GRID = 190;
const FEWEST_POINTS = 300;
const MOST_TILT = 24;
const LEAST_TILT = 3;

/** In degrees. 0 when it is straight, or when it is not symmetric enough to say. */
export function tilt(on: Uint8Array, width: number, height: number): number {
  const shape = coarseShape(on, width, height);
  if (!shape) {
    return 0;
  }
  const upright = symmetryAt(shape, 0);
  let angle = 0;
  let best = upright;
  const tryAngle = (degrees: number) => {
    const symmetry = symmetryAt(shape, degrees);
    if (symmetry > best) {
      best = symmetry;
      angle = degrees;
    }
  };
  for (let degrees = -MOST_TILT; degrees <= MOST_TILT; degrees += 2) {
    tryAngle(degrees);
  }
  for (const degrees of [angle - 1, angle + 1]) {
    tryAngle(degrees);
  }
  const isTurned = Math.abs(angle) >= LEAST_TILT && Math.abs(angle) < MOST_TILT;
  return isTurned && best > 0.84 && best - upright > 0.035 ? -angle : 0;
}

function coarseShape(on: Uint8Array, fullWidth: number, fullHeight: number): CoarseShape | null {
  const step = Math.max(1, Math.max(fullWidth, fullHeight) / GRID);
  const points: [number, number][] = [];
  const width = Math.ceil(fullWidth / step);
  const height = Math.ceil(fullHeight / step);
  const grid = new Uint8Array(width * height);
  let sumX = 0;
  let sumY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const fromY = Math.min(fullHeight - 1, (y * step) | 0);
      const fromX = Math.min(fullWidth - 1, (x * step) | 0);
      if (on[fromY * fullWidth + fromX]) {
        grid[y * width + x] = 1;
        points.push([x, y]);
        sumX += x;
        sumY += y;
      }
    }
  }
  if (points.length < FEWEST_POINTS) {
    return null;
  }
  const centreX = sumX / points.length;
  const centreY = sumY / points.length;
  return { grid, width, height, points, centreX, centreY };
}

/** How much of the shape lies on itself when mirrored at a line `degrees` from upright; the garment is turned by the same angle. The line may stand a little beside the centre. */
function symmetryAt(
  { grid, width, height, points, centreX, centreY }: CoarseShape,
  degrees: number,
): number {
  const cos = Math.cos((2 * degrees * Math.PI) / 180);
  const sin = Math.sin((2 * degrees * Math.PI) / 180);
  let best = 0;
  for (let shift = -4; shift <= 4; shift += 2) {
    let hits = 0;
    for (const [x, y] of points) {
      const fromX = x - centreX;
      const fromY = y - centreY;
      const mirrorX = Math.round(centreX + shift - fromX * cos - fromY * sin);
      const mirrorY = Math.round(centreY + fromY * cos - fromX * sin);
      if (
        mirrorX >= 0 &&
        mirrorY >= 0 &&
        mirrorX < width &&
        mirrorY < height &&
        grid[mirrorY * width + mirrorX]
      ) {
        hits++;
      }
    }
    best = Math.max(best, hits / (2 * points.length - hits));
  }
  return best;
}
