// The outfits somebody saved, and the looks on the board they follow. A tap shows one in the second column.

import { useMemo, useState } from 'react';
import {
  countReady,
  type LookMatch,
  lookPieceName,
  outfitOf,
  SLOTS,
  slot,
  type WornLook,
  wearLook,
} from '../../../../shared/logic.ts';
import type { Item, SavedOutfit } from '../../../../shared/types.ts';
import { type LookBoard, type LookPiece, type SavedLook } from '../../../../shared/types.ts';
import { OutfitCollage } from '../../components/OutfitCollage.tsx';
import { PinPicture } from '../../components/RemotePicture.tsx';

import { SectionHeading } from '../../components/SectionHeading.tsx';
import { SIDE_COLUMN, SidePanel } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../lib/motion/moving.tsx';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { able } from '../../lib/words.ts';
import { LookActions, LookPanel } from './LookPanel.tsx';
import { LookPieces } from './LookPieces.tsx';
import { describeLook, findNotReady, findStyle } from './looks.ts';
import { MiniPicture } from './MiniPicture.tsx';

// One look from Pinterest beside the same look in own clean clothes: wear it, save it, or find what is missing.

/** Why an own piece is there. Nothing when it is simply the one in the picture. */
function describePiece(item: Item, { matches, added }: WornLook): string {
  if (added.includes(item)) {
    return 'Added';
  }
  const match = matches.find(one => one.item === item);
  if (match?.inLaundry) {
    return `${match.inLaundry.name} in laundry`;
  }
  return match?.isStandIn ? `Instead of ${lookPieceName(match.wanted).toLowerCase()}` : '';
}

function WearLookPanel({ look, close }: { look: SavedLook; close: () => void }) {
  const { s: state } = useApp();
  const worn = useMemo(() => wearLook(look, state), [look, state]);
  const missing = worn.matches.filter(match => !match.item);
  return (
    <SidePanel title="Wear this look" close={close}>
      <div className="grid grid-cols-2 gap-2">
        <span className="block aspect-[4/5] overflow-hidden bg-tile">
          <PinPicture look={look} />
        </span>
        {worn.items.length > 0 && (
          <span className="relative block aspect-[4/5] bg-tile" aria-hidden="true">
            <OutfitCollage outfit={outfitOf(worn.items)} pictureWidth={320} />
          </span>
        )}
      </div>
      {worn.items.length > 0 && (
        <>
          <LookActions look={{ items: worn.items, occ: look.style }} missing={[]} close={close} />
          <LookPieces
            items={worn.items}
            describe={item => describePiece(item, worn)}
            hasNotesBelow
          />
        </>
      )}
      {missing.length > 0 && <MissingPieces look={look} missing={missing} />}
    </SidePanel>
  );
}

function MissingPieces({ look, missing }: { look: SavedLook; missing: LookMatch[] }) {
  return (
    <section aria-label="Not in your clean clothes">
      <h3 className="mb-2 text-sm font-medium">Missing</h3>
      <ul className="divide-y border-y">
        {missing.map(({ wanted, inLaundry }) => (
          <MissingPiece
            key={wanted.type}
            look={look}
            piece={wanted}
            note={inLaundry && `${inLaundry.name} in laundry`}
          />
        ))}
      </ul>
    </section>
  );
}

interface MissingPieceProps {
  look: SavedLook;
  piece: LookPiece;
  /** Set when there is one that only has to be washed. */
  note?: string;
}

