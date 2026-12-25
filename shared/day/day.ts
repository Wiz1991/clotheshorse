// The day: what is on, what was on, and where each piece goes afterwards.
// Nobody dresses up for a day at home, so that is what the app assumes: the home outfit stays on, day after day, until somebody changes it or goes out.
// Everything here writes, so it belongs inside store.change().

import { DAY, look, outfitOf, slot, wday } from '../logic.ts';
import type { Did, Occasion, Outing } from '../types.ts';
import { type Item, type Slot } from '../types.ts';
import type { DayStore } from './day-store.ts';
import { type Outings, outingsOf, without } from './outings.ts';
import { type Pieces, piecesOf } from './pieces.ts';

// The clothes for at home. Nobody dresses up for a day at home, so they stay on, day after day, until somebody changes them or goes out.

function atHomeOf(store: DayStore, pieces: Pieces, outings: Outings) {
  /** On a trip that is not over yet, whether or not somebody said that they are back. The screens see it the same way. */
  const away = () =>
    store
      .all('trip')
      .some(trip => trip.state === 'away' && store.now() < trip.from + (trip.days + 1) * DAY);

  /** At home. With `ids` that is what is worn there from now on, until somebody says something else; without, the usual clothes go on again, as far as they are clean. `set`: what belongs to the home outfit, when some of it is in the laundry. */
  const home = (ids?: string[], set = ids) => {
    if (!ids && away()) {
      return;
    }
    outings.closeYesterday();
    if (ids) {
      for (const itemId of ids) {
        store.need('item', itemId);
      }
      store.setSettings({ homeSet: set! });
    }
    if (outings.isOvertaken(outings.today())) {
      // since then somebody has put on something else
      return;
    }
    store.setKv('homeAt', store.now());
    const clothes = ids ?? store.settings().homeSet.filter(pieces.isClean);
    const today = outings.today();
    const earlier = today.findLast(outing => outing.home);
    if (earlier) {
      if (earlier.end || ids) {
        backInto(today, earlier, clothes);
      }
    } else if (clothes.length) {
      outings.start({ ids: clothes, occ: 'casual', home: true });
    } else {
      outings.finishAll(today);
      outings.saveToday(today);
    }
  };

  /** Back in the clothes of this morning, with what is different about them now. */
  const backInto = (today: Outing[], earlier: Outing, clothes: string[]) => {
    outings.finishAll(today, earlier);
    delete earlier.end;
    if (clothes.length) {
      for (const itemId of earlier.ids) {
        if (!clothes.includes(itemId) && !earlier.did[itemId]) {
          pieces.putAwayAsUsual(earlier, itemId);
        }
      }
      earlier.ids = clothes;
      earlier.did = {};
      outings.putOn(today, earlier, clothes);
    }
    outings.saveToday(today);
  };

  /** One more piece at home, in the place of what fills that part of the body. The rest stays, also what is in the laundry. */
  const addHome = (itemId: string) => {
    const added = slot(store.need('item', itemId));
    const kept = store.settings().homeSet.filter(otherId => {
      const other = store.get('item', otherId);
      return !!other && otherId !== itemId && !makesWay(slot(other), added);
    });
    const on = outings.today().findLast(outing => outing.home && !outing.end);
    const stillOn = kept.filter(otherId => pieces.isClean(otherId) && !on?.did[otherId]);
    home([...stillOn, itemId], [...kept, itemId]);
  };

  /** Something clean of the same kind for what went into the laundry at home: rather clothes for at home, then what was not worn for the longest time. */
  const spareFor = (item: Item, worn: string[]): Item | undefined => {
    const rank = (other: Item) =>
      (other.home ? 0 : 4) +
      (other.type === item.type ? 0 : 2) +
      (other.wears ? 8 : 0) +
      (other.sport ? 1 : 0);
    return store
      .all('item')
      .map(pieces.settle)
      .filter(
        other =>
          other.id !== item.id &&
          !worn.includes(other.id) &&
          pieces.isClean(other.id) &&
          slot(other) === slot(item) &&
          (other.type === item.type || !!other.home),
      )
      .sort((a, b) => rank(a) - rank(b) || (a.last ?? 0) - (b.last ?? 0))[0];
  };
  /** A piece went into the laundry at home: a clean one goes on, and belongs to the home outfit from now on. */
  const replaceAtHome = (today: Outing[], outing: Outing, itemId: string) => {
    const spare = spareFor(store.need('item', itemId), outing.ids);
    if (!spare) {
      return;
    }
    const swapIn = (ids: string[]) => ids.map(other => (other === itemId ? spare.id : other));
    outing.ids = swapIn(outing.ids);
    outing.did = without(outing.did, itemId);
    outings.putOn(today, outing, [spare.id]);
    store.setSettings({ homeSet: swapIn(store.settings().homeSet) });
  };

  return { away, home, addHome, replaceAtHome };
}

