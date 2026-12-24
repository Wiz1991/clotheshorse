// Which colours fight when they are worn together. Pure functions, no I/O.
import { hsl, isNeutral } from './clothes/colour.ts';
import type { Item } from './types.ts';

/** From here on a colour shouts: a red beanie does, a burgundy jumper does not. */
const STRONG_SATURATION = 0.5;
const STRONG_LIGHTNESS = 0.36;
/** Hues closer than this read as shades of one colour. */
const SAME_FAMILY = 32;
/** Hues further apart than this are opposites, which people wear on purpose. */
const OPPOSITE = 150;

const isStrong = (hex: string) => {
  const { s, l } = hsl(hex);
  return s >= STRONG_SATURATION && l >= STRONG_LIGHTNESS && l <= 0.8;
};
const hueDistance = (one: string, other: string) => {
  const distance = Math.abs(hsl(one).h - hsl(other).h);
  return Math.min(distance, 360 - distance);
};

/** 0 when two colours are at peace, up to 1 when they fight. Neutrals go with everything, and muted colours go with each other. */
export function clashOf(one: string, other: string): number {
  if (isNeutral(one) || isNeutral(other)) {
    return 0;
  }
  const distance = hueDistance(one, other);
  const strongCount = Number(isStrong(one)) + Number(isStrong(other));
  if (distance < SAME_FAMILY) {
    return strongCount === 1 ? 0.35 : 0; // bright red on burgundy looks like a mistake, two muted reds do not
  }
  const weight = [0.15, 0.6, 1][strongCount];
  return distance > OPPOSITE ? weight * 0.6 : weight;
}

const coloursOf = new WeakMap<Item, string[]>();
/** The colours that can be seen on a piece, its main one first. Neutrals are left out, because they never clash. */
export function visibleColours(item: Item): string[] {
  let colours = coloursOf.get(item);
  if (!colours) {
    const all = [item.hex, item.art?.color2, item.art?.accent];
    colours = [...new Set(all.filter((hex): hex is string => !!hex && !isNeutral(hex)))];
    coloursOf.set(item, colours);
  }
  return colours;
}

/** How much two pieces fight. A second colour, such as a stripe or a sole, counts half. */
function clashBetween(one: Item, other: Item): number {
  let worst = 0;
  for (const mine of visibleColours(one)) {
    for (const theirs of visibleColours(other)) {
      const isMain = mine === one.hex && theirs === other.hex;
      worst = Math.max(worst, clashOf(mine, theirs) * (isMain ? 1 : 0.5));
    }
  }
  return worst;
}

const clashes = new WeakMap<Item, WeakMap<Item, number>>();
/** The same, remembered: one question about outfits asks this a hundred thousand times. */
export function clash(one: Item, other: Item): number {
  let known = clashes.get(one);
  if (!known) {
    clashes.set(one, (known = new WeakMap()));
  }
  let value = known.get(other);
  if (value === undefined) {
    known.set(other, (value = clashBetween(one, other)));
  }
  return value;
}
