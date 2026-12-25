// The outfits somebody saved. A tap shows one in the second column.
import { useState } from 'react';
import { outfitOf, pieces } from '../../../../shared/logic.ts';
import type { Item, SavedOutfit } from '../../../../shared/types.ts';
import { OutfitCollage } from '../../components/OutfitCollage.tsx';
import { SIDE_COLUMN } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { LookPanel } from './LookPanel.tsx';
import { describeLook, findNotReady, findStyle } from './looks.ts';
import { MiniPicture } from './MiniPicture.tsx';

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
  const worn = pieces(outfitOf(items));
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
          <span key={item.id} className="block aspect-[5/6] bg-tile p-1">
            <MiniPicture item={item} width={240} isFaded={missing.includes(item)} />
          </span>
        ))}
      </span>
    </button>
  );
}

const NoOutfits = () => (
  <EmptyState title="No saved outfits">
    <Button asChild>
      <a href="#today">
        <Icon name="today" />
        Today
      </a>
    </Button>
  </EmptyState>
);

export function OutfitsTab() {
  const { s: state, byId } = useApp();
  const { outfits } = state;
  const isWide = useWide();
  const [openId, setOpenId] = useState('');
  if (!outfits.length) {
    return <NoOutfits />;
  }
  const itemsOf = (outfit: SavedOutfit) => outfit.ids.flatMap(id => byId(id) ?? []);
  const shown = outfits.find(outfit => outfit.id === openId) ?? (isWide ? outfits[0] : undefined);
  const items = shown && itemsOf(shown);
  const close = () => setOpenId('');
  return (
    <>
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
      {shown && items && (
        <div className={isWide ? SIDE_COLUMN : ''}>
          <LookPanel
            key={shown.id}
            look={{ items, occ: findStyle(items), saved: shown }}
            title={shown.name}
            close={close}
            onDeleted={close}
          />
        </div>
      )}
    </>
  );
}
