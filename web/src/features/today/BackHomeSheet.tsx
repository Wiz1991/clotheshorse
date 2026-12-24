// Coming home: every piece that was worn is already sorted by its kind, so usually one tap on Done is all. The same sheet puts away an outfit that was changed for another one outside.
import { after, OCC } from '../../../../shared/logic.ts';
import type { Item, Outing } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { type Destination, useSorting } from './use-sorting.ts';

export interface BackHomeSheetProps {
  outing: Outing;
  close: () => void;
  onSaved?: () => void;
}

export function BackHomeSheet({ outing, close, onSaved }: BackHomeSheetProps) {
  const sorting = useSorting(outing, () => {
    close();
    onSaved?.();
  });
  return (
    <Sheet title={outing.end ? OCC[outing.occ].label : 'Back home'} close={close}>
      <ul className="divide-y border-y">
        {sorting.items.map(item => (
          <SortedPiece
            key={item.id}
            item={item}
            destination={sorting.getDestination(item)}
            onChoose={destination => sorting.choose(item, destination)}
          />
        ))}
      </ul>
      <SegmentedControl
        label="Weather"
        value={sorting.feeling}
        onChange={sorting.toggleFeeling}
        options={[
          ['cold', 'Too cold'],
          ['warm', 'Too warm'],
        ]}
      />
      <Button disabled={sorting.isBusy} className="w-full" onClick={sorting.save}>
        <Icon name="ok" />
        Done
      </Button>
    </Sheet>
  );
}

interface SortedPieceProps {
  item: Item;
  destination: Destination;
  onChoose: (destination: Destination) => void;
}

const SortedPiece = ({ item, destination, onChoose }: SortedPieceProps) => (
  <li className="flex min-h-18 items-center gap-3 py-2">
    <span className="block h-14 w-11 shrink-0 bg-tile p-0.5">
      <GarmentPicture
        item={item}
        width={160}
        alt=""
        className="size-full object-contain [&.photo]:object-cover"
      />
    </span>
    <span className="min-w-0 flex-1 text-[15px]">{item.name}</span>
    {after(item) === 'wardrobe' ? (
      <span className="text-sm text-muted-foreground">Keep</span>
    ) : (
      <SegmentedControl
        label={item.name}
        value={destination}
        onChange={onChoose}
        options={[
          ['worn', 'Keep'],
          ['basket', 'Laundry'],
        ]}
      />
    )}
  </li>
);
