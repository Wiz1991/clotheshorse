import type { Item } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';

/** The outfit of today that has it on. */
export function useWornToday(item: Item) {
  const { s: state } = useApp();
  const outing = state.day.findLast(other => other.ids.includes(item.id));
  return outing && !outing.did[item.id] ? outing : undefined;
}