/** Whether a piece comes off when one for the `added` part of the body goes on. */
const makesWay = (worn: Slot, added: Slot) =>
  (worn === added && added !== 'base') ||
  (added === 'full' && (worn === 'top' || worn === 'bottom')) ||
  (worn === 'full' && (added === 'top' || added === 'bottom'));

// Outfits that were suggested and passed over.

const REMEMBERED = 60 * DAY;

/** When each outfit was passed over, by the ids of its pieces with commas between them. */
type Skips = Record<string, number[]>;

function skipsOf(store: DayStore) {
  const all = () => store.kv<Skips>('skips') ?? {};
  const saveAll = (skips: Skips) => store.setKv('skips', Object.keys(skips).length ? skips : null);
  const keyOf = (ids: string[]) =>
    look(outfitOf(ids.flatMap(itemId => store.get('item', itemId) ?? [])));

  /** Passed over. The same outfit counts once a day, however often it comes round. */
  const skip = (ids: string[], now = store.now()) => {
    const key = keyOf(ids);
    const recent = Object.fromEntries(
      Object.entries(all()).filter(([, times]) => now - times.at(-1)! < REMEMBERED),
    );
    const times = recent[key] ?? [];
    if (key.length > 1 && !times.some(time => wday(time) === wday(now))) {
      saveAll({ ...recent, [key]: [...times, now].slice(-2) });
    }
  };
  /** It is worn after all. */
  const unskip = (ids: string[]) => {
    const { [keyOf(ids)]: wasSkipped, ...others } = all();
    if (wasSkipped) {
      saveAll(others);
    }
  };
  const forgetItems = (deleted: Set<string>) => {
    const skips = Object.entries(all());
    const kept = skips.filter(([key]) => !key.split(',').some(itemId => deleted.has(itemId)));
    if (kept.length < skips.length) {
      saveAll(Object.fromEntries(kept));
    }
  };
  return { skip, unskip, forgetItems };
}

export const DID = ['again', 'worn', 'basket', 'washing'] as const;
/** Two outfits this close together: the second one ended the first. */
const SAME_MOMENT = 2000;

export type Day = ReturnType<typeof dayOf>;

