// The clothes for at home. Nobody dresses up for a day at home, so they stay on, day after day, until somebody changes them or goes out.
import { DAY, slot } from '../logic.ts';
import type { Item, Outing, Slot } from '../types.ts';
import type { DayStore } from './day-store.ts';
import { type Outings, without } from './outings.ts';
import type { Pieces } from './pieces.ts';

export function atHomeOf(store: DayStore, pieces: Pieces, outings: Outings) {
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
