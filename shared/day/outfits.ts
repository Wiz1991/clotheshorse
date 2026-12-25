// Outfits somebody saved.
import type { SavedOutfit } from '../types.ts';
import type { DayStore } from './day-store.ts';

/** Without doubles, and only pieces of this person. */
function ownPieces(store: DayStore, ids: string[]) {
  const pieces = [...new Set(ids)];
  for (const piece of pieces) {
    store.need('item', piece);
  }
  return pieces;
}

export const saveOutfit = (store: DayStore, { name, ids }: Pick<SavedOutfit, 'name' | 'ids'>) =>
  store.put('outfit', {
    id: store.newId('f'),
    name,
    ids: ownPieces(store, ids),
    created: store.now(),
  });

export function changeOutfit(
  store: DayStore,
  outfitId: string,
  change: Partial<Pick<SavedOutfit, 'name' | 'ids'>>,
) {
  const outfit = store.need('outfit', outfitId);
  const ids = change.ids ? ownPieces(store, change.ids) : outfit.ids;
  return store.put('outfit', { ...outfit, name: change.name ?? outfit.name, ids });
}
