// A shim: this moved to features/today, with words for names. New code imports it from there.
import type { Outing } from '../../../shared/types.ts';
import { useSorting as useNewSorting } from '../features/today/use-sorting.ts';

export { listToPutAway as toPutAway } from '../features/today/use-sorting.ts';

export function useSorting(o: Outing, done: () => void) {
  const { items, getDestination, choose, feeling, toggleFeeling, isBusy, save } = useNewSorting(
    o,
    done,
  );
  return {
    items,
    to: getDestination,
    choose,
    feel: feeling,
    setFeel: toggleFeeling,
    busy: isBusy,
    save,
  };
}
