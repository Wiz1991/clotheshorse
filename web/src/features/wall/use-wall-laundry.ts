import { useMemo } from 'react';
import { dryText } from '../../../../shared/logic.ts';
import type { State } from '../../../../shared/types.ts';
import { time } from '../../lib/words.ts';
import { findDeadlines, listRuns, type Run, sortIntoLoads } from '../laundry/loads.ts';
import { findRunEnd } from '../laundry/run-text.ts';
import type { CurrentSuggestion } from '../today/use-suggestion.ts';

/** What runs or dries, what waits to be washed, and by when each piece is needed. */
export function useWallLaundry(state: State, { coming: plans }: CurrentSuggestion) {
  const runs = useMemo(() => listRuns(state), [state]);
  const due = useMemo(() => findDeadlines(state, plans), [state, plans]);
  const loads = useMemo(() => sortIntoLoads(state, due), [state, due]);
  return { runs, due, loads };
}

/** When the machine is done, or the day the cleaner is. */
export const describeReadyTime = (run: Run, state: State) =>
  run.w.k === 'clean'
    ? dryText(run.items, state.now, state.settings)
    : time(findRunEnd(run, state));
