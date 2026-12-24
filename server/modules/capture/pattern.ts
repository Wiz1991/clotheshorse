// Whether a cloth is plain, striped, checked or printed, measured on small tiles of the picture.
import type { Pattern } from '../../../shared/types.ts';
import type { Swatch } from './colour-space.ts';

const TILE = 40;
const TILE_PIXELS = TILE * TILE;
const MIDDLE = 19.5;
const DIRECTIONS = 12;
/** Lines across a tile, one pixel wide, along any direction. */
const LINES = 57;

/** For each direction the line that every pixel of a tile lies on. */
const LINE_OF = Array.from({ length: DIRECTIONS }, (_, direction) => {
  const cos = Math.cos((direction * Math.PI) / DIRECTIONS);
  const sin = Math.sin((direction * Math.PI) / DIRECTIONS);
  return Uint8Array.from(
    { length: TILE_PIXELS },
    (_, i) => Math.round(((i % TILE) - MIDDLE) * cos + (((i / TILE) | 0) - MIDDLE) * sin) + 28,
  );
});

/** A garment in Lab, and which of its pixels are surely cloth. */
export interface Cloth {
  lab: Float32Array;
  solid: Uint8Array;
  width: number;
  height: number;
}
interface TileMeasure {
  /** how much of what varies runs along the strongest direction, and along the one square to it */
  one: number;
  two: number;
  /** how often light and dark change places along those */
  flips: number;
  flips2: number;
  amp: number;
  chroma: number;
}

/** Plain, stripe, check or print, and nothing when the picture does not make it clear (heavy knits and folds look like patterns). */
export function findPattern(
  cloth: Cloth,
  palette: Swatch[],
): { pattern?: Pattern; metrics: Record<string, number> } {
  const metrics = summarise(measureTiles(cloth), palette);
  const pattern = patternFrom(metrics);
  return { ...(pattern && { pattern }), metrics };
}

function measureTiles(cloth: Cloth) {
  const tiles: TileMeasure[] = [];
  for (let top = 0; top + TILE <= cloth.height; top += TILE / 2) {
    for (let left = 0; left + TILE <= cloth.width; left += TILE / 2) {
      if (isAllCloth(cloth, left, top)) {
        tiles.push(measureTile(cloth, left, top));
      }
    }
  }
  return tiles;
}

/** Looks at every third pixel. */
function isAllCloth({ solid, width }: Cloth, left: number, top: number) {
  let count = 0;
  for (let y = 0; y < TILE; y += 3) {
    for (let x = 0; x < TILE; x += 3) {
      count += solid[(top + y) * width + left + x];
    }
  }
  return count >= 14 * 14 * 0.98;
}

function measureTile(cloth: Cloth, left: number, top: number): TileMeasure {
  // take the slow change of light (a plane) out, then see how much of what is left runs in one direction
  const { rest, energy, colourEnergy } = withoutLight(cloth, left, top);
  const directions = LINE_OF.map(lineOf => alongLines(rest, energy, lineOf));
  let strongest = 0;
  for (let i = 1; i < DIRECTIONS; i++) {
    if (directions[i].share > directions[strongest].share) {
      strongest = i;
    }
  }
  const main = directions[strongest];
  const across = directions[(strongest + DIRECTIONS / 2) % DIRECTIONS];
  return {
    one: main.share,
    two: across.share,
    flips: main.flips,
    flips2: across.flips,
    amp: Math.sqrt(energy / TILE_PIXELS),
    chroma: Math.sqrt(colourEnergy / TILE_PIXELS),
  };
}

