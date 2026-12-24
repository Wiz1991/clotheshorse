import { useMemo } from 'react';
import { dryText } from '../../../../shared/logic.ts';
import type { State } from '../../../../shared/types.ts';
import { time } from '../../lib/words.ts';
import { dues, loadsOf, type Run, runsOf } from '../../ui/suggest.ts';
import { findRunEnd } from '../laundry/run-text.ts';
import type { Suggestion } from './wall-view.ts';

/** What runs or dries, what waits to be washed, and by when each piece is needed. */
export function useWallLaundry(state: State, { up: plans }: Suggestion) {
  const runs = useMemo(() => runsOf(state), [state]);
  const due = useMemo(() => dues(state, plans), [state, plans]);
  const loads = useMemo(() => loadsOf(state, due), [state, due]);
  return { runs, due, loads };
}

/** When the machine is done, or the day the cleaner is. */
export const describeReadyTime = (run: Run, state: State) =>
  run.w.k === 'clean'
    ? dryText(run.items, state.now, state.settings)
    : time(findRunEnd(run, state));
