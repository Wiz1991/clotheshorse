// The pieces of an outfit, large. The picture is the button: a tap swaps that piece.
import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { cn } from '../../lib/cn.ts';
import { pictureOf } from '../../lib/motion/shared-picture.ts';
import { useMoves } from '../../lib/motion/use-moves.ts';
import { GarmentPicture } from '../GarmentPicture.tsx';
import { Icon } from '../ui/Icon.tsx';

/** For the tiles, and an `AddTile` after them. */
export function OutfitGrid({ children }: { children: ReactNode }) {
  const grid = useMoves<HTMLDivElement>();
  return (
    <div ref={grid} className="grid grid-cols-6 items-start gap-x-2 gap-y-2.5 sm:gap-y-4">
      {children}
    </div>
  );
}

const HALF_WIDTH = 'col-span-3 [--h:186px]';
const HALF_WIDTH_OF_FIVE = 'col-span-3 [--h:176px]';
const THIRD_WIDTH = 'col-span-2 [--h:122px]';

/** Up to four pieces two by two, five as two large and three small, more in threes. */
function getPhoneSize(count: number, index: number) {
  if (count < 5) {
    return HALF_WIDTH;
  }
  return count === 5 && index < 2 ? HALF_WIDTH_OF_FIVE : THIRD_WIDTH;
}

export interface OutfitTileProps {
  item: Item;
  /** How many there are, and which one this is. */
  count: number;
  index: number;
  note?: string;
  isFaded?: boolean;
  onOpen?: () => void;
  /** It is being swapped. */
  isOpen?: boolean;
}

export function OutfitTile(props: OutfitTileProps) {
  const { item, count, index, onOpen, isOpen } = props;
  // on anything wider than a phone always three across
  const className = `min-w-0 text-left ${getPhoneSize(count, index)} sm:col-span-2 sm:[--h:clamp(220px,30vw,306px)]`;
  if (!onOpen) {
    return (
      <div className={className}>
        <TileContent {...props} />
      </div>
    );
  }
  return (
    <button
      type="button"
      className={`press-picture ${className}`}
      aria-label={`Change ${item.name}`}
      aria-expanded={isOpen}
      onClick={onOpen}
    >
      <TileContent {...props} />
    </button>
  );
}

const TileContent = ({ item, note, isFaded, isOpen }: OutfitTileProps) => (
  <>
    <span
      {...pictureOf(item.id)}
      className={cn(
        'block h-(--h) bg-tile p-2.5 sm:p-4 [&:has(.photo)]:p-0',
        isOpen && 'outline-2 outline-offset-2 outline-foreground',
      )}
    >
      <GarmentPicture
        item={item}
        width={640}
        alt=""
        isEager
        className={cn(
          'size-full object-contain transition-opacity duration-300 [&.photo]:object-cover',
          isFaded && 'opacity-40',
        )}
      />
    </span>
    <span className="mt-2 block truncate text-sm leading-[18px] sm:text-[15px] sm:leading-5">
      {item.name}
    </span>
    <span className="block min-h-[18px] truncate text-[13px] leading-[18px] text-muted-foreground sm:text-sm">
      {note}
    </span>
  </>
);

/** The free place beside the clothes for at home. */
export const AddTile = ({ onOpen }: { onOpen: () => void }) => (
  <button
    type="button"
    onClick={onOpen}
    className="col-span-6 flex min-h-12 press items-center justify-center gap-2 rounded-md border text-sm font-medium hover:bg-accent sm:col-span-2 sm:min-h-[clamp(220px,30vw,306px)] sm:rounded-none sm:border-dashed sm:font-normal sm:text-muted-foreground"
  >
    <Icon name="plus" size={18} />
    Add
  </button>
);
