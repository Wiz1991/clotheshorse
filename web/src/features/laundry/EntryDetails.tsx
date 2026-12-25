import { LoadDetails } from './LoadDetails.tsx';
import type { LaundryEntry } from './laundry-entries.ts';
import { RunDetails } from './RunDetails.tsx';
import type { Laundry } from './use-laundry.ts';

/** What is open: a load that waits, or a wash that runs or dries. The keys start each one afresh. */
export function EntryDetails({
  entry,
  laundry,
  hasDeadline,
  onDone,
  onEmptied,
}: {
  entry: LaundryEntry;
  laundry: Laundry;
  /** Says by when it has to start. In the list its row does. */
  hasDeadline: boolean;
  onDone: () => void;
  onEmptied: () => void;
}) {
  if (entry.run) {
    return (
      <RunDetails
        key={entry.id}
        run={entry.run}
        state={laundry.state}
        onEmptied={onEmptied}
        onDone={onDone}
      />
    );
  }
  return (
    <LoadDetails
      key={entry.id}
      load={entry.wash}
      due={hasDeadline ? entry.load.due : undefined}
      worn={laundry.worn}
      machineFreeAt={laundry.machineFreeAt}
      onDone={onDone}
    />
  );
}
