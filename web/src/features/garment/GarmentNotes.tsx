import { useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Textarea } from '../../components/ui/textarea.tsx';
import { useApp } from '../../lib/store.tsx';

/** Saved when the field is left. */
export function GarmentNotes({ item }: { item: Item }) {
  const { act } = useApp();
  const [draft, setDraft] = useState<string | null>(null);
  const saved = item.notes ?? '';
  const save = async () => {
    if (draft !== null && draft.trim() !== saved) {
      await act('PATCH', `/api/items/${item.id}`, { notes: draft.trim() }, 'Saved');
    }
    setDraft(null);
  };
  return (
    <Textarea
      aria-label="Notes"
      rows={2}
      maxLength={2000}
      placeholder="Notes"
      value={draft ?? saved}
      onChange={event => setDraft(event.target.value)}
      onBlur={save}
    />
  );
}
