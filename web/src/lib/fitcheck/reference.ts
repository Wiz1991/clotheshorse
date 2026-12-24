import { slot } from '../../../../shared/logic.ts';
import type { Body, Item, Slot, State } from '../../../../shared/types.ts';

export type RefSlot = keyof NonNullable<Body['refs']>;

export const FIT_SLOTS: RefSlot[] = ['top', 'mid', 'outer', 'full', 'bottom'];

/** Shoes, hats and the like have no measurements to compare. */
export const canCheckFit = (item: Pick<Item, 'type'>) => (FIT_SLOTS as Slot[]).includes(slot(item));

/** The piece the person said fits best, for the same part of the body. */
export function findReference(
  state: Pick<State, 'items' | 'settings'>,
  item: Pick<Item, 'type'> & { id?: string },
): Item | undefined {
  const id = state.settings.body.refs?.[slot(item) as RefSlot];
  if (!id || id === item.id) {
    return undefined;
  }
  return state.items.find(other => other.id === id);
}
