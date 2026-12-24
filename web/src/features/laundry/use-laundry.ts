import { useMemo } from 'react';
import { upcoming } from '../../../../shared/logic.ts';
import { useLiveState, useNow } from '../planning/use-live-state.ts';
import { listEntries } from './laundry-entries.ts';
import { findDeadlines, listRuns, listWornPile, type Run, sortIntoLoads } from './loads.ts';
import { findRunEnd } from './run-text.ts';

const PLAN_DAYS = 10;

const usesMachine = (run: Run) => !['clean', 'hand', 'wipe'].includes(run.w.k);

/** Everything the page shows, with a clock that keeps going. */
export function useLaundry() {
  const clock = useNow();
  const live = useLiveState(clock);
  // whichever is later: the clock here ticks every few seconds, the state is as new as the last change
  const now = Math.max(clock, live.now);
  const state = useMemo(() => ({ ...live, now }), [live, now]);
  const { due, neededAt } = useMemo(() => {
    const coming = upcoming(state, PLAN_DAYS);
    const promised = coming.flatMap(planned =>
      planned.reserve.map(id => [id, planned.plan.at] as const),
    );
    return {
      due: findDeadlines(state, coming),
      // promised to a plan while this is their last clean wear: washing them now could make them late.
      // Reversed, so that the first plan that needs a piece counts
      neededAt: new Map(promised.reverse()),
    };
  }, [state]);
  const loads = useMemo(() => sortIntoLoads(state, due), [state, due]);
  const runs = useMemo(() => listRuns(state, now), [state, now]);
  const worn = useMemo(() => listWornPile(state), [state]);
  const ends = runs
    .filter(run => run.k === 'washing' && usesMachine(run))
    .map(run => findRunEnd(run, state));
  return {
    state,
    loads,
    worn,
    /** When a piece is needed for a plan, by its id. */
    neededAt,
    entries: listEntries(runs, loads),
    machineFreeAt: ends.length ? Math.max(...ends) : undefined,
  };
}
export type Laundry = ReturnType<typeof useLaundry>;
