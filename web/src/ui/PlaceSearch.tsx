// Type a town, pick it from the list. Used by Settings and the welcome steps.
import { useEffect, useId, useRef, useState } from 'react';
import { findPlaces, type Place } from '../lib/place.ts';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';
export type { Place };
const where = (p: Place) => [p.region && p.region !== p.name && p.region, p.country].filter(Boolean).join(', ');
/** The town this device's clock is set to, for example London. Close enough to offer, never to assume. */
const clockTown = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return /^(Etc|UTC|GMT)/.test(z ?? 'UTC') ? '' : z.split('/').at(-1)!.replaceAll('_', ' '); };
export function PlaceSearch({ pick, suggest, auto }: { pick: (p: Place) => void; suggest?: boolean; auto?: boolean }) {
  const [q, setQ] = useState(''), [list, setList] = useState<Place[] | null>(null), [sel, setSel] = useState(0), [err, setErr] = useState(''), [near, setNear] = useState<Place | null>(null), [busy, setBusy] = useState(false), id = useId(), first = useRef(true), want = useRef(false);
  useEffect(() => { const t = suggest && clockTown(); if (t) findPlaces(t).then(l => setNear(l[0] ?? null), () => {}); }, [suggest]);
  useEffect(() => {
    if (first.current) { first.current = false; return; } const t = q.trim(); want.current = false; setErr(''); if (t.length < 2) { setList(null); setBusy(false); return; }
    const c = new AbortController(); setBusy(true); const w = setTimeout(() => findPlaces(t, c.signal).then(l => { setList(l.slice(0, 6)); setSel(0); setBusy(false); if (want.current && l[0]) pick(l[0]); }, e => { if (e.name !== 'AbortError') { setErr(e.message); setBusy(false); } }), 220);
    return () => { clearTimeout(w); c.abort(); };
  }, [q]);
  /** Typed but not tapped: the marked match, or the first one as soon as the list is there. */
  const use = () => { if (busy) want.current = true; else if (list?.length) pick(list[sel]); };
  const key = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); return use(); } if (!list?.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setSel(x => (x + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length); } };
  return <div className="grid justify-items-start gap-3">
    <div className="flex w-full items-center gap-2"><Input value={q} onChange={e => setQ(e.target.value)} onKeyDown={key} aria-label="Town" placeholder="Town" className="h-11" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" autoFocus={auto} role="combobox" aria-expanded={!!list?.length} aria-controls={id} aria-autocomplete="list" aria-activedescendant={list?.length ? `${id}-${sel}` : undefined} />{q.trim().length > 1 && <Button type="button" variant="outline" disabled={!busy && !list?.length} onClick={use}>Save</Button>}</div>
    {!!list?.length && <ul id={id} role="listbox" aria-label="Places" className="w-full divide-y border-y">{list.map((p, i) => <li key={`${p.lat},${p.lon}`} id={`${id}-${i}`} role="option" aria-selected={i === sel} onClick={() => pick(p)} onPointerMove={() => setSel(i)} className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-3 py-2 text-sm aria-selected:bg-muted"><span>{p.name}</span><span className="text-right text-[13px] text-muted-foreground">{where(p)}</span></li>)}</ul>}
    {list && !list.length && !busy && <p className="text-sm text-muted-foreground" role="status">No town found</p>}
    {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
    {near && !q && <Button type="button" variant="outline" size="sm" className="max-w-full" onClick={() => pick(near)}><span className="truncate">{near.name}{where(near) && `, ${where(near)}`}</span></Button>}
  </div>;
}
