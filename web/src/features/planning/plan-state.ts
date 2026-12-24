// How one planned outfit stands: what has to be washed for it, what cannot be worn, and what would suit better.
import { availFor, type Planned, pieces } from '../../../../shared/logic.ts';
import type { Item, Slot, State } from '../../../../shared/types.ts';

export interface PlanState {
  items: Item[];
  /** pieces that have to be washed first, and by when */
  washBy: Map<string, number>;
  /** the first of them */
  first?: Item;
  /** pieces that will not be ready */
  gone: Set<string>;
  /** nothing fits this plan at all, and what is missing for it */
  missing?: Slot;
  nothingClean: boolean;
  /** a better outfit, if somebody washes for it */
  better?: { need: Item[]; ids: string[]; by: number };
  canShuffle: boolean;
}
export function getPlanState(planned: Planned, state: State): PlanState {
  const { plan, answer, pick, away, clash, same } = planned;
  const isChosen = !!plan.ids?.length;
  const items = pick ? pieces(pick.o) : [];
  const can = availFor(state, plan.at, plan.id);
  const wash = answer.wash;
  const mustWash = !!wash && (isChosen || !answer.ready.length);
  const need = mustWash ? wash.need : [];
  const washBy = new Map(need.map(item => [item.id, can(item).by ?? wash!.by]));
  const gone = new Set(
    isChosen ? items.filter(item => can(item).k === 'no').map(item => item.id) : [],
  );
  const isFine = !mustWash && !gone.size && !clash && !same;
  return {
    items,
    washBy,
    first: need.find(item => washBy.get(item.id) === wash!.by) ?? need[0],
    gone,
    missing: pick ? undefined : answer.missing[0],
    nothingClean: !pick && !answer.missing.length && !!answer.soonest,
    better: isFine && wash ? { need: wash.need, ids: wash.outfit.ids, by: wash.by } : undefined,
    canShuffle: !away && !!pick && (isChosen || !!same || answer.ready.length > 1),
  };
}
