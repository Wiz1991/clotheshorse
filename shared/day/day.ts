// The day: what is on, what was on, and where each piece goes afterwards.
// Nobody dresses up for a day at home, so that is what the app assumes: the home outfit stays on, day after day, until somebody changes it or goes out.
// Everything here writes, so it belongs inside store.change().
import type { Did, Occasion, Outing } from '../types.ts';
import { atHomeOf } from './at-home.ts';
import type { DayStore } from './day-store.ts';
import { outingsOf } from './outings.ts';
import { piecesOf } from './pieces.ts';
import { skipsOf } from './skips.ts';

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
