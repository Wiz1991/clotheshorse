// What to wash and by when, what is in the machine and what is worn. The first load is open: beside the list, or in it on a phone.
import { useEffect, useState } from 'react';
import { after, isWorn, where } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { LaundryButton } from '../../components/LaundryButton.tsx';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { cn } from '../../lib/cn.ts';
import { pictureOf } from '../../lib/motion/shared-picture.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { date, statusText } from '../../lib/words.ts';
import { PickSheet } from '../wardrobe/PickSheet.tsx';
import { LoadDetails } from './LoadDetails.tsx';
import { LoadList } from './LoadList.tsx';
import type { LaundryEntry } from './laundry-entries.ts';
import { MachineScreen } from './MachineScreen.tsx';
import { RunDetails } from './RunDetails.tsx';
import { type Laundry, useLaundry } from './use-laundry.ts';

const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function describeLoads(loads: Laundry['loads']) {
  if (!loads.length) {
    return 'Laundry';
  }
  const pieces = loads.reduce((count, load) => count + load.w.items.length, 0);
  return `${countOf(pieces, 'piece', 'pieces')}, ${countOf(loads.length, 'wash', 'washes')}`;
}

interface HeaderProps {
  heading: string;
  isWashDay: boolean;
  hasClothes: boolean;
  onAdd: () => void;
}

const WideHeader = ({ heading, isWashDay, hasClothes, onAdd }: HeaderProps) => (
  <div className="mb-3 flex min-h-11 items-center gap-2">
    <h1 className="text-base font-medium">{heading}</h1>
    {isWashDay && <p className="text-sm text-muted-foreground">Wash day</p>}
    <Button asChild variant="outline" className="ml-auto">
      <a href="#laundry-settings">
        <Icon name="sliders" size={18} />
        Machine
      </a>
    </Button>
    <Button variant="outline" aria-label="Add clothes" disabled={!hasClothes} onClick={onAdd}>
      <Icon name="plus" size={18} />
      Add
    </Button>
  </div>
);

const PhoneHeader = ({ heading, hasClothes, onAdd }: HeaderProps) => (
  <TopBar>
    <h1 className="mr-auto truncate text-base font-medium">{heading}</h1>
    <Button asChild variant="ghost" size="icon" className="shrink-0">
      <a href="#laundry-settings" aria-label="Machine" title="Machine">
        <Icon name="sliders" />
      </a>
    </Button>
    <Button
      variant="ghost"
      size="icon"
      className="shrink-0"
      aria-label="Add clothes"
      title="Add clothes"
      disabled={!hasClothes}
      onClick={onAdd}
    >
      <Icon name="plus" />
    </Button>
  </TopBar>
);

function LaundryHeader({
  laundry: { state, loads },
  isWide,
  onAdd,
}: {
  laundry: Laundry;
  isWide: boolean;
  onAdd: () => void;
}) {
  const Header = isWide ? WideHeader : PhoneHeader;
  return (
    <Header
      heading={describeLoads(loads)}
      isWashDay={state.settings.washDays.includes(new Date(state.now).getDay())}
      hasClothes={state.items.length > 0}
      onAdd={onAdd}
    />
  );
}

const FEW = 6;

/** What was worn and is not in the laundry yet. */
function WornItems({ items, describe }: { items: Item[]; describe: (item: Item) => string }) {
  const [showsAll, setShowsAll] = useState(false);
  const shown = showsAll ? items : items.slice(0, FEW);
  return (
    <section aria-label="Worn, not in the laundry">
      <h2 className="mb-3 text-base font-medium">Worn, not in the laundry</h2>
      <MovingList className="grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">
        {shown.map(item => (
          <WornItem key={item.id} item={item} note={describe(item)} />
        ))}
      </MovingList>
      {items.length > FEW && !showsAll && (
        <Button variant="outline" className="mt-5" onClick={() => setShowsAll(true)}>
          Show all
        </Button>
      )}
    </section>
  );
}

const WornItem = ({ item, note }: { item: Item; note: string }) => (
  <li className="min-w-0 text-[13px] leading-[18px]">
    <a href={`#item-${encodeURIComponent(item.id)}`} className="block press-picture no-underline">
      <span {...pictureOf(item.id)} className="mb-2 block h-32 bg-tile p-2.5 lg:h-[150px]">
        <GarmentPicture
          item={item}
          width={480}
          alt=""
          className="size-full object-contain [&.photo]:object-cover"
        />
      </span>
      <span className="block truncate lg:text-sm">{item.name}</span>
    </a>
    <span className="mb-2 block truncate text-muted-foreground">{note}</span>
    <LaundryButton item={item} size="default" className="w-full px-0!" />
  </li>
);

/** What is open: a load that waits, or a wash that runs or dries. The keys start each one afresh. */
function EntryDetails({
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

/** What hangs in the wardrobe and is washed at some point: worn pieces first, the last worn on top. */
function listWashable({ items, now, settings }: State) {
  const rankWorn = (item: Item) => Number(isWorn(item, now, settings));
  return items
    .filter(item => where(item, now, settings).k === 'ready' && after(item) !== 'wardrobe')
    .sort((a, b) => rankWorn(b) - rankWorn(a) || (b.last ?? 0) - (a.last ?? 0));
}

function AddToLaundry({
  state,
  describe,
  close,
}: {
  state: State;
  describe: (item: Item) => string;
  close: () => void;
}) {
  const { act } = useApp();
  return (
    <PickSheet
      title="Add to laundry"
      items={listWashable(state)}
      describe={item => ({ text: describe(item) })}
      close={close}
      onSave={ids => act('POST', '/api/laundry/basket', { ids, on: true }, 'In laundry')}
    />
  );
}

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
