import { clsx } from 'clsx';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';

const MOST = 3;

/** The first three pieces of a wash, and how many more there are. */
export const LaundryPictures = ({ items, className }: { items: Item[]; className: string }) => (
  <span className="flex min-w-0 gap-1 overflow-hidden">
    {items.slice(0, MOST).map(item => (
      <span
        key={item.id}
        className={clsx(
          'block min-w-0 bg-tile p-1 has-[.photo]:p-0 [&_.photo]:object-contain!',
          className,
        )}
        title={item.name}
      >
        <GarmentPicture item={item} width={240} className="size-full object-contain" />
      </span>
    ))}
    {items.length > MOST && (
      <span className="grid w-9 shrink-0 place-items-center text-lg">+{items.length - MOST}</span>
    )}
  </span>
);
