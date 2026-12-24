import { useState } from 'react';
import { Textarea } from '../../components/ui/textarea.tsx';
import { useApp } from '../../lib/store.tsx';

const LONGEST_NOTE = 400;

/** What somebody likes to wear, in their own words. Saved when they leave the field. */
export function LikeToWear() {
  const { s: state, act } = useApp();
  const saved = state.settings.look.note ?? '';
  const [words, setWords] = useState(saved);
  const save = () => {
    const note = words.trim();
    if (note !== saved) {
      act('PATCH', '/api/settings', { look: { note: note || null } }, 'Saved');
    }
  };
  return (
    <label className="grid gap-1.5 text-sm">
      What you like to wear
      <Textarea
        value={words}
        maxLength={LONGEST_NOTE}
        rows={3}
        placeholder="Heavy cotton, nothing tight, no logos"
        onChange={event => setWords(event.target.value)}
        onBlur={save}
      />
    </label>
  );
}
