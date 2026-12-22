// The sizes somebody usually buys. The shop search and new clothes start from them.
import { useMemo, useState } from 'react';
import { SLOT_NAMES, slot, TYPES } from '../../../shared/logic.ts';
import type { GarmentType, Item, State } from '../../../shared/types.ts';
import { useApp } from '../lib/store.tsx';
import { Field, Sheet } from './kit.tsx';
import { Button } from './shadcn/button.tsx';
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
/** The only place for them. An empty field shows the size of most pieces owned, which is what counts then. */
export function SizesSheet({ close }: { close: () => void }) {
  const { s, act } = useApp(), t = s.settings, [v, set] = useState(t.sizes), [busy, setBusy] = useState(false), rows = useMemo(() => sizeRows(s), []);
  const save = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); const r = await act('PATCH', '/api/settings', { sizes: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]).filter(x => x[1])) }, 'Saved'); setBusy(false); if (r) close(); };
  return <Sheet title="Sizes" close={close}><form className="grid gap-5" onSubmit={save}><div className="grid grid-cols-2 gap-4">{rows.map(([k, label, eg]) => <Field key={k} label={label}><Input className="h-11 pointer-fine:h-9" value={v[k] ?? ''} maxLength={40} autoComplete="off" placeholder={eg} onChange={e => set({ ...v, [k]: e.target.value })} /></Field>)}</div><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button disabled={busy}>Save</Button></div></form></Sheet>;
}
/** One line with the sizes and a way to change them. */
export function UsualSizes() {
  const { s } = useApp(), [open, set] = useState(false), all = [...new Set(Object.values(s.settings.sizes))].filter(Boolean).join(', ');
  return <div className="flex min-h-14 items-center justify-between gap-4 border-b py-2"><div className="text-sm">Usual sizes{all && <p className="text-[13px] text-muted-foreground">{all}</p>}</div><Button type="button" variant="outline" size="sm" aria-label="Edit usual sizes" onClick={() => set(true)}>{all ? 'Edit' : 'Add'}</Button>{open && <SizesSheet close={() => set(false)} />}</div>;
}
