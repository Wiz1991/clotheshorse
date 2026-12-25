// What one shop picture shows, measured without a model: one garment by itself on plain ground, or something else.

import sharp from 'sharp';
import { slot } from '../../../shared/logic.ts';
import { type Bounds, boundsOf } from '../../../shared/pose.ts';
import type { GarmentType } from '../../../shared/types.ts';
import { clothDeltaE, lab } from '../capture/colour-space.ts';
import { blobs, countAtEdge } from '../capture/cutout/shapes.ts';
import { rgbaOf } from '../capture/pixels.ts';
import { maskOf } from '../pictures/plain-ground.ts';

export type Lab = [number, number, number];
export interface Look {
  /** surely one garment by itself on plain ground */
  alone: boolean;
  /** share of skin in what is shown */
  skin: number;
  /** its middle colour */
  tint?: Lab;
  /** how much of it has nearly this colour */
  near: (colour: Lab) => number;
  /** why it is not a garment by itself */
  why?: string;
}

/** Width against height that a garment lying flat can have. */
const FORM: Record<string, [least: number, most: number]> = {
  top: [0.55, 1.9],
  mid: [0.55, 1.9],
  outer: [0.45, 1.8],
  bottom: [0.28, 1.35],
  full: [0.28, 1.1],
  shoes: [0.5, 3],
  head: [0.6, 2.2],
  bag: [0.45, 2.2],
};
const ANY_FORM: [number, number] = [0.28, 2.2];
/** More skin than this is a pink or camel garment, not a person. */
const SKIN_COLOURED = 0.75;

/** A small copy of the picture, and what stands out from its ground. */
interface Shape {
  pixels: Buffer;
  mask: Uint8Array;
  width: number;
  height: number;
  /** the box around what stands out */
  box: Bounds;
}

export async function look(picture: Buffer, type?: GarmentType): Promise<Look> {
  const {
    data: pixels,
    width,
    height,
  } = await rgbaOf(
    sharp(picture, { limitInputPixels: 80e6 })
      .rotate()
      .resize({ width: 260, height: 260, fit: 'inside' })
      .toColourspace('srgb'),
  );
  const mask = maskOf(pixels, width, height);
  const box = boundsOf(mask, width, height);
  if (!box) {
    return { alone: false, skin: 0, near: () => 0, why: 'nothing' };
  }
  const shape: Shape = { pixels, mask, width, height, box };
  const { colours, count, skin, skinAtTop } = coloursOf(shape);
  const why = whyNotAlone(shape, { count, skin, skinAtTop }, type);
  return {
    alone: !why,
    skin: why || skin < SKIN_COLOURED ? skin : 0,
    tint: medianColour(colours),
    near: colour =>
      colours.filter(one => clothDeltaE(one, colour) < 9).length / (colours.length || 1),
    ...(why && { why }),
  };
}

interface Measured {
  /** pixels that stand out */
  count: number;
  skin: number;
  skinAtTop: number;
}
function whyNotAlone(shape: Shape, { count, skin, skinAtTop }: Measured, type?: GarmentType) {
  const { mask, width, height, box } = shape;
  const garmentSlot = type && slot({ type });
  const isShoes = garmentSlot === 'shoes';
  if (countAtEdge(mask, width, height) > (width + height) * 0.012) {
    return 'cut off';
  }
  const fill = count / (width * height);
  if (fill < 0.04 || fill > 0.8) {
    return 'size';
  }
  // a pair of shoes is two pieces
  const [largest, second = 0] = blobs(mask, width, height)
    .list.slice(1)
    .map(piece => piece.n)
    .sort((a, b) => b - a);
  if ((largest + (isShoes ? second : 0)) / count < 0.9) {
    return 'several';
  }
  if (skin < SKIN_COLOURED && (skin > 0.012 || skinAtTop > 0.03)) {
    return 'skin';
  }
  if (outlineSymmetry(shape) < (isShoes ? 0.55 : 0.8)) {
    return 'lopsided';
  }
  if (colourAsymmetry(shape) > 0.3) {
    return 'colours';
  }
  const [least, most] = FORM[garmentSlot ?? ''] ?? ANY_FORM;
  const form = box.w / box.h;
  return form < least || form > most ? 'form' : undefined;
}

