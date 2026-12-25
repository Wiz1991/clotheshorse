import type { Item } from '../../../shared/types.ts';
import { cn } from '../lib/cn.ts';
import { GarmentPicture } from './GarmentPicture.tsx';

interface GarmentThumbProps {
  item: Item;
  /** Its size and the room around the garment. */
  className: string;
  /** How wide the picture is asked from the server, in pixels. */
  width?: number;
  isFaded?: boolean;
  title?: string;
}

/** A garment in a small tile. Its name stands beside it. */
export const GarmentThumb = ({
  item,
  className,
  width = 160,
  isFaded,
  title,
}: GarmentThumbProps) => (
  <span className={cn('block shrink-0 bg-tile', className, isFaded && 'opacity-40')} title={title}>
    <GarmentPicture
      item={item}
      width={width}
      alt=""
      className="size-full object-contain [&.photo]:object-cover"
    />
  </span>
);
