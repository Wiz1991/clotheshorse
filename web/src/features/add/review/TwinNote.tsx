import { GarmentPicture } from '../../../components/GarmentPicture.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { linkToGarment } from '../../../lib/garment.ts';
import type { Twin } from '../drafts/find-twin.ts';

export interface TwinNoteProps {
  twin: Twin;
  isBusy: boolean;
  onMerge: () => void;
}

/** It may be in the wardrobe already. Merging adds what is new to the piece that is there. */
export const TwinNote = ({ twin, isBusy, onMerge }: TwinNoteProps) => (
  <div className="flex items-center gap-3 rounded-md border p-3">
    <a
      href={linkToGarment(twin.item)}
      className="h-14 w-11 shrink-0 bg-tile"
      aria-label={`Open ${twin.item.name}`}
    >
      <GarmentPicture
        item={twin.item}
        width={160}
        alt=""
        className="size-full object-contain p-0.5"
      />
    </a>
    <div className="flex-1 text-sm">
      <p>{twin.sure ? 'Duplicate' : 'Similar item'}</p>
      <p className="truncate text-[13px] text-muted-foreground">
        {[twin.item.name, twin.item.size].filter(Boolean).join(' · ')}
      </p>
    </div>
    <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={onMerge}>
      Merge
    </Button>
  </div>
);
