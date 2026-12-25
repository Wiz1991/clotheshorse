// The first thing under You > Style: how Dresser would describe what this person wears, and what it learned from the finds they turned down. Both can be corrected.

import { useState } from 'react';
import type { FindsInfo } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Textarea } from '../../components/ui/input.tsx';
import { useFindsInfo } from '../../lib/finds.ts';
import { useApp } from '../../lib/store.tsx';
import { able, n as countWord } from '../../lib/words.ts';

type Style = FindsInfo['style'];

const LONGEST_STYLE = 600;

export function YourStyle() {
  const { s: state } = useApp();
  const info = useFindsInfo();
  const [isEditing, setIsEditing] = useState(false);
  if (!info || (!info.style && !info.lessons.length && !able(state, 'search'))) {
    return null;
  }
  const { style, lessons } = info;
  return (
    <section aria-label="Your style">
      <SectionHeading title="Your style" />
      {isEditing ? (
        <EditStyle style={style} close={() => setIsEditing(false)} />
      ) : (
        <StyleWords style={style} onEdit={() => setIsEditing(true)} />
      )}
      {lessons.length > 0 && <LearnedDislikes lessons={lessons} />}
    </section>
  );
}

const StyleWords = ({ style, onEdit }: { style: Style; onEdit: () => void }) => (
  <>
    {style && <p className="mb-2 text-sm">{style.words}</p>}
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-muted-foreground">{describeSource(style)}</span>
      <Button variant="outline" size="sm" onClick={onEdit}>
        <Icon name="edit" size={16} />
        {style ? 'Correct' : 'Describe it'}
      </Button>
    </div>
  </>
);

function describeSource(style: Style) {
  if (!style) {
    return 'Read from your photos at the first search for clothes';
  }
  return style.isCorrected
    ? 'In your words'
    : `From the pictures of ${countWord(style.pieces, 'piece')} you wear most`;
}

function EditStyle({ style, close }: { style: Style; close: () => void }) {
  const { act } = useApp();
  const [words, setWords] = useState(style?.words ?? '');
  /** Without words it is read from the photos again. */
  const save = async (text: string | null) => {
    if (await act('PATCH', '/api/finds/style', { words: text }, 'Saved')) {
      close();
    }
  };
  return (
    <form
      className="grid gap-2"
      onSubmit={event => {
        event.preventDefault();
        save(words.trim() || null);
      }}
    >
      <Textarea
        aria-label="Your style"
        rows={5}
        autoFocus
        maxLength={LONGEST_STYLE}
        value={words}
        onChange={event => setWords(event.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm">
          Save
        </Button>
        <Button variant="outline" size="sm" onClick={close}>
          Cancel
        </Button>
        {style?.isCorrected && (
          <Button variant="ghost" size="sm" onClick={() => save(null)}>
            Read from my photos
          </Button>
        )}
      </div>
    </form>
  );
}

/** What was turned down twice for the same reason. */
function LearnedDislikes({ lessons }: { lessons: FindsInfo['lessons'] }) {
  const { act } = useApp();
  const forget = (key: string) =>
    act('DELETE', `/api/finds/lessons/${encodeURIComponent(key)}`, undefined, 'Removed');
  return (
    <div className="mt-5">
      <h3 className="mb-2 text-sm font-medium">Fewer finds with</h3>
      <ul className="flex flex-wrap gap-2">
        {lessons.map(({ key, words }) => (
          <li
            key={key}
            className="inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9"
          >
            {words}
            <button
              type="button"
              aria-label={`Remove ${words}`}
              onClick={() => forget(key)}
              className="-my-px grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9"
            >
              <Icon name="close" size={16} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
