// What the two pickers of clothes share: search with the kinds below it, and boxes that are ticked.
import type { ReactNode } from 'react';
import type { Slot } from '../../../../shared/types.ts';
import { SearchField } from '../../components/SearchField.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { TALL_FIELD } from '../planning/control-classes.ts';
import { KIND_NAMES } from './kinds.ts';

/** Keeps its height while a search leaves less and less in it. */
export const PickGrid = ({ isEmpty, children }: { isEmpty: boolean; children: ReactNode }) => (
  <div className="grid min-h-[45dvh] grid-cols-2 content-start gap-x-2 gap-y-6 min-[430px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5">
    {children}
    {isEmpty && <EmptyState title="No results" drawing="searched" />}
  </div>
);

interface GarmentFinderProps<Kind extends Slot | ''> {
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
