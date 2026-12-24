// How good an outfit is for a question. 10 is a fine outfit about which there is nothing to say.
// Each step takes the score so far and returns the new one, because adding in another order rounds differently and can change which of two equal outfits comes first.

import { hsl, isNeutral } from '../clothes/colour.ts';
import { SLOTS } from '../clothes/kinds.ts';
import { clash } from '../colour-harmony.ts';
import { together } from '../stylist/suit.ts';
import type { Item } from '../types.ts';
import { type Ctx, cloFor, styleWanted } from './context.ts';
import { type Outfit, upper } from './outfit.ts';
import { type PieceValue, pieceValue, valuesFor } from './piece-value.ts';

const START = 10;
const CLASH = 1.4;
/** Underwear and socks. */
const ALWAYS_ON = 0.12;

interface Sum {
  score: number;
  warmth: number;
  /** Between the least and the most dressy piece. */
  spread: number;
  loudCount: number;
  patternCount: number;
  isTextured: boolean;
  coloured: Item[];
}
function addUp(outfit: Outfit, context: Ctx, values: Map<Item, PieceValue>): Sum {
  let score = START;
  let warmth = ALWAYS_ON;
  let lowest = Infinity;
  let highest = -Infinity;
  let loudCount = 0;
  let patternCount = 0;
  let isTextured = false;
  const coloured: Item[] = [];
  for (const place of SLOTS) {
    const item = outfit[place];
    if (!item) {
      continue;
    }
    let piece = values.get(item);
    if (!piece) {
      piece = pieceValue(item, context);
      values.set(item, piece);
    }
    score += piece.value;
    warmth += piece.warmth;
    if (piece.isCore) {
      lowest = Math.min(lowest, piece.dressiness);
      highest = Math.max(highest, piece.dressiness);
    }
    if (piece.isColoured) {
      coloured.push(item);
    }
    loudCount += piece.isLoud ? 1 : 0;
    patternCount += piece.isPatterned ? 1 : 0;
    isTextured ||= piece.isChunky;
  }
  return { score, warmth, spread: highest - lowest, loudCount, patternCount, isTextured, coloured };
}

export function score(outfit: Outfit, context: Ctx): number {
  const values = valuesFor(context);
  const sum = addUp(outfit, context, values);
  let score = sum.score;
  if (sum.spread > 1.7) {
    score -= (sum.spread - 1.7) * 1.6;
  }
  score = afterTemperature(score, outfit, sum.warmth, context);
  score = afterRain(score, outfit, context);
  if (outfit.shoes?.type === 'sandal' && context.temp < 18) {
    score -= 3;
  }
  score = afterColours(score, outfit, sum);
  score = afterLayers(score, outfit, context);
  if (sum.patternCount > 1) {
    score -= 1.3;
  }
  if (upper(outfit)?.pattern === 'print' && styleWanted(context).f >= 3.4) {
    score -= 1; // a big print is for casual days
  }
  if (sum.isTextured) {
    score += 0.25;
  }
  if (context.occ === 'street') {
    score += streetValue(outfit);
  }
  if (context.person) {
    score += together(outfit, context.person, context.occ);
  }
  return afterRepeats(score, outfit, values);
}

function afterTemperature(score: number, outfit: Outfit, warmth: number, context: Ctx) {
  const { temp, warm, occ } = context;
  const movingKeepsWarm = occ === 'sporty' ? 0.7 : 1;
  const wanted = cloFor(temp, warm) * movingKeepsWarm;
  if (warmth < wanted) {
    score -= (wanted - warmth) * 4.6;
  } else {
    const canBeOpened = outfit.outer ? 0.2 : 0;
    score -= Math.max(0, warmth - wanted - canBeOpened) * 3.4;
  }
  if (temp < 13 && !outfit.outer) {
    score -= 1.4;
  }
  if (temp > 19 && outfit.outer) {
    score -= 2;
  }
  return score;
}

function afterRain(score: number, { outer, shoes }: Outfit, context: Ctx) {
  if (!context.rain) {
    // a rain jacket is for rain, when something else keeps as warm
    return outer?.type === 'shell' && context.occ !== 'sporty' ? score - 0.9 : score;
  }
  if (outer?.rain) {
    score += 1;
  } else if (outer) {
    score -= 0.5;
  }
  if (shoes && ['loafer', 'heel', 'sandal'].includes(shoes.type)) {
    score -= 1.6;
  }
  if (shoes?.type === 'boot' || shoes?.rain) {
    score += 0.4;
  }
  return score;
}

