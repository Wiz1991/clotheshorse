// Everything owned: the list on the left, and beside it the piece that was tapped. On a phone that piece is a sheet. Several can be changed at once.
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { SIDE_COLUMN } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingGrid } from '../../components/ui/MovingList.tsx';
import { Reveal } from '../../components/ui/Reveal.tsx';
import { cn } from '../../lib/cn.ts';
import { family } from '../../lib/colour.ts';
import { pictureOf } from '../../lib/motion/shared-picture.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { n as count } from '../../lib/words.ts';
import { ClothesFilters } from './ClothesFilters.tsx';
import { ClothesToolbar } from './ClothesToolbar.tsx';
import {
  type ClothesView,
  describeInList,
  FRESH_VIEW,
  filterClothes,
  listSearchWords,
  sortClothes,
} from './clothes-view.ts';
import { KIND_ORDER } from './kinds.ts';
import { findNotReady } from './looks.ts';
import { PiecePanel } from './PiecePanel.tsx';
import { SelectionBar } from './SelectionBar.tsx';
import { TagSheet } from './TagSheet.tsx';
import { TickMark } from './TickMark.tsx';
import { useBulkActions } from './use-bulk-actions.ts';
import { getKeptPlace, useKeptPlace } from './use-kept-place.ts';

// Several pieces at once: a tap ticks one, a tap with shift everything from the last one on.

const OPEN_LAYER = '[role=dialog],[role=menu],[role=listbox]';

function toggleId(selected: Set<string>, id: string) {
  const next = new Set(selected);
  if (!next.delete(id)) {
    next.add(id);
  }
  return next;
}

function addRange(selected: Set<string>, range: Item[]) {
  return new Set([...selected, ...range.map(item => item.id)]);
}

function useEscape(isActive: boolean, stop: () => void) {
  useEffect(() => {
    if (!isActive) {
      return;
    }
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector(OPEN_LAYER)) {
        stop();
      }
    };
    addEventListener('keydown', stopOnEscape);
    return () => removeEventListener('keydown', stopOnEscape);
  }, [isActive]);
}

/** `items`: the list in the order on screen. While nothing is being selected a tap opens the piece. */
function useSelection(items: Item[], open: (id: string) => void) {
  const [isPicking, setIsPicking] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const lastId = useRef<string | null>(null);
  const latest = useRef({ items, isPicking });
  latest.current = { items, isPicking };

  const stop = () => {
    setIsPicking(false);
    setSelected(new Set());
    lastId.current = null;
  };
  useEscape(isPicking, stop);

  // stays the same function, so that a tap does not redraw every card
  const tap = useCallback((item: Item, isRange: boolean) => {
    if (!latest.current.isPicking) {
      open(item.id);
      return;
    }
    const fromId = lastId.current;
    lastId.current = item.id;
    setSelected(before => {
      const list = latest.current.items;
      const from = list.findIndex(other => other.id === fromId);
      const to = list.findIndex(other => other.id === item.id);
      return isRange && from >= 0
        ? addRange(before, list.slice(Math.min(from, to), Math.max(from, to) + 1))
        : toggleId(before, item.id);
    });
  }, []);

  return { isPicking, selected, setSelected, start: () => setIsPicking(true), stop, tap };
}

interface ClothesCardProps {
  item: Item;
  /** A plain string, so scrolling and selecting redraw only the boxes that change. */
  line: string;
  isPicking: boolean;
  isOn: boolean;
  /** In the laundry or away: it steps back. */
  isFaded: boolean;
  isEager: boolean;
  onTap: (item: Item, isRange: boolean) => void;
}

/** A piece in the list of everything owned. */
const ClothesCard = memo(function ClothesCard({
  item,
  line,
  isPicking,
  isOn,
  isFaded,
  isEager,
  onTap,
}: ClothesCardProps) {
  return (
    <button
      type="button"
      data-id={item.id}
      aria-pressed={isOn}
      onClick={event => onTap(item, event.shiftKey)}
      className="group press-picture -m-1 block self-start p-1 text-left [content-visibility:auto] [contain-intrinsic-size:auto_220px]"
    >
      <span
        {...pictureOf(item.id)}
        className={cn(
          'relative mb-2 grid aspect-[8/9] place-items-center bg-tile',
          isOn && !isPicking && 'outline-2 outline-offset-1 outline-foreground',
        )}
      >
        <GarmentPicture
          item={item}
          width={480}
          alt=""
          isEager={isEager}
          isTile
          className={cn('transition-opacity duration-300', isFaded && 'opacity-40')}
        />
        {isPicking && <TickMark isOn={isOn} />}
      </span>
      <span className="block truncate text-sm">{item.name}</span>
      <span className="block min-h-5 truncate text-[13px] text-muted-foreground">{line}</span>
    </button>
  );
});

/** The pieces to show, in order, and the kinds and colours there are to choose from. */
function useClothesList(view: ClothesView) {
  const { s: state } = useApp();
  const { items } = state;
  const { kind, statuses, colours, sort } = view;
  const query = useDeferredValue(view.query.trim().toLowerCase());

  const searchWords = useMemo(
    () => new Map(items.map(item => [item.id, listSearchWords(item)])),
    [items],
  );
  const found = useMemo(
    () => filterClothes(state, { query, statuses, colours }, searchWords),
    [items, searchWords, query, statuses, colours, state.now, state.settings],
  );
  const shown = useMemo(() => {
    const ofKind = kind ? found.filter(item => slot(item) === kind) : found;
    return sortClothes(ofKind, sort, state);
  }, [found, kind, sort]);
  const kindsOwned = useMemo(
    () => KIND_ORDER.filter(other => items.some(item => slot(item) === other)),
    [items],
  );
  const coloursOwned = useMemo(() => new Set(items.map(item => family(item.hex))), [items]);
  return { shown, kindsOwned, coloursOwned };
}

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
  return (
    <MovingGrid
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
    </MovingGrid>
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

interface ClothesTabProps {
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
