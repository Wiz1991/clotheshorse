import type { Item } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';

const idsOf = (items: Item[]) => items.map(item => item.id);

/** Moves pieces in and out of the laundry. The word is what the toast says. */
export function useLaundryActions() {
  const { act } = useApp();
  const setBasket = (items: Item[], on: boolean, word: string) =>
    act('POST', '/api/laundry/basket', { ids: idsOf(items), on }, word);
  return {
    putInLaundry: (items: Item[], word: string) => setBasket(items, true, word),
    takeOut: (items: Item[]) => setBasket(items, false, 'Removed'),
    putAway: (items: Item[]) => act('POST', '/api/laundry/dry', { ids: idsOf(items) }, 'Clean'),
    emptyMachine: (runId: string) => act('POST', '/api/laundry/empty', { load: runId }, 'Emptied'),
  };
}