function afterColours(score: number, outfit: Outfit, sum: Sum) {
  if (sum.loudCount === 1) {
    score += 0.35;
  } else if (sum.loudCount > 1) {
    score += -0.35 * (sum.loudCount - 1);
  }
  score -= clashIn(sum.coloured) * CLASH;
  const above = outfit.mid ?? outfit.top;
  const { bottom } = outfit;
  if (!above || !bottom) {
    return score;
  }
  const [aboveLight, bottomLight] = [hsl(above.hex).l, hsl(bottom.hex).l];
  const contrast = Math.abs(aboveLight - bottomLight);
  const isAllBlack = aboveLight < 0.16 && bottomLight < 0.16;
  if (contrast < 0.07 && !isAllBlack) {
    score -= isNearMiss(above.hex, bottom.hex) ? 0.9 : 0.3;
  }
  if (above.texture === 'denim' && bottom.type === 'jeans' && contrast < 0.25) {
    score -= 1;
  }
  return score + Math.min(0.5, contrast);
}
/** All pairs of pieces that fight, the worst of them in full and the others at half. */
function clashIn(worn: Item[]): number {
  let sum = 0;
  let worst = 0;
  for (let one = 0; one < worn.length; one++) {
    for (let other = one + 1; other < worn.length; other++) {
      const value = clash(worn[one], worn[other]);
      sum += value;
      worst = Math.max(worst, value);
    }
  }
  return worst + (sum - worst) / 2;
}
/** Nearly the same colour, which looks like a suit that does not match. Olive under burgundy is as dark, but no mistake. */
const isNearMiss = (one: string, other: string) => {
  const distance = Math.abs(hsl(one).h - hsl(other).h);
  return (isNeutral(one) && isNeutral(other)) || Math.min(distance, 360 - distance) < 30;
};

/** What goes under and over what. */
function afterLayers(score: number, { outer, mid, top, bottom }: Outfit, context: Ctx) {
  if (mid && top) {
    if (mid.type === 'knit' && top.type === 'roll') {
      score -= 2.4;
    }
    if (mid.type === 'hoodie' && !['tee', 'polo'].includes(top.type)) {
      score -= 1.2;
    }
    if (top.type === 'tee' && styleWanted(context).f > 3.4) {
      score -= 0.5;
    }
    if (top.type === 'polo' && mid.type === 'knit') {
      score -= 0.4;
    }
  }
  if (outer && mid?.type === 'blazer' && outer.type !== 'coat') {
    score -= 0.8;
  }
  if (bottom?.type === 'sweats' && mid?.type === 'blazer') {
    score -= 3;
  }
  return score;
}

const STREET_LAYERS: Partial<Record<Item['type'], number>> = {
  hoodie: 0.7,
  overshirt: 0.4,
  knit: -0.3,
};
export const isWideLeg = (bottom?: Item) =>
  bottom?.art?.cut === 'wide' || (bottom?.fit?.hem ?? 0) > 23;
/** What makes an outfit streetwear rather than merely casual: a hoodie or a print, trainers, something wide, layers that hang open. */
function streetValue({ outer, mid, top, bottom, shoes }: Outfit) {
  let legs = 0;
  if (isWideLeg(bottom)) {
    legs = 0.5;
  } else if (bottom?.type === 'trousers') {
    legs = -0.6;
  }
  return (
    ((mid && STREET_LAYERS[mid.type]) ?? 0) +
    (top?.pattern === 'print' ? 0.7 : 0) +
    (shoes?.type === 'sneaker' ? 0.5 : 0) +
    legs +
    (outer?.type === 'coat' ? -0.3 : 0)
  );
}

/** Not the same outfit within two weeks, not the same visible top within three days. */
function afterRepeats(score: number, outfit: Outfit, values: Map<Item, PieceValue>) {
  const main = upper(outfit);
  for (const { daysAgo, ids } of main ? values.get(main)!.worn : []) {
    if (daysAgo < 3) {
      score -= 0.8;
    }
    if (outfit.bottom && ids.includes(outfit.bottom.id)) {
      score -= 0.9;
    }
  }
  return score;
}
