// The verdict on a photo before it is sent: light, sharpness, framing and the colour of the light.
import type { CheckResult, PhotoCheck } from '../../../../shared/types.ts';
import { type Found, findGarment } from './garment-finder.ts';
import { checkCast, checkLight, isTooDark, type Light, measureLight } from './light.ts';
import { type Box, clamp, halvePicture, type Px, toGrey } from './pixels.ts';
import { measureSharpness, type Sharpness } from './sharpness.ts';
import type { AddResult, ShotKind } from './shot.ts';

/**
 * Is there weave or knit, or only smooth colour? The contrast of thread-sized structures in % of the local brightness.
 * It measures how much neighbouring points agree after folds and shading are taken out: threads do, sensor noise does not.
 */
function measureWeave(picture: Px): { any: number; thread: number } {
  const quarter = halvePicture(halvePicture(picture));
  const thread = measureStructure(quarter, 2);
  return {
    any: Math.max(thread, measureStructure(quarter, 4), measureStructure(halvePicture(quarter), 4)),
    thread,
  };
}

/** Contrast of structures up to about `radius` pixels wide. */
function measureStructure(picture: Px, radius: number): number {
  const { values, width, height } = toGrey(picture);
  const sums = sumFromCorner(values, width, height);
  const side = 2 * radius + 1;
  const detail = new Float32Array(width * height);
  let brightness = 0;
  for (let y = radius; y < height - radius; y++) {
    for (let x = radius; x < width - radius; x++) {
      const at = y * width + x;
      const above = (y - radius) * (width + 1);
      const below = (y + radius + 1) * (width + 1);
      const around =
        sums[below + x + radius + 1] -
        sums[below + x - radius] -
        sums[above + x + radius + 1] +
        sums[above + x - radius];
      detail[at] = clamp(values[at] - around / side ** 2, -40, 40);
      brightness += values[at];
    }
  }

  let agreement = 0;
  let count = 0;
  for (let y = radius; y < height - radius - 1; y++) {
    for (let x = radius; x < width - radius - 1; x++) {
      const at = y * width + x;
      agreement += (detail[at] * (detail[at + 1] + detail[at + width])) / 2;
      count++;
    }
  }
  return (Math.sqrt(Math.max(0, agreement / count - 0.3)) / (brightness / count + 12)) * 100;
}

/** Each point holds the sum of everything above and left of it, so the sum of any square takes four look-ups. */
function sumFromCorner(values: Float32Array, width: number, height: number): Float64Array {
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += values[y * width + x];
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
    }
  }
  return sums;
}

