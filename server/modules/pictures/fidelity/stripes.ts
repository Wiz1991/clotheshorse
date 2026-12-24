// Stripes and checks: lines that repeat evenly, and how many of them there are.
import type { Item } from '../../../../shared/types.ts';
import type { Finding } from './finding.ts';
import type { GarmentPixels } from './garment-pixels.ts';
import { howFarPast } from './statistics.ts';

type Direction = 'horizontal' | 'vertical';
interface Stripes {
  /** how many fit on the whole garment */
  count: number;
  /** how clear and how even they are, 0 to 1 */
  strength: number;
}

/** One finding for each direction that has stripes. */
export function compareStripes(
  real: GarmentPixels,
  made: GarmentPixels,
  pattern: Item['pattern'] | undefined,
): Finding[] {
  const isExpected = pattern === 'stripe' || pattern === 'check';
  const name = pattern === 'check' ? 'Check' : 'Stripes';
  const findings: Finding[] = [];
  for (const direction of ['horizontal', 'vertical'] as const) {
    const before = findStripes(real, direction);
    const after = findStripes(made, direction);
    const strongest = Math.max(before?.strength ?? 0, after?.strength ?? 0);
    const isSure = !!(before && after) || strongest > 0.5 || isExpected;
    if ((before || after) && isSure) {
      findings.push({ name, weight: 0.6, ...compareCounts(before, after, direction) });
    }
  }
  return findings;
}

function compareCounts(
  real: Stripes | null,
  made: Stripes | null,
  direction: Direction,
): Pick<Finding, 'fault' | 'note' | 'fine'> {
  if (!real) {
    return { fault: 1, note: `It has ${direction} stripes that the real one does not have.` };
  }
  if (!made) {
    return { fault: 1, note: `The ${direction} stripes are gone or no longer even.` };
  }
  const change = Math.abs(Math.log(made.count / real.count));
  const before = Math.round(real.count);
  const after = Math.round(made.count);
  return {
    fault: change > 0.055 ? 0.5 + howFarPast(change, 0.055, 0.3) * 0.5 : 0,
    note:
      before === after
        ? `The ${direction} stripes are spaced differently.`
        : `About ${before} ${direction} stripes became ${after}.`,
    fine: `${before} stripe${before === 1 ? '' : 's'} in both.`,
  };
}

/** Where to look, as shares of the garment: `along` crosses the stripes, `across` runs with them. Beside the middle, so a row of buttons is not taken for stripes. */
const PLACES: Record<Direction, { along: [number, number]; across: [number, number][] }> = {
  horizontal: {
    along: [0.2, 0.92],
    across: [
      [0.26, 0.42],
      [0.58, 0.74],
    ],
  },
  vertical: { along: [0.3, 0.7], across: [[0.5, 0.8]] },
};
const SHORTEST = 40;
/** Fainter than this, in Lab units, is no stripe. */
const FAINTEST = 1.6;
const CLEAR = 4;

function findStripes(pixels: GarmentPixels, direction: Direction): Stripes | null {
  const length = direction === 'horizontal' ? pixels.height : pixels.width;
  let best: Stripes | null = null;
  for (const channel of [pixels.L, pixels.a, pixels.b]) {
    const line = averageLine(pixels, channel, direction);
    const flat = line && withoutSlowChanges(line);
    const contrast = flat ? rootMeanSquare(flat) : 0;
    const repeat = flat && contrast >= FAINTEST ? findRepeat(flat) : null;
    if (repeat) {
      const strength = repeat.evenness * Math.min(1, contrast / CLEAR);
      if (!best || strength > best.strength) {
        best = { count: length / repeat.distance, strength };
      }
    }
  }
  return best && best.strength > 0.3 ? best : null;
}

/** One value for each step across the stripes: the mean of the cloth there. Null when there is too little cloth. */
function averageLine(
  { mask, width, height }: GarmentPixels,
  channel: Float32Array,
  direction: Direction,
): Float64Array | null {
  const isHorizontal = direction === 'horizontal';
  const [along, across] = isHorizontal ? [height, width] : [width, height];
  const place = PLACES[direction];
  const start = Math.floor(along * place.along[0]);
  const length = Math.floor(along * place.along[1]) - start;
  if (length < SHORTEST) {
    return null;
  }
  const lanes = place.across.flatMap(([from, to]) => {
    const first = Math.floor(across * from);
    return Array.from({ length: Math.ceil(across * to) - first }, (_, i) => first + i);
  });
  const line = new Float64Array(length);
  let measured = 0;
  for (let i = 0; i < length; i++) {
    let sum = 0;
    let count = 0;
    for (const lane of lanes) {
      const pixel = isHorizontal ? (start + i) * width + lane : lane * width + start + i;
      if (mask[pixel]) {
        sum += channel[pixel];
        count++;
      }
    }
    if (count > lanes.length / 2) {
      line[i] = sum / count;
      measured++;
    } else {
      line[i] = i ? line[i - 1] : 0;
    }
  }
  return measured < length * 0.9 ? null : line;
}

/** Shade and folds change slowly along the garment; what is left are the lines. */
function withoutSlowChanges(line: Float64Array) {
  const reach = Math.max(6, Math.round(line.length / 8));
  return line.map((value, i) => {
    let sum = 0;
    let count = 0;
    for (let k = Math.max(0, i - reach); k <= Math.min(line.length - 1, i + reach); k++) {
      sum += line[k];
      count++;
    }
    return value - sum / count;
  });
}

const rootMeanSquare = (line: Float64Array) =>
  Math.sqrt(line.reduce((sum, value) => sum + value * value, 0) / line.length);

/** After which distance the line looks like itself again, and how much. */
function findRepeat(line: Float64Array): { distance: number; evenness: number } | null {
  const longest = Math.floor(line.length / 2.5);
  const likeness = Array.from({ length: longest + 1 }, (_, shift) =>
    shift < 3 ? 0 : likenessShifted(line, shift),
  );
  const peaks: number[] = [];
  for (let shift = 4; shift < longest; shift++) {
    if (
      likeness[shift] > 0.35 &&
      likeness[shift] >= likeness[shift - 1] &&
      likeness[shift] >= likeness[shift + 1]
    ) {
      peaks.push(shift);
    }
  }
  if (!peaks.length) {
    return null;
  }
  const evenness = Math.max(...peaks.map(shift => likeness[shift]));
  let distance = peaks.find(shift => likeness[shift] > evenness * 0.8)!;
  // later repeats of the same line give a finer reading of the distance
  for (let times = 2; times * distance < longest; times++) {
    const expected = times * distance;
    const slack = Math.max(1.5, distance * 0.2);
    const [closest] = peaks
      .filter(shift => Math.abs(shift - expected) <= slack)
      .sort((a, b) => likeness[b] - likeness[a]);
    if (!closest) {
      break;
    }
    distance = closest / times;
  }
  return { distance, evenness };
}

/** How like itself the line is when moved by `shift`: 1 is the same. */
function likenessShifted(line: Float64Array, shift: number) {
  let product = 0;
  let squares = 0;
  let shiftedSquares = 0;
  for (let i = 0; i + shift < line.length; i++) {
    product += line[i] * line[i + shift];
    squares += line[i] ** 2;
    shiftedSquares += line[i + shift] ** 2;
  }
  return product / Math.sqrt(squares * shiftedSquares || 1);
}
