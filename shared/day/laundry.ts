// The wash basket, and loads in the machine.
import { Fail } from '../fail.ts';
import { type Stain, withStain } from '../laundry/stains.ts';
import { type LoadKey, loadOf, where } from '../logic.ts';
import type { Item } from '../types.ts';
import type { Day } from './day.ts';
import type { DayStore } from './day-store.ts';

const MINUTE = 60_000;
/** How many emptied loads are remembered. */
const MOST_EMPTIED = 20;
const NOT_IN_A_WASH = { washAt: undefined, load: undefined };

interface WashStart {
  load?: LoadKey;
  ids?: string[];
  minutesAgo?: number;
  /** how long the programme runs */
  minutes?: number;
}

const emptyLoad = () => new Fail(409, 'empty', 'There is nothing in that load.');

export function setBasket(store: DayStore, day: Day, { ids, on }: { ids: string[]; on: boolean }) {
  const home = day.today().findLast(outing => outing.home && !outing.end);
  for (const itemId of ids) {
    if (on && home?.ids.includes(itemId) && !home.did[itemId]) {
      // it is worn at home, so a clean one goes on
      day.piece(itemId, 'basket', home.id);
      continue;
    }
    const item = store.need('item', itemId);
    if (on ? day.isWashedSince(item) : day.isWornSince(item)) {
      continue;
    }
    day.save({ ...day.settle(item), status: on ? 'basket' : 'ready', ...NOT_IN_A_WASH });
  }
}

/** `stain`: null when it is gone. `basket`: it goes in the laundry with it. */
export function setStain(
  store: DayStore,
  day: Day,
  { id, stain, basket }: { id: string; stain: Stain | null; basket?: boolean },
) {
  const item = day.settle(store.need('item', id));
  day.save({ ...item, tags: withStain(item.tags, stain) });
  if (basket) {
    setBasket(store, day, { ids: [id], on: true });
  }
}

export function startWash(store: DayStore, day: Day, wash: WashStart) {
  const { ids, load, minutes, minutesAgo = 0 } = wash;
  const isInLoad = (item: Item) =>
    ids ? ids.includes(item.id) : item.status === 'basket' && loadOf(item) === load;
  const washed = store.all('item').filter(item => isInLoad(item) && !day.isWashedSince(item));
  if (!washed.length) {
    throw emptyLoad();
  }
  const run = {
    washAt: store.now() - minutesAgo * MINUTE,
    washMin: minutes,
    load: store.newId('l'),
  };
  for (const item of washed) {
    day.save({ ...item, status: 'washing', ...run });
  }
  return { n: washed.length };
}

/** Taken out of the machine. The clock says when a wash is over, but not whether somebody was there. Taken out early, it dries from now on. `load` is the id of the run. */
export function emptyMachine(store: DayStore, day: Day, { load }: { load: string }) {
  const taken = store
    .all('item')
    .filter(item => item.status === 'washing' && (item.load ?? String(item.washAt)) === load);
  if (!taken.length) {
    throw emptyLoad();
  }
  const now = store.now();
  for (const item of taken) {
    if (where(item, now, store.settings()).k === 'washing') {
      day.save({ ...item, washMin: Math.floor((now - item.washAt!) / MINUTE) });
    }
  }
  const emptiedBefore = (store.kv<string[]>('emptied') ?? []).filter(run => run !== load);
  store.setKv('emptied', [...emptiedBefore, load].slice(-MOST_EMPTIED));
}

export function markClean(store: DayStore, day: Day, { ids }: { ids: string[] }) {
  for (const itemId of ids) {
    const item = store.need('item', itemId);
    if (!day.isWornSince(item)) {
      day.save({
        ...item,
        status: 'ready',
        wears: 0,
        tags: withStain(item.tags),
        ...NOT_IN_A_WASH,
      });
    }
  }
}