/** The colour there is most of, ignoring highlights and shadows. */
function findMainColour({ data, width, height }: Px, found?: { mask: Uint8Array } | null) {
  /** pixels and the sum of their red, green and blue, for every similar colour */
  const groups = new Map<number, number[]>();
  for (let pixel = 0; pixel < width * height; pixel += 3) {
    if (found && !found.mask[pixel]) {
      continue;
    }
    const red = data[pixel * 4];
    const green = data[pixel * 4 + 1];
    const blue = data[pixel * 4 + 2];
    const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
    const group = groups.get(key) ?? [0, 0, 0, 0];
    group[0]++;
    group[1] += red;
    group[2] += green;
    group[3] += blue;
    groups.set(key, group);
  }
  const [count, ...sums] = [...groups.values()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 5)
    .reduce((total, group) => total.map((value, at) => value + group[at]), [0, 0, 0, 0]);
  const channels = sums.map(sum => Math.round(sum / Math.max(1, count)));
  return `#${channels.map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

export type Look = PhotoCheck & {
  /** where the garment is, 0 to 1: left, top, right, bottom */
  box?: [number, number, number, number];
};
interface Size {
  w: number;
  h: number;
}

/** Below this, edges are smeared over so many pixels that the wardrobe picture would look soft. */
const SHARP = 0.44;
const WEAVE = 1.3;
const THREAD = 0.7;

/** `picture` is about 2000 px on its long side, `close` the middle of it at full size (for cloth), `full` the size it was taken at. */
export function checkPhoto(picture: Px, kind: ShotKind, full: Size, close?: Px): Look {
  const results: CheckResult[] = [];
  const add: AddResult = (id, state, label, tip) =>
    results.push({ id, state, label, ...(tip && { tip }) });

  const middle = shrinkTo(picture, 1300);
  const small = shrinkTo(middle, 640);
  const search = searchGarment(small, kind);
  const { found, garment } = search;

  const light = measureLight(small, garment);
  const isDark = isTooDark(light, kind);
  checkLight(add, light, kind, !!garment);

  const edges = measureSharpness(toGrey(middle), boxToMeasure(middle, small, garment));
  const threads = kind === 'texture' ? measureWeave(close ?? picture) : null;
  const sharp = kind === 'texture' && close ? sharpestOf(edges, close) : edges.sharp;
  if (threads) {
    checkWeave(add, threads, isDark);
  } else if (kind === 'label') {
    checkText(add, edges, middle, full, isDark);
  } else {
    checkSharpness(add, edges, isDark);
  }

  if (found) {
    checkFrame(add, found, search, isDark);
  }
  if (garment) {
    checkCast(add, garment);
  }
  if (Math.min(full.w, full.h) < 600) {
    add('size', 'warn', 'A small picture', 'The original from the camera shows more.');
  }
  return {
    ok: !results.some(result => result.state === 'bad'),
    results,
    colour: findMainColour(small, garment),
    metrics: listMetrics({ sharp, edges, threads, light, found, full }),
    ...(garment && { box: toShares(garment.box, small) }),
  };
}

interface Measured {
  sharp: number;
  edges: Sharpness;
  threads: ReturnType<typeof measureWeave> | null;
  light: Light;
  found: Found | null;
  full: Size;
}
/** The measurements behind the verdict, kept with the photo. */
function listMetrics({ sharp, edges, threads, light, found, full }: Measured) {
  return {
    sharp,
    edges: edges.edges,
    fine: threads?.any ?? 0,
    thread: threads?.thread ?? 0,
    ...light,
    gap: edges.gap,
    share: found?.share ?? 0,
    plain: found?.plain ?? 0,
    same: found?.same ?? 0,
    solid: found?.solid ?? 0,
    pairs: edges.pairs,
    centre: found?.centre ?? 0,
    sides: found?.sides.length ?? 0,
    w: full.w,
    h: full.h,
  };
}

/** The one thing to do, worst first. */
export const findAdvice = (check?: Pick<PhotoCheck, 'results'>) =>
  check?.results.find(result => result.state === 'bad') ??
  check?.results.find(result => result.state === 'warn');

const shrinkTo = (picture: Px, longSide: number) =>
  Math.max(picture.width, picture.height) > longSide ? halvePicture(picture) : picture;

const toShares = ([left, top, right, bottom]: Box, { width, height }: Px): Box => [
  left / width,
  top / height,
  right / width,
  bottom / height,
];

interface Search {
  /** what the search came back with, whether or not it can be trusted; null for a close-up */
  found: Found | null;
  /** the same, but only when it is clearly a garment */
  garment: Found | null;
  isLost: boolean;
  isHidden: boolean;
}

function searchGarment(small: Px, kind: ShotKind): Search {
  if (kind !== 'front' && kind !== 'back') {
    return { found: null, garment: null, isLost: false, isHidden: false };
  }
  const found = findGarment(small);
  const isLost = found.share < 0.008;
  const isBusy = found.plain < 0.5 || (found.plain < 0.85 && found.same < 0.6);
  const isHidden = !isLost && (isBusy || found.solid < 0.26);
  return { found, garment: isLost || isHidden ? null : found, isLost, isHidden };
}

/* ---- sharpness ---- */
/** The garment with a little room round it, else the middle of the picture. */
function boxToMeasure(middle: Px, small: Px, garment: Found | null): Box {
  const { width, height } = middle;
  if (!garment) {
    return [0.12 * width, 0.12 * height, 0.88 * width, 0.88 * height].map(Math.round) as Box;
  }
  const scale = width / small.width;
  const [left, top, right, bottom] = garment.box;
  const grown = [left - 4, top - 4, right + 4, bottom + 4];
  return grown.map(edge => Math.round(edge * scale)) as Box;
}

function sharpestOf(edges: Sharpness, close: Px): number {
  const closeUp = measureSharpness(toGrey(halvePicture(close)), [0, 0, close.width, close.height]);
  return Math.max(edges.sharp, closeUp.sharp);
}

function checkWeave(add: AddResult, threads: { any: number; thread: number }, isDark: boolean) {
  if (threads.any >= WEAVE && threads.thread >= THREAD) {
    add('weave', 'ok', 'The weave shows clearly');
  } else if (!isDark) {
    const tip = 'One hand away, light from the side, hold still.';
    add('weave', 'bad', 'The weave does not show', tip);
  }
}

function checkText(add: AddResult, edges: Sharpness, middle: Px, full: Size, isDark: boolean) {
  const textDensity = (edges.pairs / (middle.width * middle.height)) * 1000;
  const letterGap = (edges.gap * full.w) / middle.width;
  if (edges.sharp < SHARP && textDensity > 0.05) {
    const tip = 'Tap the label on the screen to focus, hold still.';
    add('read', 'bad', 'The text is blurred', tip);
  } else if (textDensity < 1.6) {
    if (!isDark) {
      const tip = 'Fill the picture with the label, text side up.';
      add('read', 'warn', 'No text to read here', tip);
    }
  } else if (letterGap && letterGap < 5) {
    const tip = 'Go closer until the label fills the picture.';
    add('read', 'warn', 'The text is very small', tip);
  } else {
    add('read', 'ok', 'The text is sharp enough to read');
  }
}

function checkSharpness(add: AddResult, edges: Sharpness, isDark: boolean) {
  if (edges.edges < 150) {
    if (!isDark) {
      const tip = 'Look at it yourself, or take it in better light.';
      add('sharp', 'warn', 'Hard to tell if it is sharp', tip);
    }
  } else if (edges.sharp < SHARP) {
    add('sharp', 'bad', 'Blurred', 'Hold still, tap the garment to focus, take it again.');
  } else {
    add('sharp', 'ok', 'Sharp');
  }
}

/* ---- framing ---- */
function checkFrame(add: AddResult, found: Found, search: Search, isDark: boolean) {
  const { isLost, isHidden } = search;
  if (isDark && (isLost || isHidden)) {
    return; // one thing at a time: light first
  }
  const { sides } = found;
  const fillsPicture = found.centre < 0.1 && sides.length > 1;
  if (isLost) {
    const tip = 'Lay it on a plain sheet in a different colour.';
    add('frame', 'warn', 'The garment is hard to find', tip);
  } else if (fillsPicture && found.plain >= 0.5) {
    const tip = 'Step back until there is space all round it.';
    add('frame', 'bad', 'Not all of it is in the picture', tip);
  } else if (isHidden) {
    const tip = 'Lay it on a plain sheet in a different colour, with space all round.';
    add('frame', 'warn', 'Hard to tell from the background', tip);
  } else if (sides.length) {
    const label = sides.length > 1 ? 'Cut off at the edges' : `Cut off at the ${sides[0]}`;
    add('frame', 'bad', label, 'Step back until all of it is in the picture.');
  } else if (found.share < 0.07) {
    const tip = 'Go closer until it nearly fills the picture.';
    add('frame', 'warn', 'Small in the picture', tip);
  } else {
    add('frame', 'ok', 'All of it is in the picture');
  }
}