function withoutLight({ lab, width }: Cloth, left: number, top: number) {
  const rest = new Float32Array(TILE_PIXELS * 3);
  const spread = ((TILE_PIXELS - 1) / 12) * TILE_PIXELS;
  let energy = 0;
  let colourEnergy = 0;
  for (let channel = 0; channel < 3; channel++) {
    const valueAt = (i: number) =>
      lab[((top + ((i / TILE) | 0)) * width + left + (i % TILE)) * 3 + channel];
    let mean = 0;
    let slopeX = 0;
    let slopeY = 0;
    for (let i = 0; i < TILE_PIXELS; i++) {
      const value = valueAt(i);
      mean += value;
      slopeX += value * ((i % TILE) - MIDDLE);
      slopeY += value * (((i / TILE) | 0) - MIDDLE);
    }
    mean /= TILE_PIXELS;
    slopeX /= spread;
    slopeY /= spread;
    for (let i = 0; i < TILE_PIXELS; i++) {
      const value =
        valueAt(i) - mean - slopeX * ((i % TILE) - MIDDLE) - slopeY * (((i / TILE) | 0) - MIDDLE);
      rest[i * 3 + channel] = value;
      energy += value * value;
      if (channel) {
        colourEnergy += value * value;
      }
    }
  }
  return { rest, energy, colourEnergy };
}

/** How much of the variation is the same along each line of one direction, and how often it changes from light to dark. */
function alongLines(rest: Float32Array, energy: number, lineOf: Uint8Array) {
  const sums = new Float32Array(LINES * 3);
  const counts = new Uint16Array(LINES);
  for (let i = 0; i < TILE_PIXELS; i++) {
    const line = lineOf[i];
    counts[line]++;
    for (let channel = 0; channel < 3; channel++) {
      sums[line * 3 + channel] += rest[i * 3 + channel];
    }
  }
  const visible = Math.sqrt(energy / TILE_PIXELS) * 0.3;
  let lineEnergy = 0;
  let flips = 0;
  let lastSign = 0;
  for (let line = 0; line < LINES; line++) {
    if (!counts[line]) {
      continue;
    }
    for (let channel = 0; channel < 3; channel++) {
      lineEnergy += sums[line * 3 + channel] ** 2 / counts[line];
    }
    const lightness = sums[line * 3] / counts[line];
    const sign = counts[line] > 12 && Math.abs(lightness) > visible ? Math.sign(lightness) : 0;
    if (sign && lastSign && sign !== lastSign) {
      flips++;
    }
    if (sign) {
      lastSign = sign;
    }
  }
  return { share: lineEnergy / energy, flips };
}

function summarise(tiles: TileMeasure[], palette: Swatch[]) {
  const median = (key: keyof TileMeasure) =>
    tiles.map(tile => tile[key]).sort((a, b) => a - b)[tiles.length >> 1] ?? 0;
  const share = (is: (tile: TileMeasure) => boolean) =>
    tiles.filter(is).length / Math.max(1, tiles.length);
  return {
    tiles: tiles.length,
    amp: median('amp'),
    chroma: median('chroma'),
    one: median('one'),
    two: median('two'),
    flips: median('flips'),
    flips2: median('flips2'),
    busy: share(tile => tile.amp > 11),
    lines: share(tile => tile.amp > 5 && tile.one > 0.5 && tile.two < 0.25 && tile.flips >= 3),
    grid: share(
      tile =>
        tile.amp > 5 &&
        tile.two > 0.15 &&
        tile.one + tile.two > 0.5 &&
        tile.flips >= 2 &&
        tile.flips2 >= 2,
    ),
    main: palette[0].share,
    kinds: palette.filter(swatch => swatch.share > 0.05).length,
  };
}

function patternFrom(metrics: ReturnType<typeof summarise>): Pattern | undefined {
  const { tiles, amp, chroma, one, two, flips, busy, lines, grid, main, kinds } = metrics;
  if (tiles < 20) {
    return undefined;
  }
  if (lines > 0.45 && flips >= 4 && amp > 8 && two < 0.06 && main < 0.82 && kinds > 1) {
    return 'stripe';
  }
  if (grid > 0.5 && amp > 6 && flips >= 3) {
    return 'check';
  }
  const hasManyColours = kinds > 3 && one < 0.47 && chroma > 9;
  const runsNowhere = kinds > 1 && one < 0.25;
  if (busy > 0.9 && amp > 12 && grid < 0.3 && (hasManyColours || runsNowhere)) {
    return 'print';
  }
  if (amp < 3.3 && busy < 0.1 && main > 0.9 && kinds === 1) {
    return 'plain';
  }
  return undefined;
}
