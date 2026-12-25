// What the two pickers of clothes share: search with the kinds below it, and boxes that are ticked.
import type { ReactNode } from 'react';
import type { Item, Slot } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { cn } from '../../lib/cn.ts';
import { TALL_FIELD } from '../planning/control-classes.ts';
import { KIND_NAMES } from './kinds.ts';
import { SearchField } from './SearchField.tsx';
import { TickMark } from './TickMark.tsx';

export interface PickBoxProps {
  item: Item;
  isOn: boolean;
  /** Under the name. The default is the colour. */
  line?: string;
  isRed?: boolean;
  isDisabled?: boolean;
  onTap: () => void;
}

/** A small product box with a tick. */
export const PickBox = ({ item, isOn, line, isRed, isDisabled, onTap }: PickBoxProps) => (
  <button
    type="button"
    aria-pressed={isOn}
    disabled={isDisabled}
    onClick={onTap}
    title={item.name}
    className="block w-full self-start text-left no-underline disabled:opacity-40"
  >
    <span className="relative mb-2 grid aspect-[4/5] place-items-center overflow-hidden bg-tile">
      <GarmentPicture
        item={item}
        width={480}
        alt=""
        className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0"
      />
      <TickMark isOn={isOn} />
    </span>
    <span className="block truncate text-sm">{item.name}</span>
    <span className={cn('block text-[13px]', isRed ? 'text-destructive' : 'text-muted-foreground')}>
      {line || item.colour}
    </span>
  </button>
);

/** Keeps its height while a search leaves less and less in it. */
export const PickGrid = ({ isEmpty, children }: { isEmpty: boolean; children: ReactNode }) => (
  <div className="grid min-h-[45dvh] grid-cols-2 content-start gap-x-2 gap-y-6 min-[430px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5">
    {children}
    {isEmpty && <EmptyState title="No results" drawing="searched" />}
  </div>
);

export interface GarmentFinderProps<Kind extends Slot | ''> {
  query: string;
  onQuery: (query: string) => void;
  /** An empty one stands for all kinds. */
  kinds: Kind[];
  /** None while searching: a search goes through every kind. */
  kind: Kind | null;
  onKind: (kind: Kind) => void;
}

export const GarmentFinder = <Kind extends Slot | ''>({
  query,
  onQuery,
  kinds,
  kind,
  onKind,
}: GarmentFinderProps<Kind>) => (
  <div className="grid gap-1">
    <SearchField
      className="block"
      inputClassName={`${TALL_FIELD} pl-10 font-normal`}
      value={query}
      onChange={onQuery}
    />
    <div
      className="-mx-5 flex gap-6 overflow-x-auto border-b px-5 [scrollbar-width:none]"
      role="group"
      aria-label="Kind"
    >
      {kinds.map(other => (
        <button
          type="button"
          key={other}
          aria-pressed={kind === other}
          onClick={() => {
            onQuery('');
            onKind(other);
          }}
          className="hit-x tab-ring group h-11 shrink-0 text-sm text-muted-foreground hover:text-foreground aria-pressed:text-foreground"
        >
          <span className="grid h-full items-center border-b border-transparent group-aria-pressed:border-foreground">
            {other ? KIND_NAMES[other as Slot] : 'All'}
          </span>
        </button>
      ))}
    </div>
  </div>
);
