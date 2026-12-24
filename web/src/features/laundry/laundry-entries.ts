// The rows of the list on Laundry: a load that waits, or a wash that runs or dries.
import type { Item } from '../../../../shared/types.ts';
import type { Wash } from '../../../../shared/washing.ts';
import type { Load, Run } from '../../ui/suggest.ts';

interface EntryBase {
  id: string;
  name: string;
  items: Item[];
  wash: Wash;
}
type RunEntry = EntryBase & { run: Run; load?: undefined };
type LoadEntry = EntryBase & { load: Load; run?: undefined };
export type LaundryEntry = RunEntry | LoadEntry;

const fromRun = (run: Run): RunEntry => ({
  id: run.id,
  name: run.name,
  items: run.items,
  wash: run.w,
  run,
});
const fromLoad = (load: Load): LoadEntry => ({
  id: load.w.id,
  name: load.w.name,
  items: load.w.items,
  wash: load.w,
  load,
});

/** Washing, or done and still in the machine. */
export const isInMachine = (run: Run) => run.k === 'washing' || run.full;

/** What is in the machine comes first, then what waits, then what dries. */
export function listEntries(runs: Run[], loads: Load[]): LaundryEntry[] {
  const inMachine = runs.filter(isInMachine);
  const drying = runs.filter(run => !isInMachine(run));
  return [...inMachine.map(fromRun), ...loads.map(fromLoad), ...drying.map(fromRun)];
}
