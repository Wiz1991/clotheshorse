import { answer, availFor, ctxOf, slot, stylesOf } from '../../../../shared/logic.ts';
import type { ChatCard, Item, Occasion, State } from '../../../../shared/types.ts';

export type Look = Extract<ChatCard, { kind: 'looks' }>['looks'][number];

/** One good outfit with a piece for every style it can be worn in, or only for this one. */
export function looksWith(state: State, item: Item, onlyStyle?: string | null): Look[] {
  const styles = onlyStyle ? [onlyStyle as Occasion] : stylesOf(item);
  return styles.flatMap(style => {
    const { ready, wash } = answer(state.items, ctxOf(state, style), {
      n: 1,
      lock: { [slot(item)]: item },
      avail: availFor(state, state.now),
    });
    const outfit = ready[0] ?? wash?.outfit;
    return outfit ? [{ style, ids: outfit.ids }] : [];
  });
}
