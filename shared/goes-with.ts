// What one piece is worn with: outfits that were really worn first, then new ones. Pure functions, no I/O.
import {
  type Ctx,
  ctxOf,
  OCC,
  type Outfit,
  outfits,
  pieces,
  slot,
  stylesOf,
  upper,
  where,
} from './logic.ts';
import type { Item, Occasion, Slot, State } from './types.ts';

export interface Match {
  outfit: Outfit;
  ids: string[];
  style: Occasion;
  /** How often it was worn in the days the log covers. 0 is a new idea. */
  timesWorn: number;
  /** The pieces that are not clean now. */
  inLaundry: string[];
}

const MOST_WORN = 2;
/** Each piece that was already shown makes the next outfit with it this much less likely. */
const SHOWN_BEFORE = 0.9;
const CHOICES_PER_STYLE = 12;
/** An outfit this much worse than the best one is left out: fewer good ones beat four of any kind. */
const WORST_GAP = 3;
const CORE: Slot[] = ['mid', 'top', 'full', 'bottom', 'shoes'];

const isInLaundry = (item: Item, state: State) => {
  const place = where(item, state.now, state.settings).k;
  return place === 'basket' || place === 'washing' || place === 'drying';
};
const describe = (outfit: Outfit, style: Occasion, timesWorn: number, state: State): Match => {
  const worn = pieces(outfit);
  return {
    outfit,
    ids: worn.map(item => item.id),
    style,
    timesWorn,
    inLaundry: worn.filter(item => isInLaundry(item, state)).map(item => item.id),
  };
};

/** Coat, hat and scarf change with the weather, so they do not make it another outfit. */
const lookKey = (outfit: Outfit) => CORE.map(place => outfit[place]?.id ?? '').join();

/** An outfit from the log, or nothing when a piece is gone or there is too little left to call it one. */
function outfitFrom(ids: string[], items: Map<string, Item>): Outfit | null {
  const outfit: Outfit = {};
  for (const id of ids) {
    const item = items.get(id);
    if (!item) {
      return null;
    }
    outfit[slot(item)] ??= item;
  }
  return outfit.full || (outfit.top && outfit.bottom) || (outfit.mid && outfit.bottom)
    ? outfit
    : null;
}

/** What was really worn with it, most often first and then latest first. */
function wornWith(state: State, item: Item, items: Map<string, Item>): Match[] {
  const looks = new Map<string, { outfit: Outfit; style: Occasion; times: number; last: number }>();
  for (const entry of state.log) {
    if (!entry.ids.includes(item.id) || entry.like === -1) {
      continue;
    }
    const outfit = outfitFrom(entry.ids, items);
    // two shirts in one entry: only one of them has a place in the outfit
    if (!outfit || outfit[slot(item)] !== item) {
      continue;
    }
    const key = lookKey(outfit);
    const known = looks.get(key);
    if (!known) {
      looks.set(key, { outfit, style: entry.occ, times: 1, last: entry.at });
      continue;
    }
    known.times++;
    if (entry.at > known.last) {
      Object.assign(known, { outfit, style: entry.occ, last: entry.at });
    }
  }
  return [...looks.values()]
    .sort((one, other) => other.times - one.times || other.last - one.last)
    .slice(0, MOST_WORN)
    .map(look => describe(look.outfit, look.style, look.times, state));
}

/** The weather it is made for. What is outside today does not matter here. */
function weatherFor(item: Item): number {
  if (slot(item) === 'outer' || ['beanie', 'scarf', 'gloves'].includes(item.type)) {
    return 8;
  }
  return ['shorts', 'sandal', 'swimwear'].includes(item.type) ? 24 : 16;
}

interface Choice {
  outfit: Outfit;
  style: Occasion;
  score: number;
}
/** The best outfits for each style the piece belongs to. */
function newChoices(state: State, item: Item, items: Item[]): Choice[] {
  const place = slot(item);
  return stylesOf(item).flatMap(style => {
    const context: Ctx = {
      ...ctxOf(state, style),
      temp: weatherFor(item),
      rain: false,
      log: undefined,
    };
    // a coat, a hat or a scarf is only shown with itself
    const lock = {
      ...(place !== 'outer' && { outer: null }),
      ...(place !== 'extra' && { extra: null }),
      [place]: item,
    };
    return outfits(items, context, { n: CHOICES_PER_STYLE, lock }).map(choice => ({
      outfit: choice.o,
      style,
      score: choice.score,
    }));
  });
}

/** New outfits, one after the other, each as different as possible from those already there. */
function newWith(state: State, item: Item, items: Item[], had: Match[], limit: number): Match[] {
  const choices = newChoices(state, item, items);
  const best = Math.max(...choices.map(choice => choice.score));
  const isGood = (choice: Choice) => choice.score > best - WORST_GAP;
  const shown = new Map<string, number>();
  const styles = new Map<Occasion, number>();
  const looks = new Set<string>();
  const remember = (outfit: Outfit, style: Occasion) => {
    looks.add(lookKey(outfit));
    styles.set(style, (styles.get(style) ?? 0) + 1);
    for (const piece of pieces(outfit)) {
      shown.set(piece.id, (shown.get(piece.id) ?? 0) + 1);
    }
  };
  for (const match of had) {
    remember(match.outfit, match.style);
  }

  const worth = ({ outfit, style, score }: Choice) => {
    const others = pieces(outfit).filter(piece => piece !== item);
    const repeats = others.reduce((sum, piece) => sum + (shown.get(piece.id) ?? 0), 0);
    return score - (repeats + (styles.get(style) ?? 0)) * SHOWN_BEFORE;
  };
  const found: Match[] = [];
  let left = choices.filter(isGood);
  while (found.length < limit) {
    left = left.filter(choice => !looks.has(lookKey(choice.outfit)));
    if (!left.length) {
      break;
    }
    const next = left.reduce((top, choice) => (worth(choice) > worth(top) ? choice : top));
    found.push(describe(next.outfit, next.style, 0, state));
    remember(next.outfit, next.style);
  }
  return found;
}

/** Up to `limit` outfits with this piece: what was worn with it first, then new ones. */
export function goesWith(state: State, item: Item, limit = 4): Match[] {
  if (item.home || slot(item) === 'base') {
    return [];
  }
  const items = state.items.filter(other => other.status !== 'away' || other.id === item.id);
  const worn = wornWith(state, item, new Map(items.map(other => [other.id, other])));
  return [...worn, ...newWith(state, item, items, worn, limit - worn.length)];
}

/** "White shirt with grey trousers, smart casual": how a screen reader names one. */
export const matchLabel = (match: Match) => {
  const names = [upper(match.outfit), match.outfit.bottom, match.outfit.shoes]
    .filter((item): item is Item => !!item)
    .map(item => item.name);
  return `${names.join(', ')}, ${OCC[match.style].label.toLowerCase()}`;
};
