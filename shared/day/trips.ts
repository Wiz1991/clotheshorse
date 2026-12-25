// Packing, leaving and coming back.
import { after } from '../logic.ts';
import type { Item, Trip } from '../types.ts';
import type { Day } from './day.ts';
import type { DayStore } from './day-store.ts';
import { type Patch, withPatch } from './patch.ts';

export function changeTrip(store: DayStore, day: Day, tripId: string, patch: Patch<Trip>) {
  const trip = store.need('trip', tripId);
  const next = withPatch(trip, patch);
  const isLeaving = patch.state === 'away' && trip.state !== 'away';
  const isBack = patch.state === 'done' && trip.state === 'away';
  if (isLeaving) {
    day.endHome();
    pack(store, day, next.packed);
  }
  if (isBack) {
    for (const item of stillPacked(store, next.packed)) {
      day.save(wornOnTrip(item, store.now()));
    }
  }
  const saved = store.put('trip', next);
  if (isBack) {
    dressForHome(day);
  }
  return saved;
}

export function deleteTrip(store: DayStore, day: Day, tripId: string) {
  const trip = store.need('trip', tripId);
  const isAway = trip.state === 'away';
  if (isAway) {
    for (const item of stillPacked(store, trip.packed)) {
      day.save({ ...item, status: 'ready' });
    }
  }
  store.del('trip', trip.id);
  if (isAway) {
    dressForHome(day);
  }
}

function pack(store: DayStore, day: Day, itemIds: string[]) {
  for (const itemId of itemIds) {
    const item = store.get('item', itemId);
    if (item) {
      day.save({ ...day.settle(item), status: 'packed' });
    }
  }
}

/** One at a time, because each is saved before the next is looked at. */
function* stillPacked(store: DayStore, itemIds: string[]) {
  for (const itemId of itemIds) {
    const item = store.get('item', itemId);
    if (item?.status === 'packed') {
      yield item;
    }
  }
}

/** Whatever was in the suitcase counts as worn once. */
function wornOnTrip(item: Item, now: number): Item {
  const goesTo = after(item);
  return {
    ...item,
    status: goesTo === 'laundry' ? 'basket' : 'ready',
    wears: goesTo === 'wardrobe' ? 0 : item.wears + 1,
    total: item.total + 1,
    last: now,
  };
}

function dressForHome(day: Day) {
  if (!day.current(day.today())) {
    day.home();
  }
}
