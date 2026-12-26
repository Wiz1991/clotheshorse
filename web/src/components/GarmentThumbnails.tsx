import type { Item } from '../../../shared/types.ts';
import { cn } from '../lib/cn.ts';
import { GarmentPicture } from './GarmentPicture.tsx';

const ON_PHONE = 3;
const ON_WIDE = 5;

/** Small pictures in a row. Phones show three. */
export const GarmentThumbnails = ({ items }: { items: Item[] }) => (
  <div className="flex shrink-0 gap-1">
    {items.slice(0, ON_WIDE).map((item, index) => (
      <span
        key={item.id}
        className={cn(
          'h-14 w-11 bg-tile p-0.5 has-[.photo]:p-0',
          index >= ON_PHONE && 'max-sm:hidden',
        )}
        title={item.name}
      >
        <GarmentPicture item={item} width={160} className="size-full object-contain" />
      </span>
    ))}
    {items.length > ON_PHONE && (
      <span
        className={cn(
          'grid h-14 w-7 place-items-center text-[13px] text-muted-foreground',
          items.length <= ON_WIDE && 'sm:hidden',
        )}
      >
        <span className="sm:hidden">+{items.length - ON_PHONE}</span>
        <span className="max-sm:hidden">+{items.length - ON_WIDE}</span>
      </span>
    )}
  </div>
);
