// One garment at a time: how often it was worn, and where it goes afterwards.
import { stainOf, withStain } from '../laundry/stains.ts';
import { after, slot, wday, where } from '../logic.ts';
import type { Did, Item, Outing } from '../types.ts';
import type { DayStore } from './day-store.ts';

/** How many of the pieces to wear again are remembered. */
const MOST_AGAIN = 20;

/** The way to the server takes a moment, which is no time in between. */
const ON_ITS_WAY = 5000;
export const isLater = (time: number, now: number) => time > now + ON_ITS_WAY;

export type Pieces = ReturnType<typeof piecesOf>;

export function piecesOf(store: DayStore) {
  const isFresh = (item: Item) => where(item, store.now(), store.settings()).fresh;
  /** A washed item becomes clean for good: counters reset, no stain, nothing left to compute from the clock. */
  const settle = (item: Item): Item =>
    isFresh(item)
      ? {
          ...item,
          status: 'ready',
          wears: 0,
          washAt: undefined,
          load: undefined,
          tags: withStain(item.tags),
        }
      : item;
  const save = (item: Item) =>
    store.put('item', { ...item, updated: Math.max(item.updated ?? 0, store.now()) });
  // both happen when a change waited for a connection
  /** Somebody has put it in a wash after this was done, so it is not dirty any more. */
  const isWashedSince = (item: Item) =>
    item.status === 'washing' && isLater(item.washAt ?? 0, store.now());
  const isWornSince = (item: Item) => isLater(item.last ?? 0, store.now());
  const isClean = (itemId: string) => {
    const item = store.get('item', itemId);
    return !!item && where(item, store.now(), store.settings()).k === 'ready';
  };

  const setAgain = (itemId: string, isAgain: boolean) => {
    const again = store.kv<string[]>('again') ?? [];
    if (isAgain !== again.includes(itemId)) {
      store.setKv(
        'again',
        isAgain ? [...again, itemId].slice(-MOST_AGAIN) : again.filter(other => other !== itemId),
      );
    }
  };

  /** Worn today counts once, however many outfits it was part of. */
  const countWearing = (item: Item, at: number): Item => {
    const settled = settle(item);
    const neverWashed = after(settled) === 'wardrobe';
    const isCounted =
      settled.last && wday(settled.last) === wday(at) && (settled.wears || neverWashed);
    if (isCounted) {
      return settled;
    }
    const wearsBefore = isFresh(settled) ? 0 : settled.wears || 0;
    return {
      ...settled,
      wears: neverWashed ? 0 : wearsBefore + 1,
      total: (settled.total || 0) + 1,
      last: Math.max(settled.last ?? 0, at),
    };
  };

  /** Where a piece goes after wearing. `isTold`: the person chose it, so the app learns from it. */
  const putAway = (
    outing: Outing | null,
    itemId: string,
    chosen: Did | undefined,
    isTold = false,
  ) => {
    const found = store.get('item', itemId);
    if (!found) {
      return;
    }
    const isFirstAnswer = !!outing && !outing.did[itemId];
    const item = outing ? countWearing(found, outing.at) : settle(found);
    const did = chosen ?? (after(item) === 'laundry' ? 'basket' : 'worn');
    const next: Item = { ...item, ...whereItLies(did, store) };
    // a stain says nothing about what usually happens to it
    if (isTold && isFirstAnswer && !stainOf(item)) {
      learnHabit(next, item, did);
    }
    save(next);
    setAgain(itemId, did === 'again');
    if (outing) {
      outing.did = { ...outing.did, [itemId]: did };
    }
  };

  /** Nobody said where this one goes: it goes where it usually goes, unless it was already put in the laundry, in a wash or aside. What was worn at home is not washed by itself. */
  const putAwayAsUsual = (outing: Outing, itemId: string) => {
    const item = store.get('item', itemId);
    if (!item) {
      return;
    }
    const { status } = settle(item);
    if (status === 'ready') {
      const staysOutOfTheWash = outing.home && slot(item) !== 'base' && after(item) === 'laundry';
      putAway(outing, itemId, staysOutOfTheWash ? 'worn' : undefined);
      return;
    }
    save(countWearing(item, outing.at));
    const isInLaundry = status === 'basket' || status === 'washing';
    outing.did = { ...outing.did, [itemId]: isInLaundry ? status : 'worn' };
  };

  return {
    settle,
    save,
    isWashedSince,
    isWornSince,
    isClean,
    setAgain,
    countWearing,
    putAway,
    putAwayAsUsual,
  };
}

function whereItLies(did: Did, store: DayStore): Partial<Item> {
  const isWashing = did === 'washing';
  return {
    status: did === 'basket' || isWashing ? did : 'ready',
    washAt: isWashing ? store.now() : undefined,
    washMin: undefined,
    load: isWashing ? store.newId('l') : undefined,
  };
}

/** The same choice twice in a row, against what usually happens to it: from then on it happens by itself. */
function learnHabit(next: Item, item: Item, did: Did) {
  const against = againstTheUsual(item, did);
  const swing = item.swing ?? 0;
  next.swing = against && Math.sign(swing) === against ? swing + against : against;
  if (Math.abs(next.swing) >= 2) {
    next.after = against > 0 ? 'worn' : 'laundry';
    next.swing = 0;
  }
  if (!next.swing) {
    delete next.swing;
  }
}

/** 1: kept out of the laundry it usually goes to. -1: washed after one wearing, although it usually is not. */
function againstTheUsual(item: Item, did: Did): 1 | -1 | 0 {
  const usual = after(item);
  const isWashed = did === 'basket' || did === 'washing';
  if (usual === 'laundry' && !isWashed) {
    return 1;
  }
  return usual === 'worn' && isWashed && item.wears === 1 ? -1 : 0;
}
