import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { cn } from '../../lib/cn.ts';

export interface MiniPictureProps {
  item: Item;
  width: number;
  /** Not clean or not here. */
  isFaded: boolean;
}

/** One piece of an outfit, small. It fills the box around it; the name stands beside it, so it has none. */
export const MiniPicture = ({ item, width, isFaded }: MiniPictureProps) => (
  <GarmentPicture
    item={item}
    width={width}
    alt=""
    className={cn('size-full object-contain [&.photo]:object-cover', isFaded && 'opacity-40')}
  />
);
