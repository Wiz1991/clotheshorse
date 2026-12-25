// One outfit in the week: in the column of its day on a laptop, in the row of its day on a phone.
import type { Item, State } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { cn } from '../../lib/cn.ts';
import { getOutfitNote } from './outfit-note.ts';
import type { DayOutfit } from './week.ts';

const MOST_PICTURES = 5;

const OutfitPicture = ({ item, className }: { item: Item; className: string }) => (
  <span className={cn('block bg-tile p-1', className)}>
    <GarmentPicture
      item={item}
      width={240}
      alt=""
      className="size-full object-contain [&.photo]:object-cover"
    />
  </span>
);

/** One outfit fills the column, more of them stand under each other with smaller pictures. */
function getPictureLayout(outfitCount: number) {
  if (outfitCount < 2) {
    return { columns: '', height: 'h-[102px]' };
  }
  return outfitCount < 3
    ? { columns: 'grid-cols-2', height: 'h-[76px]' }
    : { columns: 'grid-cols-3', height: 'h-12' };
}

export interface ColumnOutfitProps {
  outfit: DayOutfit;
  /** how many the day has */
  outfitCount: number;
  state: State;
  isOpen: boolean;
  onOpen: () => void;
}
export function ColumnOutfit({ outfit, outfitCount, state, isOpen, onOpen }: ColumnOutfitProps) {
  const note = getOutfitNote(outfit, state);
  const { columns, height } = getPictureLayout(outfitCount);
  return (
    <button
      type="button"
      aria-pressed={isOpen}
      onClick={onOpen}
      className="group block w-full press-row text-left"
    >
      <span
        className={cn(
          'block truncate text-sm font-medium underline-offset-4 group-hover:underline',
          outfit.kind === 'past' && 'text-muted-foreground',
        )}
      >
        {outfit.title}
      </span>
      <span
        className={cn(
          'mb-1.5 block min-h-5 truncate text-[13px]',
          note.isUrgent ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {note.text}
      </span>
      <span className={cn('grid gap-1', columns)}>
        {outfit.items.slice(0, MOST_PICTURES).map(item => (
          <OutfitPicture key={item.id} item={item} className={height} />
        ))}
      </span>
    </button>
  );
}

export type RowOutfitProps = Pick<ColumnOutfitProps, 'outfit' | 'state' | 'onOpen'>;
export function RowOutfit({ outfit, state, onOpen }: RowOutfitProps) {
  const note = getOutfitNote(outfit, state);
  return (
    <button type="button" onClick={onOpen} className="block w-full press-row text-left">
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span
          className={cn('truncate text-[15px]', outfit.kind === 'past' && 'text-muted-foreground')}
        >
          {outfit.title}
        </span>
        <span
          className={cn(
            'shrink-0 text-[13px]',
            note.isUrgent ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {note.text}
        </span>
      </span>
      <span className="flex gap-1">
        {outfit.items.slice(0, MOST_PICTURES).map(item => (
          <OutfitPicture key={item.id} item={item} className="h-[50px] w-[42px] p-0.5!" />
        ))}
      </span>
    </button>
  );
}
