// The outfits of today: which are on, and how pieces move from one to the next.
// `today` is the list as it was read. It is changed in place, and saved with saveToday().
import { wday } from '../logic.ts';
import type { Item, Outing, WearLog } from '../types.ts';
import type { DayStore } from './day-store.ts';
import { isLater, type Pieces } from './pieces.ts';

export type Outings = ReturnType<typeof outingsOf>;
type NewOuting = Pick<Outing, 'ids' | 'occ' | 'planId' | 'home'>;

export function outingsOf(store: DayStore, pieces: Pieces) {
  const today = () => store.kv<Outing[]>('day') ?? [];
  const saveToday = (outings: Outing[]) => store.setKv('day', outings.length ? outings : null);
  /** What is on outside. */
  const current = (outings: Outing[]) => outings.findLast(outing => !outing.end && !outing.home);

  const finish = (outing: Outing, more: Partial<WearLog> = {}) => {
    outing.end ??= store.now();
    if (outing.home) {
      return;
    }
    const logId = 'w' + outing.id;
    store.addLog({
      ...store.log(outing.at).find(entry => entry.id === logId),
      id: logId,
      at: outing.at,
      ids: outing.ids,
      occ: outing.occ,
      ...more,
    });
  };
  const finishAll = (outings: Outing[], except?: Outing) => {
    for (const outing of outings) {
      if (!outing.end && outing !== except) {
        finish(outing);
      }
    }
  };
  /** The pieces that nobody said anything about go where they usually go. */
  const putAwayTheRest = (outing: Outing) => {
    for (const itemId of outing.ids) {
      if (!outing.did[itemId]) {
        pieces.putAwayAsUsual(outing, itemId);
      }
    }
  };

  const putOnPiece = (outings: Outing[], outing: Outing, itemId: string) => {
    const item = pieces.settle(store.need('item', itemId));
    const wornIn = outings.filter(
      other => other !== outing && other.ids.includes(itemId) && !other.did[itemId],
    );
    if (item.status === 'basket' || item.status === 'washing') {
      outing.was = { ...outing.was, [itemId]: laundryStateOf(item) };
    }
    const worn = outOfTheLaundry(item);
    const wornSince = wornIn[0]?.at ?? (outing.home ? store.now() : undefined);
    pieces.save(wornSince === undefined ? worn : pieces.countWearing(worn, wornSince));
    pieces.setAgain(itemId, false);
    for (const other of wornIn) {
      other.did = { ...other.did, [itemId]: 'worn' };
      other.moved = [...(other.moved ?? []), itemId];
    }
  };
  /** Puts pieces on. What somebody has on is not in the laundry, whatever the list says, and not in another outfit of today either. */
  const putOn = (outings: Outing[], outing: Outing, itemIds: string[]) => {
    for (const itemId of itemIds) {
      putOnPiece(outings, outing, itemId);
    }
  };

  const takeOffPiece = (outings: Outing[], outing: Outing, itemId: string) => {
    const laundryState = outing.was?.[itemId];
    if (laundryState) {
      const item = store.get('item', itemId);
      if (item?.status === 'ready') {
        pieces.save({ ...item, ...laundryState });
      }
      delete outing.was![itemId];
    }
    const takenFrom = outings.findLast(other => other !== outing && other.moved?.includes(itemId));
    if (!takenFrom) {
      return;
    }
    takenFrom.did = without(takenFrom.did, itemId);
    takenFrom.moved = takenFrom.moved!.filter(other => other !== itemId);
    if (!takenFrom.moved.length) {
      delete takenFrom.moved;
    }
  };
  /** Pieces that leave an outfit again are back where they were: with the outfit they were taken over from, or in the laundry. */
  const takeOff = (outings: Outing[], outing: Outing, itemIds: string[]) => {
    for (const itemId of itemIds) {
      takeOffPiece(outings, outing, itemId);
    }
  };

  const start = ({ ids, occ, planId, home }: NewOuting) => {
    const outings = today();
    const outing: Outing = {
      id: store.newId('o'),
      at: store.now(),
      ids,
      occ,
      ...(planId !== undefined && { planId }),
      ...(home !== undefined && { home }),
      did: {},
    };
    // the pieces of the last outfit wait for a tap, or for the night
    finishAll(outings);
    putOn(outings, outing, ids);
    saveToday([...outings, outing]);
  };

  /** Something else was put on after this was done, which happens when a change waited for a connection. */
  const isOvertaken = (outings: Outing[]) =>
    outings.some(outing => isLater(outing.at, store.now()));
  /** Worn before what is on now. It takes its place in the day, or in the log when that day is over. */
  const startEarlier = ({ ids, occ, planId }: NewOuting) => {
    const outings = today();
    const at = store.now();
    const next = outings.find(outing => isLater(outing.at, at))!;
    const outing: Outing = {
      id: store.newId('o'),
      at,
      ids: ids.filter(itemId => store.get('item', itemId)),
      occ,
      ...(planId !== undefined && { planId }),
      did: {},
    };
    const isSameDay = wday(at) === wday(next.at);
    for (const itemId of outing.ids) {
      const item = store.need('item', itemId);
      const isOnSince = outings.some(
        other => other.at > at && other.ids.includes(itemId) && !other.did[itemId],
      );
      if (isOnSince || pieces.isWashedSince(item)) {
        pieces.save(pieces.countWearing(item, at));
        outing.did[itemId] = 'worn';
      } else if (isSameDay) {
        pieces.save(pieces.countWearing(item, at));
      } else {
        pieces.putAwayAsUsual(outing, itemId);
      }
    }
    outing.end = next.at;
    finish(outing);
    if (isSameDay) {
      saveToday(outings.toSpliced(outings.indexOf(next), 0, outing));
    }
  };

  /** The clothes for at home come off, because somebody leaves or says so. */
  const endHome = () => {
    const outings = today();
    for (const outing of outings) {
      if (outing.home && !outing.end) {
        putAwayTheRest(outing);
        outing.end = store.now();
      }
    }
    saveToday(outings);
  };

  /** Yesterday is over: whatever nobody tapped goes where it usually goes. */
  const closeDay = () => {
    for (const outing of today()) {
      putAwayTheRest(outing);
      if (!outing.end) {
        finish(outing);
      }
    }
    store.setKv('day', null);
  };
  const isFromToday = (outing: Outing) => wday(outing.at) === wday(store.now());
  const closeYesterday = () => {
    const outings = today();
    if (outings.length > 0 && !outings.some(isFromToday) && !isOvertaken(outings)) {
      closeDay();
    }
  };

  return {
    today,
    saveToday,
    current,
    finish,
    finishAll,
    putOn,
    takeOff,
    start,
    isOvertaken,
    startEarlier,
    endHome,
    closeDay,
    closeYesterday,
    isFromToday,
  };
}

const laundryStateOf = ({ status, washAt, washMin, load, wears }: Item): Partial<Item> => ({
  status,
  washAt,
  washMin,
  load,
  wears,
});

const outOfTheLaundry = (item: Item): Item =>
  item.status === 'ready'
    ? item
    : {
        ...item,
        status: 'ready',
        wears: item.status === 'washing' ? 0 : item.wears,
        washAt: undefined,
        washMin: undefined,
        load: undefined,
      };

export function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _left, ...rest } = record;
  return rest;
}
