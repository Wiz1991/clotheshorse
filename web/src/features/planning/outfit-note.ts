import type { State } from '../../../../shared/types.ts';
import { time } from '../../lib/words.ts';
import { getPlanState } from './plan-state.ts';
import { describeWashBy, isDueSoon } from './plan-words.ts';
import type { DayOutfit } from './week.ts';

export interface Note {
  text: string;
  isUrgent?: boolean;
}

/** What is in the way of a plan, the most serious thing first. */
function getPlanProblem(planned: NonNullable<DayOutfit['planned']>, state: State): Note | null {
  const { first, washBy, gone, missing, nothingClean } = getPlanState(planned, state);
  if (gone.size || planned.clash) {
    return { text: 'Not ready', isUrgent: true };
  }
  if (first) {
    const by = washBy.get(first.id)!;
    return { text: describeWashBy(first, by), isUrgent: isDueSoon(by, state.now) };
  }
  if (nothingClean) {
    return { text: 'Nothing clean', isUrgent: true };
  }
  return missing ? { text: 'No outfit' } : null;
}

/** Under the name of an outfit: when, and what is in the way of it. */
export function getOutfitNote(outfit: DayOutfit, state: State): Note {
  if (outfit.kind === 'now') {
    return { text: 'Now' };
  }
  const problem = outfit.planned && getPlanProblem(outfit.planned, state);
  if (problem) {
    return problem;
  }
  const start = outfit.at === undefined ? '' : time(outfit.at);
  return { text: outfit.note ?? start };
}
