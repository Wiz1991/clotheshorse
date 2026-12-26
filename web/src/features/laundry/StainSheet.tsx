// A stain, told by what made it. Below that is what to do before the wash.
import { useState } from 'react';
import { withoutOldStain } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import {
  STAIN_NAMES,
  STAINS,
  type Stain,
  stainOf,
  treatmentOf,
} from '../../../../shared/washing.ts';
import { Chip } from '../../components/ui/SegmentedControl.tsx';
import { Sheet, SheetInPlace } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { GarmentBox } from '../wardrobe/GarmentChoices.tsx';

interface StainSheetProps {
  /** With more than one, the person picks the piece first. */
  items: Item[];
  /** The piece goes in the laundry with it. */
  toLaundry?: boolean;
  onSaved?: (item: Item, stain: Stain | null) => void;
  close: () => void;
}

export function StainSheet({ items, toLaundry = false, onSaved, close }: StainSheetProps) {
  const { s: state, act } = useApp();
  // it may have dried since the page was loaded
  const findStain = (piece?: Item) =>
    (piece && stainOf(withoutOldStain(piece, Date.now(), state.settings))) ?? null;
  const [item, setItem] = useState(items.length === 1 ? items[0] : undefined);
  const [stain, setStain] = useState(findStain(item));
  const before = findStain(item);
  const pick = (picked: Item) => {
    setItem(picked);
    setStain(findStain(picked));
  };
  const save = async () => {
    const isSaved = await act(
      'POST',
      '/api/laundry/stain',
      { id: item!.id, stain, basket: toLaundry && !!stain },
      stain ? 'Saved' : 'Removed',
    );
    if (isSaved) {
      onSaved?.(item!, stain);
    }
    return isSaved;
  };
  return (
    // also over a sheet or a load that stands in the page
    <SheetInPlace value={false}>
      <Sheet title="Stain" close={close} onDo={save} isBlocked={!item || stain === before}>
        {items.length > 1 && (
          <div className="grid grid-cols-4 gap-2">
            {items.map(piece => (
              <GarmentBox
                key={piece.id}
                item={piece}
                isOn={piece.id === item?.id}
                onPick={() => pick(piece)}
              />
            ))}
          </div>
        )}
        {item && (
          <>
            <div role="group" aria-label="Stain" className="flex flex-wrap gap-2">
              {STAIN_NAMES.map(name => (
                <Chip
                  key={name}
                  isOn={name === stain}
                  onClick={() => setStain(name === stain ? null : name)}
                >
                  {STAINS[name].label}
                </Chip>
              ))}
            </div>
            {stain && <p className="text-[15px]">{treatmentOf(item, stain)}</p>}
          </>
        )}
      </Sheet>
    </SheetInPlace>
  );
}
