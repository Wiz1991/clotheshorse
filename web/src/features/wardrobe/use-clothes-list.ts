import { useDeferredValue, useMemo } from 'react';
import { slot } from '../../../../shared/logic.ts';
import { family } from '../../lib/colour.ts';
import { useApp } from '../../lib/store.tsx';
import { type ClothesView, filterClothes, listSearchWords, sortClothes } from './clothes-view.ts';
import { KIND_ORDER } from './kinds.ts';

/** The pieces to show, in order, and the kinds and colours there are to choose from. */
export function useClothesList(view: ClothesView) {
  const { s: state } = useApp();
  const { items } = state;
  const { kind, statuses, colours, sort } = view;
  const query = useDeferredValue(view.query.trim().toLowerCase());

  const searchWords = useMemo(
    () => new Map(items.map(item => [item.id, listSearchWords(item)])),
    [items],
  );
  const found = useMemo(
    () => filterClothes(state, { query, statuses, colours }, searchWords),
    [items, searchWords, query, statuses, colours, state.now, state.settings],
  );
  const shown = useMemo(() => {
    const ofKind = kind ? found.filter(item => slot(item) === kind) : found;
    return sortClothes(ofKind, sort, state);
  }, [found, kind, sort]);
  const kindsOwned = useMemo(
    () => KIND_ORDER.filter(other => items.some(item => slot(item) === other)),
    [items],
  );
  const coloursOwned = useMemo(() => new Set(items.map(item => family(item.hex))), [items]);
  return { shown, kindsOwned, coloursOwned };
}
