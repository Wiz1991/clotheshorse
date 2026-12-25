import { useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Chip } from '../../components/ui/SegmentedControl.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import type { TagChange } from './use-bulk-actions.ts';

const LONGEST_TAG = 40;

interface TagSheetProps {
  chosen: Item[];
  close: () => void;
  onChange: (change: TagChange, toast: string) => void;
}

/** A tag for all chosen pieces: a new one, or one that is used already. */
export function TagSheet({ chosen, close, onChange }: TagSheetProps) {
  const { s: state } = useApp();
  const [text, setText] = useState('');
  const usedTags = [...new Set(state.items.flatMap(item => item.tags))].sort();
  const addTag = (typed: string) => {
    const tag = typed.trim().slice(0, LONGEST_TAG);
    if (tag) {
      onChange({ tag }, 'Tagged');
    }
  };
  return (
    <Sheet title="Tag" close={close}>
      <form
        className="flex gap-2"
        onSubmit={event => {
          event.preventDefault();
          addTag(text);
        }}
      >
        <Input
          autoFocus
          aria-label="Tag"
          autoCapitalize="none"
          maxLength={LONGEST_TAG}
          className="h-11 flex-1 pointer-fine:h-10"
          value={text}
          onChange={event => setText(event.target.value)}
          placeholder="holiday"
        />
        <Button type="submit" disabled={!text.trim()}>
          Add
        </Button>
      </form>
      {usedTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {usedTags.map(tag => {
            const isOn = chosen.every(item => item.tags.includes(tag));
            return (
              <Chip
                key={tag}
                isOn={isOn}
                label={isOn ? `Remove ${tag}` : `Add ${tag}`}
                onClick={() => (isOn ? onChange({ untag: tag }, 'Tag removed') : addTag(tag))}
              >
                {tag}
              </Chip>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}
