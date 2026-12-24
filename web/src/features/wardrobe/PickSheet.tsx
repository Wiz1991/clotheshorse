import { useState } from 'react';
import { slot } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { SHEET_FOOTER } from '../planning/control-classes.ts';
import { createSearch } from './garment-search.ts';
import { KIND_ORDER } from './kinds.ts';
import { GarmentFinder, PickBox, PickGrid } from './PickerParts.tsx';
import { useSave } from './use-save.ts';

export interface PickSheetProps {
  title: string;
  items: Item[];
  /** Under the name of a piece, instead of its colour. */
  describe?: (item: Item) => { text: string; isRed?: boolean };
  onSave: (ids: string[]) => Promise<unknown>;
  close: () => void;
}

/** Any number of pieces: tick as many as wanted. */
export function PickSheet({ title, items, describe, onSave, close }: PickSheetProps) {
  const [ids, setIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Slot | ''>('');
  const { isBusy, run: save } = useSave(() => onSave(ids), close);
  const isFound = createSearch(query);
  const shown = items.filter(isFound ?? (item => !kind || slot(item) === kind));
  const kinds = KIND_ORDER.filter(other => items.some(item => slot(item) === other));
  const toggle = (id: string) =>
    setIds(ids.includes(id) ? ids.filter(other => other !== id) : [...ids, id]);
  return (
    <Sheet title={title} close={close} isWide>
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
            <PickBox
              key={item.id}
              item={item}
              isOn={ids.includes(item.id)}
              line={about?.text}
              isRed={about?.isRed}
              onTap={() => toggle(item.id)}
            />
          );
        })}
      </PickGrid>
      <div className={SHEET_FOOTER}>
        <p className="mr-auto text-sm" aria-live="polite">
          {ids.length} selected
        </p>
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button disabled={!ids.length || isBusy} onClick={save}>
          Add
        </Button>
      </div>
    </Sheet>
  );
}
