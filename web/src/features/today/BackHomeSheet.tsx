// Coming home: every piece that was worn is already sorted by its kind, so usually one tap on Done is all. The same sheet puts away an outfit that was changed for another one outside.

import { useState } from 'react';
import { after, OCC } from '../../../../shared/logic.ts';
import type { Item, Outing } from '../../../../shared/types.ts';
import { canTreatStain, STAINS, stainOf } from '../../../../shared/washing.ts';
import { GarmentThumb } from '../../components/GarmentThumb.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { StainSheet } from '../laundry/StainSheet.tsx';
import { type Destination, useSorting } from './use-sorting.ts';

interface BackHomeSheetProps {
  outing: Outing;
  close: () => void;
  onSaved?: () => void;
}

export function BackHomeSheet({ outing, close, onSaved }: BackHomeSheetProps) {
  const sorting = useSorting(outing, () => {
    close();
    onSaved?.();
  });
  const [hasStain, setHasStain] = useState(false);
  const washable = sorting.items.filter(canTreatStain);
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
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label="Weather"
          value={sorting.feeling}
          onChange={sorting.toggleFeeling}
          options={[
            ['cold', 'Too cold'],
            ['warm', 'Too warm'],
          ]}
        />
        {washable.length > 0 && (
          <Button variant="outline" className="font-normal" onClick={() => setHasStain(true)}>
            Stain
          </Button>
        )}
      </div>
      <Button disabled={sorting.isBusy} className="w-full" onClick={sorting.save}>
        <Icon name="ok" />
        Done
      </Button>
      {hasStain && (
        <StainSheet
          items={washable}
          onSaved={(item, stain) => stain && sorting.choose(item, 'basket')}
          close={() => setHasStain(false)}
        />
      )}
    </Sheet>
  );
}

function StainNote({ item }: { item: Item }) {
  const stain = stainOf(item);
  return (
    stain && (
      <span className="block text-[13px] text-muted-foreground">Stain, {STAINS[stain].label}</span>
    )
  );
}

interface SortedPieceProps {
  item: Item;
  destination: Destination;
  onChoose: (destination: Destination) => void;
}

const SortedPiece = ({ item, destination, onChoose }: SortedPieceProps) => (
  <li className="flex min-h-18 items-center gap-3 py-2">
    <GarmentThumb item={item} className="h-14 w-11 p-0.5" />
    <span className="min-w-0 flex-1 text-[15px]">
      {item.name}
      <StainNote item={item} />
    </span>
    {after(item) === 'wardrobe' && destination === 'worn' ? (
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
