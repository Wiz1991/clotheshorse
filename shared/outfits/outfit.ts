// An outfit: one piece for each place on the body.
import { SLOTS, slot } from '../clothes/kinds.ts';
import { cap, shortName } from '../clothes/names.ts';
import { DAY } from '../time.ts';
import type { Item, Outing, Slot, State, Wearing } from '../types.ts';

export type Outfit = Partial<Record<Slot, Item>>;
export interface Scored {
  score: number;
  o: Outfit;
  ids: string[];
}

export const pieces = (outfit: Outfit) =>
  SLOTS.map(place => outfit[place]).filter((item): item is Item => !!item);
export const idsOf = (outfit: Outfit) => pieces(outfit).map(item => item.id);
/** The piece on the upper body that one sees when the coat is off. */
export const upper = (outfit: Outfit) => outfit.mid ?? outfit.full ?? outfit.top;
/** What one sees of an outfit first. Two with the same look count as the same outfit. */
export const look = (outfit: Outfit) => [upper(outfit)?.id, outfit.bottom?.id].join();
export const outfitOf = (items: Item[]): Outfit =>
  Object.fromEntries(items.map(item => [slot(item), item]));
/** The same from ids. What is no longer there is left out. */
export const outfitFromIds = (ids: string[], items: Item[]): Outfit =>
  outfitOf(
    ids.map(id => items.find(item => item.id === id)).filter((item): item is Item => !!item),
  );

/** Whether a piece comes off when another goes on: one of the same place, or a dress for a top and trousers and the other way round. A scarf and a beanie go together, two scarves do not. */
export function makesWay(worn: Item, added: Item): boolean {
  const [from, to] = [slot(worn), slot(added)];
  if (from === to) {
    return from !== 'extra' || worn.type === added.type;
  }
  const isHalf = (place: Slot) => place === 'top' || place === 'bottom';
  return (from === 'full' && isHalf(to)) || (to === 'full' && isHalf(from));
}

/** The pieces that are on, with `next` in the place of `current`. Without `next` it only comes off, without `current` one is added. */
export function exchange(worn: Item[], current: Item | undefined, next: Item | undefined): Item[] {
  const at = worn.findIndex(item => item.id === current?.id);
  const isKept = (item: Item) =>
    item.id !== current?.id && item.id !== next?.id && !(next && makesWay(item, next));
  const before = worn.slice(0, at < 0 ? undefined : at).filter(isKept);
  const after = at < 0 ? [] : worn.slice(at + 1).filter(isKept);
  return [...before, ...(next ? [next] : []), ...after];
}

export const wearingOf = (day: Outing[]): Wearing | null => {
  const outing = day.findLast(one => !one.end && !one.home);
  return outing
    ? {
        ids: outing.ids,
        since: outing.at,
        occ: outing.occ,
        ...(outing.planId && { planId: outing.planId }),
      }
    : null;
};

/** Passed over on two days of the last 30: not offered until 30 days after the last time. */
export const resting = (state: Pick<State, 'skips' | 'now'>) => {
  const passedOver = new Set(
    Object.entries(state.skips ?? {})
      .filter(([, times]) => {
        const [previous, last] = times.slice(-2);
        return last !== undefined && last - previous < 30 * DAY && state.now - last < 30 * DAY;
      })
      .map(([seen]) => seen),
  );
  return (outfit: Outfit) => passedOver.has(look(outfit));
};

export const outfitName = (outfit: Outfit) => {
  const main = upper(outfit);
  if (!main) {
    return 'Outfit';
  }
  const second = outfit.bottom ?? outfit.outer;
  return cap(shortName(main)) + (second ? ` with ${shortName(second)}` : '');
};
