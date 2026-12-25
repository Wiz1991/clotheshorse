import { type FormEvent, useState } from 'react';
import type { Item, SavedOutfit } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { suggestName } from './looks.ts';
import { useSave } from './use-save.ts';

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
  const { isBusy, run } = useSave(
    () =>
      saved
        ? act('PATCH', `/api/outfits/${encodeURIComponent(saved.id)}`, { name }, 'Saved')
        : act('POST', '/api/outfits', { name, ids: items.map(item => item.id) }, 'Saved'),
    close,
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    run();
  };
  return (
    <Sheet title={saved ? 'Rename' : 'Save outfit'} close={close}>
      <form className="flex gap-2" onSubmit={submit}>
        <Input
          autoFocus
          aria-label="Name"
          autoComplete="off"
          maxLength={60}
          className="h-11 flex-1"
          value={name}
          onFocus={event => event.target.select()}
          onChange={event => setName(event.target.value)}
        />
        <Button type="submit" disabled={isBusy || !name.trim()}>
          <Icon name="ok" />
          Save
        </Button>
      </form>
    </Sheet>
  );
}
