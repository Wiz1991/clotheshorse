import { useState } from 'react';
import { slot } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { GarmentBox } from './GarmentChoices.tsx';
import { createSearch } from './garment-search.ts';
import { KIND_ORDER } from './kinds.ts';
import { GarmentFinder, PickGrid } from './PickerParts.tsx';

interface PickSheetProps {
  title: string;
  items: Item[];
  /** Under the name of a piece, instead of its colour. */
  describe?: (item: Item) => { text: string; isRed?: boolean };
  /** Ticked from the start. They stand first. */
  chosen?: string[];
  /** The word on the button. */
  action?: string;
  /** Fewer than this cannot be saved. */
  atLeast?: number;
  onSave: (ids: string[]) => Promise<unknown>;
  close: () => void;
}

/** Any number of pieces: tick as many as wanted. */
export function PickSheet({
  title,
  items,
  describe,
  chosen = [],
  action = 'Add',
  atLeast = 1,
  onSave,
  close,
}: PickSheetProps) {
  const [ids, setIds] = useState(chosen);
  // not again after each tick, or the pieces would jump
  const [first] = useState(new Set(chosen));
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Slot | ''>('');
  const isFound = createSearch(query);
  const shown = items
    .filter(isFound ?? (item => !kind || slot(item) === kind))
    .sort((one, other) => Number(first.has(other.id)) - Number(first.has(one.id)));
  const kinds = KIND_ORDER.filter(other => items.some(item => slot(item) === other));
  const toggle = (id: string) =>
    setIds(ids.includes(id) ? ids.filter(other => other !== id) : [...ids, id]);
  return (
    <Sheet
      title={title}
      close={close}
      isWide
      onDo={() => onSave(ids)}
      action={action}
      isBlocked={ids.length < atLeast}
      isEnterFree
      footer={
        <p className="mr-auto text-sm" aria-live="polite">
          {ids.length} selected
        </p>
      }
    >
      <GarmentFinder<Slot | ''>
        query={query}
        onQuery={setQuery}
        kinds={['', ...kinds]}
        kind={isFound ? null : kind}
        onKind={setKind}
      />
      <PickGrid isEmpty={!shown.length}>
        {shown.map(item => {
          const about = describe?.(item);
          return (
            <GarmentBox
              isTickable
              key={item.id}
              item={item}
              isOn={ids.includes(item.id)}
              line={about?.text}
              isRed={about?.isRed}
              onPick={() => toggle(item.id)}
            />
          );
        })}
      </PickGrid>
    </Sheet>
  );
}
