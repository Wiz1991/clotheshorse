// The pieces worth trying for a question, and every way to combine them.
import { warmth } from '../clothes/cloth.ts';
import { slot } from '../clothes/kinds.ts';
import type { Avail } from '../laundry/where.ts';
import { suit } from '../stylist/suit.ts';
import type { Item, Slot } from '../types.ts';
import { type Ctx, cloFor } from './context.ts';
import type { Outfit } from './outfit.ts';
import { dressinessValue, likedValue, recencyValue } from './piece-value.ts';
import { forOcc, isDressedFor } from './style-match.ts';

/** Pieces that have to be in the outfit. `null`: nothing in that place. */
export type Lock = Partial<Record<Slot, Item | null>>;
export interface Opts {
  usable?: (item: Item) => boolean;
  lock?: Lock;
  n?: number;
  ban?: (outfit: Outfit) => boolean;
  /** when more is known than the state of today, see availFor */
  avail?: (item: Item) => Avail;
}

/** More than this many of a kind are never tried. */
const MOST: [Slot, number][] = [
  ['outer', 5],
  ['mid', 12],
  ['top', 14],
  ['full', 8],
  ['bottom', 12],
  ['shoes', 6],
];

const isSmart = (item: Item) => isDressedFor(item, 'smart', 1.6) && item.type !== 'jeans';

export type Candidates = Record<Slot, Item[]>;
export function candidatesFor(
  items: Item[],
  context: Ctx,
  isUsable: (item: Item) => boolean,
  lock: Lock,
): Candidates {
  const candidates: Candidates = {
    outer: [],
    mid: [],
    top: [],
    full: [],
    bottom: [],
    shoes: [],
    extra: [],
    base: [],
  };
  // jeans to a wedding only when there is nothing better, clean or not
  const hasSmart = new Set(
    context.occ === 'smart'
      ? items.filter(item => forOcc(item, 'smart') && isSmart(item)).map(slot)
      : [],
  );
  for (const item of items) {
    if (!forOcc(item, context.occ) || !isUsable(item)) {
      continue;
    }
    if (hasSmart.has(slot(item)) ? isSmart(item) : isDressedFor(item, context.occ, 2)) {
      candidates[slot(item)].push(item);
    }
  }
  for (const [place, most] of MOST) {
    if (candidates[place].length > most) {
      candidates[place] = mostPromising(candidates[place], context).slice(0, most);
    }
  }
  for (const [place, item] of Object.entries(lock) as [Slot, Item | null | undefined][]) {
    if (item !== undefined) {
      candidates[place] = item ? [item] : [];
    }
  }
  return candidates;
}
function mostPromising(items: Item[], context: Ctx) {
  const promise = new Map(items.map(item => [item.id, promiseOf(item, context)]));
  return items.sort((one, other) => promise.get(other.id)! - promise.get(one.id)!);
}
/** A guess at what a piece is worth, without the rest of the outfit. */
function promiseOf(item: Item, context: Ctx) {
  const warmthWanted = Math.max(0, cloFor(context.temp, context.warm) - 0.75);
  return (
    dressinessValue(item, context) +
    recencyValue(item, context) * 1.5 +
    likedValue(item, context) +
    (context.person ? suit(item, context.person) : 0) +
    (context.packed?.has(item.id) ? 1.2 : 0) +
    (context.rain && item.rain ? 1 : 0) -
    (slot(item) === 'outer' ? Math.abs(warmth(item) - warmthWanted) * 2 : 0)
  );
}

/** What can stand in each place. `null` or `undefined`: going without is a choice too. */
export interface Choices {
  separates: [tops: Item[], bottoms: Item[]];
  fulls: Item[];
  shoes: (Item | undefined)[];
  mids: (Item | null)[];
  outers: (Item | null)[];
}
export function forEachCombination(choices: Choices, visit: (outfit: Outfit) => void) {
  const { shoes, mids, outers } = choices;
  const [tops, bottoms] = choices.separates;
  const bases: Outfit[] = [
    ...tops.flatMap(top => bottoms.map(bottom => ({ top, bottom }))),
    ...choices.fulls.map(full => ({ full })),
  ];
  for (const base of bases) {
    for (const pair of shoes) {
      for (const mid of mids) {
        for (const outer of outers) {
          const outfit = { ...base };
          if (pair) {
            outfit.shoes = pair;
          }
          if (mid) {
            outfit.mid = mid;
          }
          if (outer) {
            outfit.outer = outer;
          }
          visit(outfit);
        }
      }
    }
  }
}
