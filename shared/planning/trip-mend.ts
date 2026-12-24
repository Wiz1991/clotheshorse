// Puts right an outfit that somebody chose for a day of a trip. What is right stays as it was chosen.
import { SLOTS, slot } from '../clothes/kinds.ts';
import type { Lock } from '../outfits/candidates.ts';
import type { Ctx } from '../outfits/context.ts';
import { type Outfit, pieces, upper } from '../outfits/outfit.ts';
import type { Item, Slot } from '../types.ts';
import type { Suitcase } from './packing.ts';
import { bestFor, isFresh, isWet } from './trip-day.ts';
import { staysAtHome } from './trip-rules.ts';

/** What was changed in outfits that somebody chose for a trip. worn: it needed a wash by then; wet: still drying; away: not at home or not clean in time; left: it was to stay at home; bare: something was missing. Without `to` there was nothing else. */
export interface Fix {
  d: number;
  why: 'worn' | 'wet' | 'away' | 'left' | 'bare';
  item?: Item;
  to?: Item;
}
type Why = Exclude<Fix['why'], 'bare'>;

function whatIsWrong(suitcase: Suitcase, item: Item, day: number): Why | null {
  if (staysAtHome(item, suitcase.leftOut)) {
    return 'left';
  }
  if (suitcase.avail.get(item.id)!.k === 'no') {
    return 'away';
  }
  if (isWet(suitcase, item, day)) {
    return 'wet';
  }
  return isFresh(suitcase, item, day) ? null : 'worn';
}
/** What every outfit needs and this one has not. */
const bareSlots = (outfit: Outfit) =>
  (['top', 'bottom', 'shoes'] as Slot[]).filter(
    place => !outfit[place] && !(outfit.full && place !== 'shoes'),
  );

/** Everything that was right is kept. What is wrong or missing stays open for something else. */
function lockRight(outfit: Outfit, open: Set<Slot>): Lock {
  const lock: Lock = {};
  for (const place of SLOTS) {
    if (!open.has(place)) {
      lock[place] = outfit[place] ?? null;
    }
  }
  if (open.has('full')) {
    // a top with something under it may take the place of a dress
    delete lock.top;
    delete lock.bottom;
  } else if (outfit.full) {
    lock.top = null;
    lock.bottom = null;
  } else if (!outfit.top && !outfit.bottom) {
    delete lock.full;
  }
  return lock;
}

export function mendOutfit(
  suitcase: Suitcase,
  day: number,
  context: Ctx,
  chosen: Outfit,
  fixes: Fix[],
): Outfit | null {
  const wrong = pieces(chosen).flatMap(item => {
    const why = whatIsWrong(suitcase, item, day);
    return why ? [{ item, why }] : [];
  });
  const missing = bareSlots(chosen);
  if (context.temp < 10 && !chosen.outer) {
    missing.push('outer');
  }
  if (!wrong.length && !missing.length) {
    return chosen;
  }
  const open = new Set([...wrong.map(({ item }) => slot(item)), ...missing]);
  const mended = bestFor(suitcase, day, context, lockRight(chosen, open))?.o;
  if (!mended) {
    return withoutWrong(chosen, wrong, day, fixes);
  }
  for (const { item, why } of wrong) {
    const to = mended[slot(item)] ?? (slot(item) === 'full' ? upper(mended) : undefined);
    if (to?.id !== item.id) {
      fixes.push({ d: day, why, item, ...(to && { to }) });
    }
  }
  for (const place of missing) {
    if (mended[place]) {
      fixes.push({ d: day, why: 'bare', to: mended[place] });
    }
  }
  return mended;
}
/** Nothing else is left. What only needs a wash is worn all the same, the rest is taken out. */
function withoutWrong(
  chosen: Outfit,
  wrong: { item: Item; why: Why }[],
  day: number,
  fixes: Fix[],
): Outfit | null {
  const rest = { ...chosen };
  for (const { item, why } of wrong) {
    if (why !== 'worn') {
      delete rest[slot(item)];
      fixes.push({ d: day, why, item });
    }
  }
  return upper(rest) ? rest : null;
}
