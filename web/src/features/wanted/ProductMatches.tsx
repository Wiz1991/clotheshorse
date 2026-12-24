import { useMemo } from 'react';
import { sameColour } from '../../../../shared/stylist.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { listGoesWith } from './product-item.ts';

const MOST_ALIKE = 5;

/** What is owned already: the same kind in the same colour, and what it would be worn with. */
export function ProductMatches({ product }: { product: Item }) {
  const { s: state } = useApp();
  const { items } = state;
  const { type, hex } = product;
  const alike = useMemo(
    () =>
      items.filter(item => item.type === type && sameColour(item.hex, hex)).slice(0, MOST_ALIKE),
    [items, type, hex],
  );
  const goesWith = useMemo(() => listGoesWith(state, product), [items, type, hex]);
  return (
    <>
      <OwnedRow title="You own" items={alike} />
      <OwnedRow title="Goes with" items={goesWith} />
    </>
  );
}

function OwnedRow({ title, items }: { title: string; items: Item[] }) {
  if (!items.length) {
    return null;
  }
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <ul className="grid max-w-md grid-cols-5 gap-2" aria-label={title}>
        {items.map(item => (
          <li key={item.id}>
            <a
              href={linkToGarment(item)}
              title={item.name}
              aria-label={item.name}
              className="block aspect-[4/5] bg-tile"
            >
              <GarmentPicture
                item={item}
                width={240}
                alt=""
                className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0"
              />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
