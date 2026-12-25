// What to wash and by when, what is in the machine and what is worn. The first load is open: beside the list, or in it on a phone.
import { useEffect, useState } from 'react';
import type { Item, State } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { useWide } from '../../lib/wide.ts';
import { date, statusText } from '../../lib/words.ts';
import { AddToLaundry } from './AddToLaundry.tsx';
import { EntryDetails } from './EntryDetails.tsx';
import { LaundryHeader } from './LaundryHeader.tsx';
import { LoadList } from './LoadList.tsx';
import type { LaundryEntry } from './laundry-entries.ts';
import { MachineScreen } from './MachineScreen.tsx';
import { type Laundry, useLaundry } from './use-laundry.ts';
import { WornItems } from './WornItems.tsx';

/** #laundry-settings, #laundry-machine and #laundry-dryer are the page of the machine. Anything else after #laundry- is a load. */
export function LaundryScreen({ id }: { id: string }) {
  if (id === 'settings' || id === 'machine') {
    return <MachineScreen />;
  }
  if (id === 'dryer') {
    return <MachineScreen of="dryer" />;
  }
  return <LoadsPage key={id} first={id} />;
}

function describeWorn(item: Item, { state, neededAt }: Laundry) {
  const plannedAt = neededAt.get(item.id);
  if (plannedAt !== undefined) {
    return `Needed ${date(plannedAt)}`;
  }
  return item.wears > 0 ? `Worn ${item.wears}×` : statusText(item, state.settings);
}

/** Nothing is chosen at first, which opens the first one. An empty string: the person closed them all. */
function findOpenEntry(entries: LaundryEntry[], chosen: string | null) {
  if (chosen === '') {
    return undefined;
  }
  return entries.find(entry => entry.id === chosen) ?? entries[0];
}

function LoadsPage({ first }: { first: string }) {
  const isWide = useWide();
  const laundry = useLaundry();
  const [chosen, setChosen] = useState<string | null>(first || null);
  const [isAdding, setIsAdding] = useState(false);
  const { state, entries, worn } = laundry;
  const open = findOpenEntry(entries, chosen);
  // another piece can change which load comes first: the one that is open stays open
  useEffect(() => {
    if (open && open.id !== chosen) {
      setChosen(open.id);
    }
  }, [open?.id, chosen]);
  const renderDetails = (entry: LaundryEntry) => (
    <EntryDetails
      entry={entry}
      laundry={laundry}
      hasDeadline={isWide}
      onDone={() => setChosen(null)}
      onEmptied={() => setChosen(entry.id)}
    />
  );
  return (
    <Page>
      <div className={isWide && open ? TWO_COLUMNS : ''}>
        <LaundryHeader laundry={laundry} isWide={isWide} onAdd={() => setIsAdding(true)} />
        <div className="grid min-w-0 gap-8">
          {!entries.length && !worn.length && <NothingToWash state={state} />}
          {entries.length > 0 && (
            <div>
              <LoadList
                entries={entries}
                open={open}
                state={state}
                isWide={isWide}
                onChoose={setChosen}
                renderDetails={renderDetails}
              />
              {!isWide && <div className="border-t" />}
            </div>
          )}
          {worn.length > 0 && (
            <WornItems items={worn} describe={item => describeWorn(item, laundry)} />
          )}
        </div>
        {isWide && open && (
          <section className={cn(SIDE_COLUMN, 'grid gap-3')} aria-label={open.name}>
            <h2 className="flex min-h-11 items-center text-lg font-medium">{open.name}</h2>
            {renderDetails(open)}
          </section>
        )}
      </div>
      {isAdding && (
        <AddToLaundry
          state={state}
          describe={item =>
            laundry.neededAt.has(item.id)
              ? describeWorn(item, laundry)
              : statusText(item, state.settings)
          }
          close={() => setIsAdding(false)}
        />
      )}
    </Page>
  );
}

function NothingToWash({ state }: { state: State }) {
  const hasClothes = state.items.length > 0;
  return (
    <EmptyState
      title={hasClothes ? 'All clean' : 'No clothes yet'}
      drawing={hasClothes ? 'folded' : 'empty'}
    >
      {!hasClothes && (
        <Button asChild>
          <a href="#add">
            <Icon name="plus" />
            Add clothes
          </a>
        </Button>
      )}
    </EmptyState>
  );
}
