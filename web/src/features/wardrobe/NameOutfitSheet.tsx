import { useState } from 'react';
import type { Item, SavedOutfit } from '../../../../shared/types.ts';
import { Input } from '../../components/ui/input.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { suggestName } from './looks.ts';

interface NameOutfitSheetProps {
  items: Item[];
  /** Left out for an outfit that is not saved yet. */
  saved?: SavedOutfit;
  close: () => void;
}

/** The name of a saved outfit, new or changed. */
export function NameOutfitSheet({ items, saved, close }: NameOutfitSheetProps) {
  const { act } = useApp();
  const [name, setName] = useState(saved?.name ?? suggestName(items));
  const save = () =>
    saved
      ? act('PATCH', `/api/outfits/${encodeURIComponent(saved.id)}`, { name }, 'Saved')
      : act('POST', '/api/outfits', { name, ids: items.map(item => item.id) }, 'Saved');
  return (
    <Sheet
      title={saved ? 'Rename' : 'Save outfit'}
      close={close}
      onDo={save}
      isBlocked={!name.trim()}
    >
      <Input
        autoFocus
        aria-label="Name"
        autoComplete="off"
        maxLength={60}
        className="h-11"
        value={name}
        onFocus={event => event.target.select()}
        onChange={event => setName(event.target.value)}
      />
    </Sheet>
  );
}
