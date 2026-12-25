// Everything owned: the list on the left, and beside it the piece that was tapped. On a phone that piece is a sheet. Several can be changed at once.
import { useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { SIDE_COLUMN } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Reveal } from '../../components/ui/Reveal.tsx';
import { cn } from '../../lib/cn.ts';
import { useMoves } from '../../lib/motion/use-moves.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { n as count } from '../../lib/words.ts';
import { ClothesCard } from './ClothesCard.tsx';
import { ClothesFilters } from './ClothesFilters.tsx';
import { ClothesToolbar } from './ClothesToolbar.tsx';
import { type ClothesView, describeInList, FRESH_VIEW } from './clothes-view.ts';
import { findNotReady } from './looks.ts';
import { PiecePanel } from './PiecePanel.tsx';
import { SelectionBar } from './SelectionBar.tsx';
import { TagSheet } from './TagSheet.tsx';
import { useBulkActions } from './use-bulk-actions.ts';
import { useClothesList } from './use-clothes-list.ts';
import { getKeptPlace, useKeptPlace } from './use-kept-place.ts';
import { useSelection } from './use-selection.ts';

/** About what is on the screen at once. */
const EAGER_PICTURES = 12;

interface ClothesGridProps {
  items: Item[];
  view: ClothesView;
  isWide: boolean;
  isPicking: boolean;
  isOn: (item: Item) => boolean;
  onTap: (item: Item, isRange: boolean) => void;
}
function ClothesGrid({ items, view, isWide, isPicking, isOn, onTap }: ClothesGridProps) {
  const { s: state } = useApp();
  const notReady = new Set(findNotReady(items, state));
  const grid = useMoves<HTMLDivElement>();
  return (
    <div
      ref={grid}
      className={cn(
        'grid gap-x-2 gap-y-4',
        isWide ? 'grid-cols-4 xl:grid-cols-6' : 'grid-cols-3 sm:grid-cols-5',
        isPicking && !isWide && 'pb-32',
      )}
    >
      {items.map((item, index) => (
        <ClothesCard
          key={item.id}
          item={item}
          line={describeInList(item, view.sort, state)}
          isPicking={isPicking}
          isOn={isOn(item)}
          isFaded={notReady.has(item)}
          onTap={onTap}
          isEager={index < EAGER_PICTURES}
        />
      ))}
    </div>
  );
}

const NoClothes = () => (
  <EmptyState title="No clothes yet" drawing="empty">
    <Button asChild>
      <a href="#add">
        <Icon name="plus" />
        Add clothes
      </a>
    </Button>
  </EmptyState>
);

export interface ClothesTabProps {
  view: ClothesView;
  change: (changes: Partial<ClothesView>) => void;
  /** Opened to search: the field gets the focus. */
  isSearching: boolean;
}

export function ClothesTab({ view, change, isSearching }: ClothesTabProps) {
  const { items } = useApp().s;
  const isWide = useWide();
  const [openId, setOpenId] = useState(() => (isWide && getKeptPlace()?.id) || '');
  const [isFiltering, setIsFiltering] = useState(false);
  const [isTagging, setIsTagging] = useState(false);
  const { shown, kindsOwned, coloursOwned } = useClothesList(view);
  useKeptPlace(view, openId);
  const { isPicking, selected, setSelected, start, stop, tap } = useSelection(shown, setOpenId);
  const chosen = items.filter(item => selected.has(item.id));
  const { mainActions, moreActions, changeTag } = useBulkActions(chosen, stop, () =>
    setIsTagging(true),
  );
  if (!items.length) {
    return <NoClothes />;
  }

  const openItem = items.find(item => item.id === openId) ?? (isWide ? shown[0] : undefined);
  const isAll = chosen.length === shown.length;
  const isOn = (item: Item) => (isPicking ? selected.has(item.id) : isWide && item === openItem);
  return (
    <>
      <div className="col-start-1 min-w-0">
        <ClothesToolbar
          view={view}
          change={change}
          hasFocus={isSearching}
          isWide={isWide}
          kinds={kindsOwned}
          isFiltering={isFiltering}
          onFilter={() => setIsFiltering(!isFiltering)}
          isPicking={isPicking}
          onSelect={isPicking ? stop : start}
        />
        <Reveal>
          {isFiltering && <ClothesFilters view={view} change={change} colours={coloursOwned} />}
        </Reveal>
        <span className="sr-only" role="status">
          {count(shown.length, 'item')}
        </span>
        {shown.length > 0 ? (
          <ClothesGrid
            items={shown}
            view={view}
            isWide={isWide}
            isPicking={isPicking}
            isOn={isOn}
            onTap={tap}
          />
        ) : (
          <EmptyState title="No results" drawing="searched">
            <Button variant="outline" onClick={() => change({ ...FRESH_VIEW, sort: view.sort })}>
              Clear filters
            </Button>
          </EmptyState>
        )}
      </div>
      {isPicking && (
        <SelectionBar
          isWide={isWide}
          count={chosen.length}
          isAll={isAll}
          onAll={() => setSelected(new Set(isAll ? [] : shown.map(item => item.id)))}
          mainActions={mainActions}
          moreActions={moreActions}
        />
      )}
      {!isPicking && openItem && (
        <div className={isWide ? SIDE_COLUMN : ''}>
          <PiecePanel key={openItem.id} item={openItem} close={() => setOpenId('')} />
        </div>
      )}
      {isTagging && (
        <TagSheet
          chosen={chosen}
          close={() => setIsTagging(false)}
          onChange={(tagChange, toast) => {
            setIsTagging(false);
            changeTag(tagChange, toast);
          }}
        />
      )}
    </>
  );
}
