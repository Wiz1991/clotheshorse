// The sizes somebody usually buys. The shop search and new clothes start from them.
import { useMemo, useRef, useState } from 'react';
import { SLOT_NAMES, slot, TYPES } from '../../../../shared/logic.ts';
import { type GarmentType, type Item, type State } from '../../../../shared/types.ts';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Input } from '../../components/ui/input.tsx';
import { useApp } from '../../lib/store.tsx';

interface SizeRow {
  /** A part of the wardrobe or a kind of garment: the key in `settings.sizes`. */
  key: string;
  label: string;
  /** The size of most pieces owned. */
  usual?: string;
}

const PARTS = ['top', 'mid', 'outer', 'full', 'bottom', 'shoes'] as const;

/** What most of the owned pieces are, leaving out guesses. */
function findCommonSize(items: Item[]): string | undefined {
  const counts = new Map<string, number>();
  for (const { size, src } of items) {
    if (size && src.size !== 'guess') {
      counts.set(size, (counts.get(size) ?? 0) + 1);
    }
  }
  const [common] = [...counts].sort(([, countA], [, countB]) => countB - countA);
  return common?.[0];
}

/** The kinds that are sized differently from the rest of their part, like jeans. */
function listOddKinds(items: Item[], common: string | undefined): SizeRow[] {
  return [...new Set(items.map(item => item.type))]
    .map(type => ({
      key: type,
      label: TYPES[type].label,
      usual: findCommonSize(items.filter(item => item.type === type)),
    }))
    .filter(row => row.usual && row.usual !== common);
}

/** One size for each part of the wardrobe, and one for each kind that has its own. */
function listSizeRows({ items, settings }: State): SizeRow[] {
  const rows: SizeRow[] = [];
  for (const part of PARTS) {
    const owned = items.filter(item => slot(item) === part);
    const hasNoDresses = !owned.length && !settings.sizes.full && settings.dept === 'men';
    if (part === 'full' && hasNoDresses) {
      continue;
    }
    const usual = findCommonSize(owned);
    rows.push({ key: part, label: SLOT_NAMES[part], usual }, ...listOddKinds(owned, usual));
  }
  for (const key of Object.keys(settings.sizes)) {
    if (key in TYPES && !rows.some(row => row.key === key)) {
      rows.push({ key, label: TYPES[key as GarmentType].label });
    }
  }
  return rows;
}

/** The only place for them, saved on leaving a field. An empty one shows the size of most pieces owned, which is what counts then. */
export function UsualSizes() {
  const { s: state, act } = useApp();
  // worked out once, so that no field moves away while they are being filled in
  const rows = useMemo(() => listSizeRows(state), []);
  // all of them are sent each time, so one that is still on its way must not be lost by the next
  const sizes = useRef(state.settings.sizes);
  const save = (key: string, size: string) => {
    const changed = Object.entries({ ...sizes.current, [key]: size });
    sizes.current = Object.fromEntries(changed.filter(([, value]) => value));
    return act('PATCH', '/api/settings', { sizes: sizes.current }, 'Saved');
  };
  return (
    <div className="grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-3">
      {rows.map(row => (
        <SizeField
          key={row.key}
          row={row}
          value={state.settings.sizes[row.key] ?? ''}
          onSave={size => save(row.key, size)}
        />
      ))}
    </div>
  );
}

interface SizeFieldProps {
  row: SizeRow;
  value: string;
  onSave: (size: string) => void;
}

function SizeField({ row, value, onSave }: SizeFieldProps) {
  const [text, setText] = useState(value);
  const saveChange = () => {
    if (text.trim() !== value) {
      onSave(text.trim());
    }
  };
  return (
    <Field label={row.label}>
      <Input
        className={FIELD_HEIGHT}
        value={text}
        maxLength={40}
        autoComplete="off"
        placeholder={row.usual}
        onChange={event => setText(event.target.value)}
        onBlur={saveChange}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.currentTarget.blur();
          }
        }}
      />
    </Field>
  );
}
