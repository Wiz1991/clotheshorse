// Putting an outfit together by hand: what can be put in, and what is still missing.
import {
  type Avail,
  type Ctx,
  type Outfit,
  pieces,
  score,
  slot,
  upper,
} from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { isDueSoon } from '../planning/plan-words.ts';

export interface Choice {
  item: Item;
  availability: Avail;
}
type CheckAvailability = (item: Item) => Avail;

/** Ready ones first, then those that have to be washed. */
const RANK: Record<Avail['k'], number> = { yes: 0, wash: 1, no: 2 };

/** Put one piece in, and take out what cannot be worn with it. */
export function putIn(outfit: Outfit, item: Item): Outfit {
  const place = slot(item);
  const next = { ...outfit, [place]: item };
  if (place === 'full') {
    delete next.top;
    delete next.bottom;
  }
  if (place === 'top' || place === 'bottom') {
    delete next.full;
  }
  return next;
}

export function takeOut(outfit: Outfit, place: Slot): Outfit {
  const next = { ...outfit };
  delete next[place];
  return next;
}

export function chooseFirstKind(outfit: Outfit): Slot {
  if (outfit.full) {
    return 'full';
  }
  return outfit.mid ? 'mid' : 'top';
}

/** Sports clothes only for sport, home clothes and nightwear never, but always what is in the outfit already. */
export function listCandidates(items: Item[], start: Outfit, context: Ctx): Item[] {
  const startIds = pieces(start).map(piece => piece.id);
  return items.filter(item => {
    if (slot(item) === 'base') {
      return false;
    }
    const isForOccasion = !item.sport || context.occ === 'sporty' || slot(item) === 'shoes';
    return (!item.home && isForOccasion) || startIds.includes(item.id);
  });
}

/** The best match with the rest of the outfit first. */
export function rankChoices(
  items: Item[],
  outfit: Outfit,
  context: Ctx,
  checkAvailability: CheckAvailability,
): Choice[] {
  return items
    .map(item => ({
      item,
      availability: checkAvailability(item),
      score: score(putIn(outfit, item), context),
    }))
    .sort(
      (one, other) =>
        RANK[one.availability.k] - RANK[other.availability.k] || other.score - one.score,
    );
}

/** The piece that is most in the way of wearing it. */
export function findObstacle(items: Item[], checkAvailability: CheckAvailability) {
  const obstacles = items
    .map((item): Choice => ({ item, availability: checkAvailability(item) }))
    .filter(choice => choice.availability.k !== 'yes')
    .sort((one, other) => (one.availability.by ?? 0) - (other.availability.by ?? 0));
  return obstacles.at(0);
}

/** Not there at all, or it has to be washed very soon. */
export const isUrgent = ({ k, by }: Avail, now: number) =>
  k === 'no' || (k === 'wash' && isDueSoon(by!, now));

export const isWhole = (outfit: Outfit) => !!outfit.full || (!!upper(outfit) && !!outfit.bottom);