const colourAt = (pixels: Buffer, i: number) =>
  lab(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]);

export function isSkin(red: number, green: number, blue: number) {
  const cb = 128 - 0.169 * red - 0.331 * green + 0.5 * blue;
  const cr = 128 + 0.5 * red - 0.419 * green - 0.081 * blue;
  return red > 80 && cr > 138 && cr < 172 && cb > 85 && cb < 125 && red - blue > 25;
}

/** A third of the colours in it, and how much of it is skin: in all, and where a head and neck would be. */
function coloursOf({ pixels, mask, width, box }: Shape) {
  const colours: Lab[] = [];
  let count = 0;
  let skin = 0;
  let topCount = 0;
  let topSkin = 0;
  for (let y = box.y; y < box.y + box.h; y++) {
    const isTop = y < box.y + box.h * 0.22;
    for (let x = box.x; x < box.x + box.w; x++) {
      const i = y * width + x;
      if (!mask[i]) {
        continue;
      }
      const skinHere = isSkin(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]) ? 1 : 0;
      count++;
      skin += skinHere;
      if (isTop) {
        topCount++;
        topSkin += skinHere;
      }
      if ((x + y) % 3 === 0) {
        colours.push(colourAt(pixels, i));
      }
    }
  }
  return { colours, count, skin: skin / count, skinAtTop: topSkin / (topCount || 1) };
}

/** The middle of each channel. */
export function medianColour(colours: Lab[]): Lab {
  const middle = (channel: number) => {
    const values = colours.map(colour => colour[channel]).sort((a, b) => a - b);
    return values[values.length >> 1];
  };
  return [middle(0), middle(1), middle(2)];
}

/** How much of the outline is the same in a mirror, from 0 to 1. */
function outlineSymmetry({ mask, width, box }: Shape) {
  let both = 0;
  let either = 0;
  for (let y = box.y; y < box.y + box.h; y++) {
    const rowStart = y * width + box.x;
    for (let x = 0; x < box.w; x++) {
      const left = mask[rowStart + x];
      const right = mask[rowStart + box.w - 1 - x];
      if (left || right) {
        either++;
      }
      if (left && right) {
        both++;
      }
    }
  }
  return both / either;
}

const GRID = 8;
/** One garment has the same colours left and right; a fan of the same jumper in seven colours does not. */
function colourAsymmetry({ pixels, mask, width, box }: Shape) {
  const cells = Array.from({ length: GRID * GRID }, () => ({
    sum: [0, 0, 0] as Lab,
    count: 0,
  }));
  for (let y = box.y; y < box.y + box.h; y++) {
    const row = Math.floor(((y - box.y) * GRID) / box.h);
    for (let x = box.x; x < box.x + box.w; x++) {
      const i = y * width + x;
      if (!mask[i]) {
        continue;
      }
      const cell = cells[row * GRID + Math.floor(((x - box.x) * GRID) / box.w)];
      const colour = colourAt(pixels, i);
      cell.sum[0] += colour[0];
      cell.sum[1] += colour[1];
      cell.sum[2] += colour[2];
      cell.count++;
    }
  }
  const leastCount = ((box.w * box.h) / GRID / GRID) * 0.5;
  const meanOf = ({ sum, count }: (typeof cells)[number]): Lab => [
    sum[0] / count,
    sum[1] / count,
    sum[2] / count,
  ];
  const differences: number[] = [];
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID / 2; column++) {
      const left = cells[row * GRID + column];
      const right = cells[row * GRID + GRID - 1 - column];
      if (left.count >= leastCount && right.count >= leastCount) {
        differences.push(clothDeltaE(meanOf(left), meanOf(right)));
      }
    }
  }
  if (differences.length <= 5) {
    return 0;
  }
  return differences.filter(difference => difference > 11).length / differences.length;
}
