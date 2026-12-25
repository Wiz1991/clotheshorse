import type { Slot } from '../../../../shared/types.ts';
import { SearchField } from '../../components/SearchField.tsx';
import { Button } from '../../components/ui/button.tsx';
import { type ClothesView, toggleIn } from './clothes-view.ts';
import { KIND_NAMES } from './kinds.ts';

const SMALL = 'h-11 shrink-0 font-normal pointer-fine:h-9';

interface WardrobeSearchProps {
  view: ClothesView;
  change: (changes: Partial<ClothesView>) => void;
  hasFocus: boolean;
}
export const WardrobeSearch = ({ view, change, hasFocus }: WardrobeSearchProps) => (
  <SearchField
    className="min-w-0 flex-1"
    inputClassName="h-11 pl-10"
    hasFocus={hasFocus}
    value={view.query}
    onChange={query => change({ query })}
  />
);

interface FilterButtonProps {
  view: ClothesView;
  isOpen: boolean;
  onClick: () => void;
}
function FilterButton({ view, isOpen, onClick }: FilterButtonProps) {
  const count = view.statuses.length + view.colours.length;
  return (
    <Button
      variant={isOpen ? 'default' : 'outline'}
      className={SMALL}
      aria-expanded={isOpen}
      onClick={onClick}
    >
      Filter{count > 0 && ` (${count})`}
    </Button>
  );
}

function CleanButton({ view, change }: Pick<WardrobeSearchProps, 'view' | 'change'>) {
  const isOn = view.statuses.includes('ready');
  return (
    <Button
      variant={isOn ? 'default' : 'outline'}
      className={SMALL}
      aria-pressed={isOn}
      onClick={() => change({ statuses: toggleIn(view.statuses, 'ready') })}
    >
      Clean
    </Button>
  );
}

interface KindButtonProps {
  kind: Slot | '';
  isOn: boolean;
  onClick: () => void;
}
const KindButton = ({ kind, isOn, onClick }: KindButtonProps) => (
  <button
    type="button"
    aria-pressed={isOn}
    onClick={onClick}
    className="h-11 min-w-11 shrink-0 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 aria-pressed:bg-accent aria-pressed:text-foreground pointer-fine:h-9"
  >
    {kind ? KIND_NAMES[kind] : 'All'}
  </button>
);

interface ClothesToolbarProps extends WardrobeSearchProps {
  isWide: boolean;
  /** The kinds that are in the wardrobe. */
  kinds: Slot[];
  isFiltering: boolean;
  onFilter: () => void;
  isPicking: boolean;
  onSelect: () => void;
}

/** Search stands here only on a phone; on a laptop it is beside the tabs. */
export function ClothesToolbar({
  view,
  change,
  hasFocus,
  isWide,
  kinds,
  isFiltering,
  onFilter,
  isPicking,
  onSelect,
}: ClothesToolbarProps) {
  const filterButton = <FilterButton view={view} isOpen={isFiltering} onClick={onFilter} />;
  return (
    <>
      {!isWide && (
        <div className="mb-2 flex gap-2">
          <WardrobeSearch view={view} change={change} hasFocus={hasFocus} />
          {filterButton}
        </div>
      )}
      <div className="flex min-h-14 items-center gap-2">
        <div
          className="-ml-4 flex flex-1 overflow-x-auto pl-4 [scrollbar-width:none] lg:ml-0 lg:pl-0"
          role="group"
          aria-label="Kind"
        >
          {(['', ...kinds] as const).map(kind => (
            <KindButton
              key={kind}
              kind={kind}
              isOn={view.kind === kind}
              onClick={() => change({ kind })}
            />
          ))}
        </div>
        {isWide && (
          <>
            {filterButton}
            <CleanButton view={view} change={change} />
          </>
        )}
        <Button variant="outline" className={SMALL} aria-pressed={isPicking} onClick={onSelect}>
          {isPicking ? 'Cancel' : 'Select'}
        </Button>
      </div>
    </>
  );
}
