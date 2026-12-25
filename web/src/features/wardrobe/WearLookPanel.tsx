// One look from Pinterest beside the same look in own clean clothes: wear it, save it, or find what is missing.
import { useMemo } from 'react';
import {
  type LookMatch,
  lookPieceName,
  outfitOf,
  type WornLook,
  wearLook,
} from '../../../../shared/logic.ts';
import type { Item, LookPiece, SavedLook } from '../../../../shared/types.ts';
import { OutfitCollage } from '../../components/OutfitCollage.tsx';
import { PinPicture } from '../../components/PinPicture.tsx';
import { SidePanel } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { LookActions } from './LookPanel.tsx';
import { LookPieces } from './LookPieces.tsx';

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

export function WearLookPanel({ look, close }: { look: SavedLook; close: () => void }) {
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
