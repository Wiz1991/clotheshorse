import { type FormEvent, useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { clearEmptyFields } from './form/clear-empty-fields.ts';
import { GarmentForm } from './form/GarmentForm.tsx';

const listGuesses = (item: Item) =>
  Object.entries(item.src)
    .filter(([, source]) => source === 'guess')
    .map(([field]) => field);

/** The whole form as a page of its own, where the details were. */
export function EditGarment({ item, onDone }: { item: Item; onDone: () => void }) {
  const { act } = useApp();
  const [changes, setChanges] = useState<Partial<Item>>({});
  const edited = { ...item, ...changes };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const hasChanges = Object.keys(changes).length > 0;
    if (
      !hasChanges ||
      (await act('PATCH', `/api/items/${item.id}`, clearEmptyFields(changes), 'Saved'))
    ) {
      onDone();
    }
  };
  return (
    <form aria-label="Edit" className="mt-3 grid max-w-3xl gap-5" onSubmit={save}>
      <GarmentForm
        hasOwnPage
        value={edited}
        unsure={listGuesses(item)}
        onChange={change => setChanges(earlier => ({ ...earlier, ...change }))}
      />
      <div className="flex gap-2">
        <Button disabled={!edited.name.trim()}>
          <Icon name="ok" />
          Save
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
