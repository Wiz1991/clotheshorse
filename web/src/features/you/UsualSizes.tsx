// The sizes somebody usually buys. The shop search and new clothes start from them.
import { useMemo, useRef, useState } from 'react';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Input } from '../../components/ui/input.tsx';
import { useApp } from '../../lib/store.tsx';
import { listSizeRows, type SizeRow } from './size-rows.ts';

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