function MissingPiece({ look, piece, note }: MissingPieceProps) {
  const { s: state, act } = useApp();
  const name = lookPieceName(piece);
  const isSearching = state.notices.some(notice => notice.key === 'deals:running');
  const find = async () => {
    if (await act('POST', '/api/deals/run', { only: `look-${look.id}-${piece.type}` })) {
      go('wardrobe-wanted');
    }
  };
  return (
    <li className="flex min-h-14 items-center gap-3 text-sm">
      <span
        aria-hidden="true"
        className="size-6 shrink-0 rounded-full border"
        style={{ background: piece.hex }}
      />
      <span className="min-w-0 flex-1">
        {name}
        {note && <span className="block text-[13px] text-muted-foreground">{note}</span>}
      </span>
      {!note && able(state, 'search') && (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Find ${name.toLowerCase()}`}
          disabled={isSearching}
          onClick={find}
        >
          <Icon name="search" size={16} />
          Find
        </Button>
      )}
    </li>
  );
}

// The looks on the board that is followed, below the saved outfits. A tap shows the same look in own clothes.

interface BoardLooksProps {
  board: LookBoard;
  openId: string;
  onOpen: (id: string) => void;
}

function BoardLooks({ board, openId, onOpen }: BoardLooksProps) {
  const { s: state } = useApp();
  const { items, settings, now } = state;
  const ready = useMemo(
    () => countReady(board.looks, { items, settings, now }),
    [board.looks, items, settings, now],
  );
  const describe = ({ id }: SavedLook) => {
    const { have, of } = ready.get(id)!;
    return have === of ? 'All ready' : `${have} of ${of} ready`;
  };
  return (
    <section aria-label="Looks from Pinterest">
      <SectionHeading title="From Pinterest" note={board.name} />
      <MovingList className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
        {board.looks.map(look => (
          <li key={look.id}>
            <button
              type="button"
              aria-pressed={look.id === openId}
              onClick={() => onOpen(look.id)}
              className="group block w-full press-picture text-left"
            >
              <span className="mb-2 block aspect-[4/5] overflow-hidden bg-tile outline-offset-2 outline-foreground group-aria-pressed:outline-2">
                <PinPicture look={look} />
              </span>
              <span className="block text-[13px] text-muted-foreground">{describe(look)}</span>
            </button>
          </li>
        ))}
      </MovingList>
    </section>
  );
}

const MOST_PICTURES = 5;

interface OutfitProps {
  outfit: SavedOutfit;
  items: Item[];
  onOpen: () => void;
}

/** On a laptop: the outfit laid out, with its name below. */
function OutfitCard({ outfit, items, isOpen, onOpen }: OutfitProps & { isOpen: boolean }) {
  const { s: state } = useApp();
  return (
    <button
      type="button"
      aria-pressed={isOpen}
      onClick={onOpen}
      className="group w-full press-picture text-left"
    >
      <span
        aria-hidden="true"
        className="relative mb-2.5 block aspect-square bg-tile outline-offset-2 outline-foreground group-aria-pressed:outline-2"
      >
        <OutfitCollage outfit={outfitOf(items)} pictureWidth={320} />
      </span>
      <span className="block truncate text-[15px]">{outfit.name}</span>
      <span className="block truncate text-sm text-muted-foreground">
        {describeLook(items, state)}
      </span>
    </button>
  );
}

/** On a phone: the name, with the pieces side by side below. */
function OutfitRow({ outfit, items, onOpen }: OutfitProps) {
  const { s: state } = useApp();
  const worn = [...items].sort(
    (one, other) => SLOTS.indexOf(slot(one)) - SLOTS.indexOf(slot(other)),
  );
  const missing = findNotReady(worn, state);
  return (
    <button type="button" onClick={onOpen} className="w-full press-row py-4 text-left">
      <span className="mb-2 flex items-baseline justify-between gap-3">
        <span className="truncate text-[15px] font-medium">{outfit.name}</span>
        <span className="shrink-0 text-[13px] text-muted-foreground">
          {describeLook(worn, state)}
        </span>
      </span>
      <span className="grid grid-cols-5 gap-1 sm:grid-cols-8">
        {worn.slice(0, MOST_PICTURES).map(item => (
          <span key={item.id} className="block aspect-[5/6] bg-tile p-1 has-[.photo]:p-0">
            <MiniPicture item={item} width={240} isFaded={missing.includes(item)} />
          </span>
        ))}
      </span>
    </button>
  );
}

const NoOutfits = () => (
  <EmptyState title="No saved outfits" drawing="hangers">
    <Button href="#today">
      <Icon name="today" />
      Today
    </Button>
  </EmptyState>
);

export function OutfitsTab() {
  const { s: state, byId } = useApp();
  const { outfits, board } = state;
  const isWide = useWide();
  const [openId, setOpenId] = useState('');
  const looks = board?.looks ?? [];
  if (!outfits.length && !looks.length) {
    return <NoOutfits />;
  }
  const itemsOf = (outfit: SavedOutfit) => outfit.ids.flatMap(id => byId(id) ?? []);
  // on a laptop the second column always shows one of them
  const inColumn = isWide ? (outfits[0] ?? looks[0]).id : '';
  const isThere = [...outfits, ...looks].some(({ id }) => id === openId);
  const shownId = isThere ? openId : inColumn;
  const shown = outfits.find(({ id }) => id === shownId);
  const shownLook = looks.find(({ id }) => id === shownId);
  const items = shown && itemsOf(shown);
  const close = () => setOpenId('');
  return (
    <>
      <div>
        {outfits.length > 0 && (
          <MovingList
            className={isWide ? 'mt-4 grid grid-cols-2 gap-x-2 gap-y-6 xl:grid-cols-3' : 'divide-y'}
          >
            {outfits.map(outfit => {
              const props = { outfit, items: itemsOf(outfit), onOpen: () => setOpenId(outfit.id) };
              return (
                <li key={outfit.id}>
                  {isWide ? (
                    <OutfitCard {...props} isOpen={outfit === shown} />
                  ) : (
                    <OutfitRow {...props} />
                  )}
                </li>
              );
            })}
          </MovingList>
        )}
        {board && looks.length > 0 && (
          <div className={outfits.length ? 'mt-10' : 'mt-2'}>
            <BoardLooks board={board} openId={shownId} onOpen={setOpenId} />
          </div>
        )}
      </div>
      {(shown || shownLook) && (
        <div className={isWide ? SIDE_COLUMN : ''}>
          {shown && items && (
            <LookPanel
              key={shown.id}
              look={{ items, occ: findStyle(items), saved: shown }}
              title={shown.name}
              close={close}
              onDeleted={close}
            />
          )}
          {shownLook && <WearLookPanel key={shownLook.id} look={shownLook} close={close} />}
        </div>
      )}
    </>
  );
}