export function dayOf(store: DayStore) {
  const pieces = piecesOf(store);
  const outings = outingsOf(store, pieces);
  const atHome = atHomeOf(store, pieces, outings);
  const skips = skipsOf(store);
  const { today, saveToday, current, finish } = outings;

  const wear = (ids: string[], occ: Occasion, planId?: string) => {
    outings.closeYesterday();
    if (outings.isOvertaken(today())) {
      outings.startEarlier({ ids, occ, planId });
    } else {
      outings.start({ ids, occ, planId });
      store.setKv('homeAt', null);
    }
    skips.unskip(ids);
  };

  /** Another piece in what is on now, without a new outfit. False when nothing is on. */
  const change = (ids: string[]) => {
    const all = today();
    const outing = current(all);
    if (!outing || outings.isOvertaken(all)) {
      return false;
    }
    const added = ids.filter(itemId => !outing.ids.includes(itemId));
    const removed = outing.ids.filter(itemId => !ids.includes(itemId));
    outings.putOn(all, outing, added);
    outings.takeOff(all, outing, removed);
    outing.ids = ids;
    outing.did = Object.fromEntries(
      Object.entries(outing.did).filter(([itemId]) => ids.includes(itemId)),
    );
    saveToday(all);
    store.setKv('homeAt', null);
    return true;
  };

  /** Never worn after all: the outfit before it is on again, or the clothes for at home. */
  const cancel = () => {
    const all = today();
    const cancelled = current(all);
    if (!cancelled || outings.isOvertaken(all)) {
      return;
    }
    outings.takeOff(all, cancelled, cancelled.ids);
    const before = all.findLast(
      outing =>
        outing !== cancelled &&
        !outing.home &&
        !!outing.end &&
        Math.abs(outing.end - cancelled.at) < SAME_MOMENT,
    );
    if (before) {
      delete before.end;
    }
    saveToday(all.filter(outing => outing !== cancelled));
    if (!before) {
      atHome.home();
    }
  };

  const outingWith = (all: Outing[], itemId: string, outingId?: string) =>
    all.find(outing => outing.id === outingId && outing.ids.includes(itemId)) ??
    all.findLast(outing => outing.ids.includes(itemId));
  /** One tap on one piece, of today's outfits or of anything else that hangs around worn. After the last one of an outfit nobody is outside any more. */
  const piece = (itemId: string, to: Did, outingId?: string) => {
    const item = store.need('item', itemId);
    if (pieces.isWashedSince(item)) {
      return;
    }
    const all = today();
    const outing = outingWith(all, itemId, outingId);
    if (!outing) {
      pieces.putAway(null, itemId, to, true);
      return;
    }
    pieces.putAway(outing, itemId, to, true);
    if (outing.home && !outing.end && (to === 'basket' || to === 'washing')) {
      atHome.replaceAtHome(all, outing, itemId);
    }
    const isAllOff =
      !outing.home &&
      !outing.end &&
      outing.ids.every(other => outing.did[other] || !store.get('item', other));
    if (isAllOff) {
      finish(outing);
    }
    saveToday(all);
    if (isAllOff && !current(all)) {
      atHome.home();
    }
  };

  /** The day turns at 04:00, and the clothes for at home stay on. */
  const turn = () => {
    const all = today();
    const hasNothingToDo = all.length
      ? all.some(outings.isFromToday)
      : atHome.away() || !store.settings().homeSet.some(pieces.isClean);
    if (hasNothingToDo) {
      return;
    }
    store.change(() => {
      outings.closeDay();
      atHome.home();
    });
  };

  /** Deleted things leave today's outfits, the clothes for at home and the saved outfits too. */
  const forget = (deleted: Set<string>) => {
    const isLeft = (itemId: string) => !deleted.has(itemId);
    forgetInSavedOutfits(store, isLeft);
    skips.forgetItems(deleted);
    const all = today();
    if (!all.every(outing => outing.ids.every(isLeft))) {
      const left = all.map(outing => ({ ...outing, ids: outing.ids.filter(isLeft) }));
      saveToday(left.filter(outing => outing.ids.length));
    }
    const { homeSet } = store.settings();
    if (!homeSet.every(isLeft)) {
      store.setSettings({ homeSet: homeSet.filter(isLeft) });
    }
  };

  return {
    settle: pieces.settle,
    save: pieces.save,
    putAway: pieces.putAway,
    putAwayAsUsual: pieces.putAwayAsUsual,
    isWashedSince: pieces.isWashedSince,
    isWornSince: pieces.isWornSince,
    today,
    saveToday,
    current,
    finish,
    isOvertaken: outings.isOvertaken,
    endHome: outings.endHome,
    away: atHome.away,
    home: atHome.home,
    addHome: atHome.addHome,
    skip: skips.skip,
    wear,
    change,
    cancel,
    piece,
    turn,
    forget,
  };
}

/** One piece alone is no outfit. */
function forgetInSavedOutfits(store: DayStore, isLeft: (itemId: string) => boolean) {
  for (const outfit of store.all('outfit')) {
    const ids = outfit.ids.filter(isLeft);
    if (ids.length < 2) {
      store.del('outfit', outfit.id);
    } else if (ids.length < outfit.ids.length) {
      store.put('outfit', { ...outfit, ids });
    }
  }
}
