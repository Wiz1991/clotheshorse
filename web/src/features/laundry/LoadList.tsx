import { type ReactNode, useEffect, useRef } from 'react';
import type { Item, State } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { LoadDeadline } from '../planning/LoadDeadline.tsx';
import type { LaundryEntry } from './laundry-entries.ts';
import { describeRun } from './run-text.ts';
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

export function LoadList({ entries, open, state, isWide, onChoose, renderDetails }: LoadListProps) {
  return (
    <ul className={cn('divide-y', isWide ? 'border-y' : 'border-b')} aria-label="Loads">
      {entries.map(entry => {
        const isOpen = entry === open;
        const row = { entry, isOpen, status: <EntryStatus entry={entry} state={state} /> };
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
    </ul>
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

function EntryStatus({ entry, state }: { entry: LaundryEntry; state: State }) {
  if (entry.run) {
    return <span className="text-[13px]">{describeRun(entry.run, state)}</span>;
  }
  return <LoadDeadline load={entry.wash} by={entry.load.due?.by} />;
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
        'grid min-h-[103px] w-full grid-cols-[minmax(150px,240px)_minmax(0,1fr)_auto] items-center gap-x-4 px-3 py-3 text-left hover:bg-card',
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

/** The one that was open above it closes, which would push this one out of sight. */
function useScrollOnOpen(isOpen: boolean) {
  const row = useRef<HTMLLIElement>(null);
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      row.current?.scrollIntoView({ block: 'start' });
    }
    wasOpen.current = isOpen;
  }, [isOpen]);
  return row;
}

function PhoneRow({
  entry,
  isOpen,
  status,
  onToggle,
  children,
}: RowProps & { onToggle: () => void; children: ReactNode }) {
  const row = useScrollOnOpen(isOpen);
  // an open load says by when it has to start itself
  const showsStatus = !(isOpen && entry.load);
  return (
    <li ref={row} className={cn('scroll-mt-16', isOpen && 'pb-5')}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex min-h-[72px] w-full items-center justify-between gap-3 py-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium">{entry.name}</span>
          {showsStatus && status}
        </span>
        {!isOpen && <Pictures items={entry.items} max={3} className="h-14 w-11 p-0.5!" />}
      </button>
      {children}
    </li>
  );
}
