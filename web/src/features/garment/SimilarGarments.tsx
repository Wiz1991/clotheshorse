import { useMemo } from 'react';
import { similar } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { family } from '../../lib/colour.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { GarmentSection } from './GarmentSection.tsx';

const MOST = 6;

/** The same kind of piece in the same family of colours. */
export function SimilarGarments({ item }: { item: Item }) {
  const { s: state } = useApp();
  const twins = useMemo(() => {
    const isTwin = (other: Item) =>
      other.id !== item.id && similar(item, other) && family(item.hex) === family(other.hex);
    return state.items.filter(isTwin).slice(0, MOST);
  }, [state.items, item]);
  if (!twins.length) {
    return null;
  }
  return (
    <GarmentSection title="Similar">
      <ul className="flex flex-wrap gap-2">
        {twins.map(twin => (
          <li key={twin.id}>
            <a
              href={linkToGarment(twin)}
              aria-label={twin.name}
              title={twin.name}
              className="block h-20 w-17 bg-tile p-1"
            >
              <GarmentPicture
                item={twin}
                width={240}
                alt=""
                className="size-full object-contain [&.photo]:object-cover"
              />
            </a>
          </li>
        ))}
      </ul>
    </GarmentSection>
  );
}
