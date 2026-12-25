import { memo } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { cn } from '../../lib/cn.ts';
import { pictureOf } from '../../lib/motion/shared-picture.ts';
import { TickMark } from './TickMark.tsx';

export interface ClothesCardProps {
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
export const ClothesCard = memo(function ClothesCard({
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
          className={cn(
            'size-full object-contain p-[7%] transition-opacity duration-300 [&.photo]:object-cover [&.photo]:p-0',
            isFaded && 'opacity-40',
          )}
        />
        {isPicking && <TickMark isOn={isOn} />}
      </span>
      <span className="block truncate text-sm">{item.name}</span>
      <span className="block min-h-5 truncate text-[13px] text-muted-foreground">{line}</span>
    </button>
  );
});
