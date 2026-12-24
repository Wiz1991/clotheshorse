import { useMemo, useState } from 'react';
import { OCC } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentThumbnails } from '../../components/GarmentThumbnails.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useApp } from '../../lib/store.tsx';
import { date } from '../../lib/words.ts';
import { GarmentSection } from './GarmentSection.tsx';

const AT_FIRST = 3;

/** The outings of this piece, with what else was worn. */
export function WearHistory({ item }: { item: Item }) {
  const { s: state, byId } = useApp();
  const [isAllShown, setIsAllShown] = useState(false);
  const outings = useMemo(
    () => state.log.filter(outing => outing.ids.includes(item.id)),
    [state.log, item.id],
  );
  if (!outings.length) {
    return null;
  }
  const findOthers = (ids: string[]) =>
    ids
      .filter(id => id !== item.id)
      .map(byId)
      .filter(other => !!other);
  return (
    <GarmentSection title="Worn with">
      <ul className="divide-y border-y">
        {(isAllShown ? outings : outings.slice(0, AT_FIRST)).map(outing => (
          <li key={outing.id} className="flex items-center gap-4 py-2">
            <span className="w-24 text-sm">
              {date(outing.at)}
              <span className="block text-[13px] text-muted-foreground">
                {OCC[outing.occ]?.label}
              </span>
            </span>
            <GarmentThumbnails items={findOthers(outing.ids)} />
          </li>
        ))}
      </ul>
      {outings.length > AT_FIRST && !isAllShown && (
        <Button
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() => setIsAllShown(true)}
        >
          Show all
        </Button>
      )}
    </GarmentSection>
  );
}
