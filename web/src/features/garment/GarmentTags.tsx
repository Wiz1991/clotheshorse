import { type ChangeEvent, type FormEvent, type KeyboardEvent, useMemo, useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { useList } from '../../lib/list.ts';
import { useApp } from '../../lib/store.tsx';
import { REPLACE_TAG } from './replace-tag.ts';

const LONGEST = 40;
const SUGGESTIONS_ID = 'it-tags';

const Tag = ({ name, onRemove }: { name: string; onRemove: () => void }) => (
  <span className="inline-flex items-center rounded-md border pl-3 text-sm">
    {name}
    <button
      type="button"
      className="grid size-11 place-items-center pointer-fine:size-9 text-muted-foreground hover:text-foreground"
      aria-label={`Remove ${name}`}
      onClick={onRemove}
    >
      <Icon name="close" size={14} />
    </button>
  </span>
);

export function GarmentTags({ item }: { item: Item }) {
  const { s: state, act } = useApp();
  const [tags, changeTags] = useList(item.tags, (tags, text) =>
    act('PATCH', `/api/items/${item.id}`, { tags }, text),
  );
  const suggestions = useMemo(() => {
    const used = new Set(state.items.flatMap(other => other.tags));
    return [...used].filter(tag => tag !== REPLACE_TAG && !tags.includes(tag)).sort();
  }, [state.items, tags]);
  const add = (tag: string) => {
    if (!tags.includes(tag)) {
      changeTags(list => [...list.filter(other => other !== tag), tag], 'Tagged');
    }
  };
  const remove = (tag: string) =>
    changeTags(list => list.filter(other => other !== tag), 'Tag removed');
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Tags">
      {tags
        .filter(tag => tag !== REPLACE_TAG)
        .map(tag => (
          <Tag key={tag} name={tag} onRemove={() => remove(tag)} />
        ))}
      <NewTag suggestions={suggestions} onAdd={add} />
    </div>
  );
}

/** Enter, a comma or leaving the field adds what was typed. */
function NewTag({ suggestions, onAdd }: { suggestions: string[]; onAdd: (tag: string) => void }) {
  const [text, setText] = useState('');
  const add = (typed: string) => {
    const tag = typed.trim().replace(/,+$/, '').slice(0, LONGEST);
    setText('');
    if (tag) {
      onAdd(tag);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add(text);
  };
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setText(value);
    if (value.endsWith(',')) {
      setTimeout(() => add(value));
    }
  };
  /** Safari's list of suggestions can keep Enter for itself. The field is empty when the form took it. */
  const addAfterEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      setTimeout(() => field.value.trim() && add(field.value));
    }
  };
  return (
    <form className="w-32" onSubmit={submit}>
      <Input
        aria-label="Add tag"
        list={SUGGESTIONS_ID}
        autoCapitalize="none"
        autoComplete="off"
        enterKeyHint="done"
        maxLength={LONGEST}
        placeholder="Add tag"
        className="h-11 pointer-fine:h-9"
        value={text}
        onChange={change}
        onKeyDown={addAfterEnter}
        onBlur={() => text.trim() && add(text)}
      />
      <datalist id={SUGGESTIONS_ID}>
        {suggestions.map(tag => (
          <option key={tag} value={tag} />
        ))}
      </datalist>
    </form>
  );
}
