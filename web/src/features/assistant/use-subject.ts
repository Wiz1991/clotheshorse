import type { Item } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';

/** What a message is about. Only a garment has a picture. */
export interface Subject {
  name: string;
  item?: Item;
}

/** The garment, trip or event with this id, if it is still there. */
export function useSubject(id?: string): Subject | null {
  const { s: state, byId } = useApp();
  if (!id) {
    return null;
  }
  const item = byId(id);
  const name =
    item?.name ??
    state.trips.find(trip => trip.id === id)?.place ??
    state.plans.find(plan => plan.id === id)?.title;
  return name ? { name, item } : null;
}
