// When a wash that runs or dries is ready, in words.
import { dryText, where } from '../../../../shared/logic.ts';
import type { State } from '../../../../shared/types.ts';
import { time } from '../../lib/words.ts';
import type { Run } from '../../ui/suggest.ts';

export const findRunEnd = (run: Run, state: State) =>
  Math.max(...run.items.map(item => where(item, state.now, state.settings).until ?? state.now));

/** "Ready 16:20", "Finished", "Dry Fri morning", "Back Thu". */
export function describeRun(run: Run, state: State) {
  if (run.w.k === 'clean') {
    return dryText(run.items, state.now, state.settings);
  }
  if (run.k === 'washing') {
    return `Ready ${time(findRunEnd(run, state))}`;
  }
  return run.full ? 'Finished' : dryText(run.items, state.now, state.settings);
}
