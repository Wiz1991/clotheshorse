import type { ReactNode } from 'react';
import type { Item, State } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { Reveal } from '../../components/ui/Reveal.tsx';
import { cn } from '../../lib/cn.ts';
import { LoadDeadline } from '../planning/LoadDeadline.tsx';
import type { LaundryEntry } from './laundry-entries.ts';
import { describeRun } from './run-text.ts';
import { useScrollOnOpen } from './use-scroll-on-open.ts';
import { describeSetting } from './wash-text.ts';

interface LoadListProps {
  entries: LaundryEntry[];
  open?: LaundryEntry;
  state: State;
  isWide: boolean;
  /** With an empty string the one that is open closes. */
  onChoose: (id: string) => void;
  /** On a phone the open one stands in the list. */
  renderDetails: (entry: LaundryEntry) => ReactNode;
}

/** The line belongs to the row below it, so that it goes along when the one above opens. One that fades away has none. */
const ROWS_WITH_LINES = '[&>li:not([data-leaving])~li]:border-t';

export function LoadList({ entries, open, state, isWide, onChoose, renderDetails }: LoadListProps) {
  return (
    <MovingList className={isWide ? 'divide-y border-y' : ROWS_WITH_LINES} aria-label="Loads">
      {entries.map(entry => {
        const isOpen = entry === open;
        const status = <EntryStatus entry={entry} state={state} isLong={isOpen && !isWide} />;
        const row = { entry, isOpen, status };
        if (isWide) {
          return <WideRow key={entry.id} {...row} onOpen={() => onChoose(entry.id)} />;
        }
        return (
          <PhoneRow key={entry.id} {...row} onToggle={() => onChoose(isOpen ? '' : entry.id)}>
            {isOpen && renderDetails(entry)}
          </PhoneRow>
        );
      })}
      {!state.machine && <AddMachineRow />}
    </MovingList>
  );
}

const AddMachineRow = () => (
  <li className="flex min-h-15 items-center gap-3 py-2 text-sm">
    <Icon name="washing" />
    <span className="flex-1">Washing machine</span>
    <Button asChild variant="outline">
      <a href="#laundry-machine" aria-label="Add washing machine">
        Add
      </a>
    </Button>
  </li>
);

interface EntryStatusProps {
  entry: LaundryEntry;
  state: State;
  /** Also says what it is needed for. */
  isLong?: boolean;
}
function EntryStatus({ entry, state, isLong }: EntryStatusProps) {
  if (entry.run) {
    return <span className="text-[13px]">{describeRun(entry.run, state)}</span>;
  }
  const { due } = entry.load;
  return <LoadDeadline load={entry.wash} by={due?.by} reason={isLong ? due?.for : undefined} />;
}

const Pictures = ({ items, max, className }: { items: Item[]; max: number; className: string }) => (
  <span className="flex min-w-0 gap-1">
    {items.slice(0, max).map(item => (
      <span key={item.id} title={item.name} className={cn('block shrink-0 bg-tile p-1', className)}>
        <GarmentPicture
          item={item}
          width={240}
          alt=""
          className="size-full object-contain [&.photo]:object-cover"
        />
      </span>
    ))}
    {items.length > max && (
      <span className="grid w-7 shrink-0 place-items-center text-[13px] text-muted-foreground">
        +{items.length - max}
      </span>
    )}
  </span>
);

interface RowProps {
  entry: LaundryEntry;
  isOpen: boolean;
  status: ReactNode;
}

const WideRow = ({ entry, isOpen, status, onOpen }: RowProps & { onOpen: () => void }) => (
  <li>
    <button
      type="button"
      aria-pressed={isOpen}
      onClick={onOpen}
      className={cn(
        'grid min-h-[103px] w-full press-row grid-cols-[minmax(150px,240px)_minmax(0,1fr)_auto] items-center gap-x-4 px-3 py-3 text-left hover:bg-card',
        isOpen && 'bg-card',
      )}
    >
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-medium">{entry.name}</span>
        <span className="block text-sm text-muted-foreground">{describeSetting(entry.wash)}</span>
      </span>
      <Pictures items={entry.items} max={4} className="h-[78px] w-16" />
      <span className="max-w-32 text-right">{status}</span>
    </button>
  </li>
);

function PhoneRow({
  entry,
  isOpen,
  status,
  onToggle,
  children,
}: RowProps & { onToggle: () => void; children: ReactNode }) {
  const { row, noteTop } = useScrollOnOpen(isOpen);
  const toggle = () => {
    noteTop();
    onToggle();
  };
  return (
    <li ref={row} className="scroll-mt-16 scroll-mb-4 max-lg:scroll-mb-20">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        className="relative flex min-h-[72px] w-full press-row items-center justify-between gap-3 py-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium">{entry.name}</span>
          {status}
        </span>
        {/* they fade where they are, and the words get their room */}
        <span
          aria-hidden={isOpen}
          className={cn(
            'transition-opacity duration-200',
            isOpen && 'pointer-events-none absolute top-1/2 right-0 -translate-y-1/2 opacity-0',
          )}
        >
          <Pictures items={entry.items} max={3} className="h-14 w-11 p-0.5!" />
        </span>
      </button>
      <Reveal isText>{children && <div className="pb-5">{children}</div>}</Reveal>
    </li>
  );
}
