import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { cn } from '../../lib/cn.ts';

export interface GarmentStripProps {
  items: Item[];
  isBig?: boolean;
  /** One outfit, always in one row, small. */
  isRow?: boolean;
  max?: number;
  className?: string;
}

function getBoxSize({ isBig, isRow }: Pick<GarmentStripProps, 'isBig' | 'isRow'>) {
  if (isRow) {
    return 'aspect-[4/5] w-11 min-w-0';
  }
  return isBig ? 'h-20 w-16' : 'h-14 w-11';
}

/** Small pictures in a line. What does not fit under `max` is counted. */
export function GarmentStrip({ items, isBig, isRow, max = 99, className }: GarmentStripProps) {
  const box = cn(getBoxSize({ isBig, isRow }), 'block bg-tile p-0.5');
  const moreCount = items.length - max;
  return (
    <span
      className={cn('flex', !isRow && 'flex-wrap', 'gap-1', className)}
      role="img"
      aria-label={items.map(item => item.name).join(', ')}
    >
      {items.slice(0, max).map(item => (
        <span key={item.id} className={box} title={item.name}>
          <GarmentPicture
            item={item}
            width={isBig ? 240 : 160}
            alt=""
            className="size-full object-contain [&.photo]:object-cover"
          />
        </span>
      ))}
      {moreCount > 0 && (
        <span
          className={cn(
            isRow ? 'self-center' : 'h-14',
            'grid w-7 shrink-0 place-items-center text-[13px] text-muted-foreground',
          )}
        >
          +{moreCount}
        </span>
      )}
    </span>
  );
}
