// The sizes somebody usually buys. The shop search and new clothes start from them.
import { useMemo, useRef, useState } from 'react';
import { SLOT_NAMES, slot, TYPES } from '../../../shared/logic.ts';
import type { GarmentType, Item, State } from '../../../shared/types.ts';
import { useApp } from '../lib/store.tsx';
import { Field } from './kit.tsx';
import { Input } from './shadcn/input.tsx';

/** What most of the owned pieces are, leaving out guesses. */
const commonest = (items: Item[]) => { const m = new Map<string, number>(); for (const i of items) if (i.size && i.src.size !== 'guess') m.set(i.size, (m.get(i.size) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0]; };
/** One size for each part of the wardrobe. A kind that is sized differently from the rest, like jeans, gets its own. */
function sizeRows(s: State): [key: string, label: string, usual?: string][] {
  const out: [string, string, string?][] = [], t = s.settings;
  for (const k of ['top', 'mid', 'outer', 'full', 'bottom', 'shoes'] as const) { const own = s.items.filter(i => slot(i) === k); if (k === 'full' && !own.length && !t.sizes.full && t.dept === 'men') continue; const all = commonest(own); out.push([k, SLOT_NAMES[k], all]);
    for (const x of new Set(own.map(i => i.type))) { const c = commonest(own.filter(i => i.type === x)); if (c && c !== all) out.push([x, TYPES[x].label, c]); } }
  for (const k of Object.keys(t.sizes)) if (!out.some(x => x[0] === k) && k in TYPES) out.push([k, TYPES[k as GarmentType].label]); return out;
}
function SizeField({ label, value, example, save }: { label: string; value: string; example?: string; save: (size: string) => void }) {
  const [text, setText] = useState(value);
  const done = () => { if (text.trim() !== value) save(text.trim()); };
  return <Field label={label}><Input className="h-11 pointer-fine:h-9" value={text} maxLength={40} autoComplete="off" placeholder={example} onChange={event => setText(event.target.value)} onBlur={done} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} /></Field>;
}
/** The only place for them, saved on leaving a field. An empty one shows the size of most pieces owned, which is what counts then. */
export function UsualSizes() {
  const { s, act } = useApp();
  const rows = useMemo(() => sizeRows(s), []);
  // all of them are sent each time, so one that is still on its way must not be lost by the next
  const sizes = useRef(s.settings.sizes);
  const save = (key: string, size: string) => {
    sizes.current = Object.fromEntries(Object.entries({ ...sizes.current, [key]: size }).filter(([, value]) => value));
    return act('PATCH', '/api/settings', { sizes: sizes.current }, 'Saved');
  };
  return <div className="grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-3">{rows.map(([key, label, example]) => <SizeField key={key} label={label} value={s.settings.sizes[key] ?? ''} example={example} save={size => save(key, size)} />)}</div>;
}
