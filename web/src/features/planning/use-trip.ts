// One trip as its page shows it, and everything that can be done with it there.
import { useMemo } from 'react';
import { after, availFor, SLOTS, slot } from '../../../../shared/logic.ts';
import type { Item, Trip } from '../../../../shared/types.ts';
import { copyText } from '../../lib/copy-text.ts';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { daysTo } from '../../lib/words.ts';
import { fillSuitcase, getBasicId, getTripStage, type Suitcase } from './suitcase.ts';
import { writeTripAsText } from './trip-list.ts';
import { useLiveState, useNow } from './use-live-state.ts';
import { getTripUrl, usePackingTicks } from './use-packing-ticks.ts';

/** The outfits of all days, as they are now. */
const getOutfitIds = ({ packing }: Suitcase): Record<number, string[]> =>
  Object.fromEntries(packing.days.flatMap(day => (day.outfit ? [[day.d, day.outfit.ids]] : [])));

export function useTrip(saved: Trip) {
  const { trip, tick, waitForTicks } = usePackingTicks(saved);
  const now = useNow(30_000);
  const state = useLiveState(now);
  const suitcase = useMemo(() => fillSuitcase(state, trip), [state, trip]);
  const getAvailability = useMemo(() => availFor(state, trip.from, trip.id), [state, trip]);
  const { items, basics, tickedIds } = suitcase;
  const isPacked = (item: Item) => tickedIds.has(item.id);
  const stage = getTripStage(trip);

  /** Once something is in the case, the other days stop moving: the list must not change under the person's hands. */
  const tickItems = (ids: string[], isTicked: boolean, toast?: string) => {
    const swaps = !trip.swaps && isTicked ? getOutfitIds(suitcase) : undefined;
    return tick(ids, isTicked, { swaps, toast });
  };
  return {
    trip,
    state,
    now,
    suitcase,
    getAvailability,
    stage,
    isPlanned: stage === 'planned',
    isDone: stage === 'done',
    /** Counted from 0; -1 when the person is not away. */
    today: stage === 'away' ? Math.max(0, Math.min(trip.days - 1, -daysTo(trip.from))) : -1,
    isPacked,
    packedItems: items.filter(isPacked),
    unpackedItems: items.filter(item => !isPacked(item)),
    unpackedBasics: basics.filter(basic => !tickedIds.has(getBasicId(basic.what))),
    tickItems,
    waitForTicks,
  };
}
export type TripView = ReturnType<typeof useTrip>;

export function useTripActions(view: TripView) {
  const { act, say } = useApp();
  const { trip, suitcase, waitForTicks, tickItems } = view;
  const { items, basics, tickedIds } = suitcase;
  const allIds = [...items.map(item => item.id), ...basics.map(basic => getBasicId(basic.what))];
  const patch = (changes: Record<string, unknown>, toast: string) =>
    act('PATCH', getTripUrl(trip), changes, toast);
  return {
    /** Without `isAll`, what is not ticked stays at home. */
    leave: async (isAll: boolean) => {
      await waitForTicks();
      const packed = isAll ? [...new Set([...trip.packed, ...allIds])] : trip.packed;
      // what stays at home cannot be worn there: those days are dressed again from the suitcase
      const swaps = Object.fromEntries(
        Object.entries(getOutfitIds(suitcase)).filter(
          ([, ids]) => isAll || ids.every(id => tickedIds.has(id)),
        ),
      );
      return patch({ state: 'away', packed, swaps }, 'Packed');
    },
    finish: () => {
      const hasLaundry = items.some(item => item.status === 'packed' && after(item) === 'laundry');
      return patch({ state: 'done' }, hasLaundry ? 'In laundry' : 'Trip finished');
    },
    packAll: () => tickItems(allIds, true, 'Packed'),
    chooseOutfit: (day: number, ids: string[]) =>
      patch({ swaps: { ...getOutfitIds(suitcase), [day]: ids } }, 'Saved'),
    resetOutfits: () => patch({ swaps: null }, 'Shuffled'),
    copyList: async () => {
      const isCopied = await copyText(writeTripAsText(trip, suitcase));
      if (isCopied) {
        say('Copied');
      } else {
        say('Copying blocked, use Print', { bad: true });
      }
    },
    remove: async () => {
      if (await act('DELETE', getTripUrl(trip), undefined, 'Deleted')) {
        go('plan');
      }
    },
  };
}
export type TripActions = ReturnType<typeof useTripActions>;

/** What can still be added to the list, from the coat down. */
export const listAddable = ({ state, suitcase, getAvailability }: TripView) =>
  state.items
    .filter(item => !suitcase.items.some(({ id }) => id === item.id))
    .filter(item => getAvailability(item).k !== 'no')
    .sort((one, other) => SLOTS.indexOf(slot(one)) - SLOTS.indexOf(slot(other)));
