// Is there enough light, is it too much, and what colour is it?
import type { Found } from './garment-finder.ts';
import type { Px } from './pixels.ts';
import type { AddResult, ShotKind } from './shot.ts';

export interface Light {
  mean: number;
  /** how light the lightest twentieth of the picture is */
  top: number;
  /** how much of the garment is burnt out to white */
  glare: number;
  /** how light the lightest tenth of the garment is */
  cloth: number;
}

/** Brightness of the whole picture and of the garment, or of the middle of the picture when no garment was found. */
export function measureLight({ data, width, height }: Px, garment: Found | null): Light {
  const whole = new Uint32Array(256);
  const own = new Uint32Array(256);
  let sum = 0;
  let ownCount = 0;
  let burnt = 0;
  const isMiddle = (x: number, y: number) =>
    x > width * 0.15 && x < width * 0.85 && y > height * 0.15 && y < height * 0.85;
  for (let index = 0; index < width * height; index++) {
    const red = data[index * 4];
    const green = data[index * 4 + 1];
    const blue = data[index * 4 + 2];
    const brightness = Math.round(0.299 * red + 0.587 * green + 0.114 * blue);
    whole[brightness]++;
    sum += brightness;
    const isOwn = garment
      ? garment.mask[index]
      : isMiddle(index % width, Math.trunc(index / width));
    if (isOwn) {
      own[brightness]++;
      ownCount++;
      burnt += Number(isBurnt(red, green, blue));
    }
  }
  const count = width * height;
  return {
    mean: sum / count,
    top: findPercentile(whole, count, 0.95),
    glare: burnt / Math.max(1, ownCount),
    cloth: findPercentile(own, ownCount, 0.9),
  };
}

/** One channel at its limit and the middle one nearly there. */
function isBurnt(red: number, green: number, blue: number): boolean {
  const highest = Math.max(red, green, blue);
  const middle = red + green + blue - highest - Math.min(red, green, blue);
  return highest >= 253 && middle >= 238;
}

function findPercentile(histogram: Uint32Array, total: number, share: number): number {
  let count = 0;
  for (let level = 0; level < 256; level++) {
    count += histogram[level];
    if (count >= total * share) {
      return level;
    }
  }
  return 255;
}

/** Black cloth can fill a good close-up, so less is asked of one. */
export const isTooDark = ({ top, mean }: Light, kind: ShotKind) =>
  kind === 'texture' ? top < 46 : top < 72 || (top < 105 && mean < 40);
const isABitDark = ({ top, mean }: Light, kind: ShotKind) =>
  kind === 'texture' ? top < 60 : top < 118 && mean < 72;

export function checkLight(add: AddResult, light: Light, kind: ShotKind, hasGarment: boolean) {
  const isWhole = kind === 'front' || kind === 'back';
  if (isTooDark(light, kind)) {
    add('light', 'bad', 'Too dark', 'Move next to a window or turn the lights on.');
  } else if (light.glare > (isWhole ? 0.08 : 0.3)) {
    const tip = 'Move out of direct sun and turn the flash off.';
    add('light', 'bad', 'Too bright, the detail is gone', tip);
  } else if (isABitDark(light, kind)) {
    add('light', 'warn', 'A bit dark', 'More light shows the true colour.');
  } else if (hasGarment && light.cloth < 26) {
    add('light', 'warn', 'The dark cloth shows no detail', 'Put it nearer to a window.');
  } else if (light.glare > (isWhole ? 0.03 : 0.15) && kind !== 'label') {
    const tip = 'A step away from the window keeps the pale parts.';
    add('light', 'warn', 'A bit bright', tip);
  } else {
    add('light', 'ok', 'Light is good');
  }
}

/** The colour of the light can only be judged on something that ought to be white or grey. */
export function checkCast(add: AddResult, { bg: [lightness, a, b] }: Found) {
  if (lightness <= 60) {
    return;
  }
  if (Math.hypot(a, b) <= 12) {
    add('cast', 'ok', 'Colours look true');
    return;
  }
  const tip =
    'Daylight with the lamps off gives the true colour. Fine if the sheet has that colour itself.';
  add('cast', 'warn', nameCast(a, b), tip);
}

function nameCast(a: number, b: number): string {
  if (Math.abs(a) > Math.abs(b)) {
    return a > 0 ? 'Pinkish light' : 'Greenish light';
  }
  return b > 0 ? 'Yellowish light' : 'Bluish light';
}
