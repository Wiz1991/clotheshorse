// Does each garment still have its own colour in the try-on? Lightness counts little: the light of the room falls on it there.
import sharp from 'sharp';
import { slot } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { type Lab, palette, toLab } from '../capture/colour.ts';
import { maskOf } from './fidelity/plain-ground.ts';
import type { Check } from './fidelity.ts';

interface Pixels {
  data: Buffer;
  width: number;
  height: number;
  lab: Float32Array;
}
export interface WornGarment {
  /** as in "the brown overshirt" */
  name: string;
  /** a picture with only this garment in it */
  picture: Buffer;
}

export const COLOUR_CHECK = 'Colour';
const HEIGHT = 320;
/** The room may make cloth this much lighter or darker, in Lab. What goes beyond it counts, or black would pass for white. */
const ROOM_LIGHT = 20;
const LIGHTNESS_WEIGHT = 0.6;
/** A pixel that moved this far is taken to be new clothing. */
const CHANGED = 9;
/** Below this share of the photo there is too little new clothing to say anything. */
const LEAST_CHANGED = 0.02;
/** Each garment must be found on at least this share of the new clothing. */
const LEAST_SHARE = 0.1;
const SAME_CLOTH = 12;
/** In 24 real try-ons by seven picture models the right colour stayed below 7 and other colours began at 8. Pale neighbours, such as cream and light grey, are too close to tell apart. */
const FARTHEST = 7.5;

async function readPixels(picture: Buffer, width?: number): Promise<Pixels> {
  const { data, info } = await sharp(picture)
    .rotate()
    .resize({ height: HEIGHT, ...(width && { width, fit: 'fill' as const }) })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height } = info;
  return { data, width: w, height, lab: toLab(data, w * height, 4) };
}

const colourAt = ({ lab }: Pixels, pixel: number): Lab => [
  lab[pixel * 3],
  lab[pixel * 3 + 1],
  lab[pixel * 3 + 2],
];

function distance(one: Lab, other: Lab) {
  const lightness = Math.max(0, Math.abs(one[0] - other[0]) - ROOM_LIGHT) * LIGHTNESS_WEIGHT;
  return Math.hypot(lightness, one[1] - other[1], one[2] - other[2]);
}

const UPPER = ['base', 'full', 'top', 'mid', 'outer'];

/** The garments that show enough of themselves to be measured: the outermost layer, and a bottom that no coat hangs over. */
export function inPlainSight(items: Item[]): Item[] {
  const upper = items
    .filter(item => UPPER.includes(slot(item)))
    .sort((a, b) => UPPER.indexOf(slot(b)) - UPPER.indexOf(slot(a)));
  const bottoms = items.filter(item => slot(item) === 'bottom');
  const coat = items.some(item => item.type === 'coat');
  return [...upper.slice(0, 1), ...(coat ? [] : bottoms)];
}

/** The colour that covers most of the garment. */
export async function clothColour(picture: Buffer): Promise<Lab | null> {
  const { data, width, height, lab } = await readPixels(picture);
  const mask = maskOf(data, width, height);
  return palette(lab, pixel => !!mask[pixel], SAME_CLOTH, 1)[0]?.lab ?? null;
}

/** The colours of everything in the result that was not in the photo before. */
async function newClothing(before: Buffer, after: Buffer): Promise<Lab[]> {
  const old = await readPixels(before);
  const result = await readPixels(after, old.width);
  const changed: Lab[] = [];
  for (let pixel = 0; pixel < old.width * old.height; pixel++) {
    const colour = colourAt(result, pixel);
    if (distance(colourAt(old, pixel), colour) > CHANGED) {
      changed.push(colour);
    }
  }
  return changed.length < old.width * old.height * LEAST_CHANGED ? [] : changed;
}

/** How far a garment's colour is from the part of the new clothing that comes closest to it. */
function distanceTo(clothing: Lab[], wanted: Lab) {
  const distances = clothing.map(colour => distance(colour, wanted)).sort((a, b) => a - b);
  return distances[Math.floor(distances.length * LEAST_SHARE)];
}

/** Null when it cannot be said, for instance because the new clothes look like the old ones. */
export async function checkWornColours(
  before: Buffer,
  after: Buffer,
  garments: WornGarment[],
): Promise<Check | null> {
  const clothing = garments.length ? await newClothing(before, after) : [];
  if (!clothing.length) {
    return null;
  }

  const wrong: string[] = [];
  for (const { name, picture } of garments) {
    const wanted = await clothColour(picture);
    if (wanted && distanceTo(clothing, wanted) > FARTHEST) {
      wrong.push(name);
    }
  }
  return {
    name: COLOUR_CHECK,
    ok: !wrong.length,
    ...(wrong.length && { note: `The colour of the ${wrong.join(' and the ')} is off.` }),
  };
}
