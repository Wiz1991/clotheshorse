import { useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { LaundryButton } from '../../components/LaundryButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { pictureOf } from '../../lib/motion/shared-picture.ts';

const FEW = 6;

/** What was worn and is not in the laundry yet. */
export function WornItems({
  items,
  describe,
}: {
  items: Item[];
  describe: (item: Item) => string;
}) {
  const [showsAll, setShowsAll] = useState(false);
  const shown = showsAll ? items : items.slice(0, FEW);
  return (
    <section aria-label="Worn, not in the laundry">
      <h2 className="mb-3 text-base font-medium">Worn, not in the laundry</h2>
      <MovingList className="grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">
        {shown.map(item => (
          <WornItem key={item.id} item={item} note={describe(item)} />
        ))}
      </MovingList>
      {items.length > FEW && !showsAll && (
        <Button variant="outline" className="mt-5" onClick={() => setShowsAll(true)}>
          Show all
        </Button>
      )}
    </section>
  );
}

const WornItem = ({ item, note }: { item: Item; note: string }) => (
  <li className="min-w-0 text-[13px] leading-[18px]">
    <a href={`#item-${encodeURIComponent(item.id)}`} className="block press-picture no-underline">
      <span {...pictureOf(item.id)} className="mb-2 block h-32 bg-tile p-2.5 lg:h-[150px]">
        <GarmentPicture
          item={item}
          width={480}
          alt=""
          className="size-full object-contain [&.photo]:object-cover"
        />
      </span>
      <span className="block truncate lg:text-sm">{item.name}</span>
    </a>
    <span className="mb-2 block truncate text-muted-foreground">{note}</span>
    <LaundryButton item={item} size="default" className="w-full px-0!" />
  </li>
);
