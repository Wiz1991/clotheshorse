// What somebody likes to wear, asked once at the first start. All of it is also under You > Style.
import { useState } from 'react';
import { useApp } from '../lib/store.tsx';
import { LikedLooks } from './LikedLooks.tsx';
import { Textarea } from './shadcn/textarea.tsx';
import { StylistAdvice } from './StylistAdvice.tsx';

const LONGEST_NOTE = 400;

export function StyleStep() {
  const { s } = useApp();
  return (
    <div className="grid gap-8">
      <LikeToWear key={s.settings.look.note} />
      <LikedLooks />
      {s.bodyPhotos.length > 0 && <StylistAdvice short />}
    </div>
  );
}

export function LikeToWear() {
  const { s, act } = useApp();
  const saved = s.settings.look.note ?? '';
  const [words, setWords] = useState(saved);
  const save = () => {
    const note = words.trim();
    if (note !== saved) act('PATCH', '/api/settings', { look: { note: note || null } }, 'Saved');
  };
  return (
    <label className="grid gap-1.5 text-sm">
      What you like to wear
      <Textarea value={words} maxLength={LONGEST_NOTE} rows={3} placeholder="Heavy cotton, nothing tight, no logos" onChange={event => setWords(event.target.value)} onBlur={save} />
    </label>
  );
}
