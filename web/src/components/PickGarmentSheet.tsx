import { type ReactNode, useMemo, useState } from 'react';
import { kindOf } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { GarmentPicture } from './GarmentPicture.tsx';
import { EmptyState } from './ui/EmptyState.tsx';
import { Icon } from './ui/Icon.tsx';
import { Input } from './ui/input.tsx';
import { Sheet } from './ui/Sheet.tsx';
import { StateIcon } from './ui/StateIcon.tsx';

type MarkState = Parameters<typeof StateIcon>[0]['state'];

const MOST_SHOWN = 90;

export interface PickGarmentSheetProps {
  title: string;
  items: Item[];
  /** The line under the name. The default is the colour. */
  describe?: (item: Item) => string;
  /** An icon before that line. */
  getMark?: (item: Item) => MarkState | undefined;
  selectedId?: string;
  onPick: (item: Item) => void;
  close: () => void;
  /** Goes above the search field. */
  children?: ReactNode;
}

/** Choose one owned item: a search field and small boxes. */
export function PickGarmentSheet(props: PickGarmentSheetProps) {
  const { title, items, selectedId, close, children } = props;
  const [query, setQuery] = useState('');
  const found = useMemo(() => findItems(items, query), [items, query]);
  return (
    <Sheet title={title} close={close} isWide>
      {children}
      <SearchInput value={query} onChange={setQuery} />
      <div className="-m-1 grid max-h-[calc(92dvh-13rem)] grid-cols-3 content-start gap-x-2 gap-y-5 overflow-y-auto p-1 sm:grid-cols-5 lg:grid-cols-6">
        {found.slice(0, MOST_SHOWN).map(item => (
          <GarmentButton
            key={item.id}
            item={item}
            line={props.describe ? props.describe(item) : item.colour}
            mark={props.getMark?.(item)}
            isSelected={selectedId === undefined ? undefined : selectedId === item.id}
            onPick={props.onPick}
          />
        ))}
      </div>
      {!found.length && <EmptyState title="No items" drawing="searched" />}
    </Sheet>
  );
}

function findItems(items: Item[], query: string) {
  const words = query.trim().toLowerCase();
  if (!words) {
    return items;
  }
  return items.filter(item =>
    `${item.name} ${item.colour} ${item.brand} ${kindOf(item)}`.toLowerCase().includes(words),
  );
}

const SearchInput = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <label className="relative block">
    <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground">
      <Icon name="search" size={18} />
    </span>
    <Input
      type="search"
      aria-label="Search"
      placeholder="Search"
      autoComplete="off"
      className="h-11 pl-10 font-normal pointer-fine:h-9"
      value={value}
      onChange={event => onChange(event.target.value)}
    />
  </label>
);

interface GarmentButtonProps {
  item: Item;
  line: string;
  mark?: MarkState;
  /** Undefined where nothing is ever selected. */
  isSelected?: boolean;
  onPick: (item: Item) => void;
}

const GarmentButton = ({ item, line, mark, isSelected, onPick }: GarmentButtonProps) => (
  <button
    type="button"
    aria-pressed={isSelected}
    className="grid content-start text-left aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground"
    onClick={() => onPick(item)}
  >
    <span className="mb-1.5 block aspect-[4/5] overflow-hidden bg-tile">
      <GarmentPicture
        item={item}
        width={240}
        alt=""
        className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0"
      />
    </span>
    <span className="truncate text-[13px]">{item.name}</span>
    {line && (
      <span className="flex items-center gap-1 text-[13px] text-muted-foreground">
        {mark && <StateIcon state={mark} />}
        <span className="truncate">{line}</span>
      </span>
    )}
  </button>
);
