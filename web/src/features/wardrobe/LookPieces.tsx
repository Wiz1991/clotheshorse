import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { sortCoatDown } from './looks.ts';
import { MiniPicture } from './MiniPicture.tsx';

const ROW = 'flex min-h-18 w-full items-center gap-3 py-1.5 text-left no-underline';

interface LookPieceProps {
  item: Item;
  note: ReactNode;
  isFaded: boolean;
  hasNoteBelow: boolean;
  onSwap?: () => void;
}

function LookPiece({ item, note, isFaded, hasNoteBelow, onSwap }: LookPieceProps) {
  const content = (
    <>
      <span className="block h-16 w-13 shrink-0 bg-tile p-0.5 has-[.photo]:p-0">
        <MiniPicture item={item} width={160} isFaded={isFaded} />
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block truncate">{item.name}</span>
        {hasNoteBelow && note && (
          <span className="block text-[13px] text-muted-foreground">{note}</span>
        )}
      </span>
      <span className="text-[13px] text-muted-foreground">
        {onSwap ? 'Swap' : !hasNoteBelow && note}
      </span>
    </>
  );
  if (!onSwap) {
    return (
      <a href={linkToGarment(item)} className={ROW}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" aria-label={`Swap ${item.name}`} className={ROW} onClick={onSwap}>
      {content}
    </button>
  );
}

interface LookPiecesProps {
  items: Item[];
  describe: (item: Item) => ReactNode;
  isFaded?: (item: Item) => boolean;
  /** For notes that are longer than a word or two. */
  hasNotesBelow?: boolean;
  /** Changes a piece; without it a tap opens its page. */
  onSwap?: (item: Item) => void;
}

/** The pieces of an outfit, from the coat down. */
export const LookPieces = ({
  items,
  describe,
  isFaded,
  hasNotesBelow,
  onSwap,
}: LookPiecesProps) => (
  <ul className="divide-y border-t">
    {sortCoatDown(items).map(item => (
      <li key={item.id}>
        <LookPiece
          item={item}
          isFaded={!!isFaded?.(item)}
          note={describe(item)}
          hasNoteBelow={!!hasNotesBelow || !!onSwap}
          onSwap={onSwap && (() => onSwap(item))}
        />
      </li>
    ))}
  </ul>
);
