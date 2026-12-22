// Choosing clothes: the pieces of one outfit (PiecePicker), or any number of pieces (PickSheet).
import { useMemo, useState } from 'react';
import type { Item, Slot } from '../../../shared/types.ts';
import { pieces, score, slot, upper, type Avail, type Ctx, type Outfit } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { Icon, Pic, Sheet } from './kit.tsx';
import { href } from './Pieces.tsx';
import { FOOT, Strip, TALL, availWords, dueSoon } from './PlanBits.tsx';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';

const NAMES: Record<Slot, string> = { top: 'Tops', mid: 'Knitwear', outer: 'Coats', full: 'Dresses', bottom: 'Trousers', shoes: 'Shoes', extra: 'Accessories', base: 'Sleep and swim' }, ORDER = Object.keys(NAMES) as Slot[];
const finds = (q: string) => { const ws = q.trim().toLowerCase().split(/\s+/).filter(Boolean); return ws.length ? (i: Item) => { const t = `${i.name} ${i.colour} ${i.brand} ${i.type}`.toLowerCase(); return ws.every(w => t.includes(w)); } : null; };

/** A small product box. With `tap` it is ticked instead of opened. `fade`: what is ticked is dealt with and steps back. */
export function PickBox({ i, on, tap, line, red, off, fade }: { i: Item; on?: boolean; tap?: () => void; line?: string; red?: boolean; off?: boolean; fade?: boolean }) {
  const body = <><span className="relative mb-2 grid aspect-[4/5] place-items-center overflow-hidden bg-tile"><Pic item={i} w={480} alt="" className={'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0' + (fade && on ? ' opacity-40' : '')} />{tap && <span className={'absolute top-2 left-2 grid size-6 place-items-center rounded-full border border-neutral-900 ' + (on ? 'bg-neutral-900 text-white' : 'bg-white text-transparent')}><Icon k="ok" size={14} /></span>}</span>
    <span className="block truncate text-sm">{i.name}</span><span className={'block text-[13px] ' + (red ? 'text-destructive' : 'text-muted-foreground')}>{line || i.colour}</span></>, c = 'block w-full self-start text-left no-underline ';
  return tap ? <button type="button" aria-pressed={on} disabled={off} onClick={tap} title={i.name} className={c + 'disabled:opacity-40'}>{body}</button> : <a href={href(i)} title={i.name} className={c}>{body}</a>;
}
const Grid = 'grid min-h-[45dvh] grid-cols-2 content-start gap-x-2 gap-y-6 min-[430px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5';
function Finder({ q, setQ, kinds, on, set }: { q: string; setQ: (q: string) => void; kinds: (Slot | '')[]; on: Slot | '' | null; set: (k: Slot | '') => void }) {
  return <div className="grid gap-1"><label className="relative block"><span className="sr-only">Search</span><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground"><Icon k="search" size={18} /></span><Input type="search" enterKeyHint="search" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Search" className={TALL + ' pl-10 font-normal'} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} /></label>
    <div className="-mx-5 flex gap-6 overflow-x-auto border-b px-5 [scrollbar-width:none]" role="group" aria-label="Kind">{kinds.map(k => <button type="button" key={k} aria-pressed={on === k} onClick={() => { setQ(''); set(k); }} className="hit-x tab-ring group h-11 shrink-0 text-sm text-muted-foreground hover:text-foreground aria-pressed:text-foreground"><span className="grid h-full items-center border-b border-transparent group-aria-pressed:border-foreground">{k ? NAMES[k] : 'All'}</span></button>)}</div></div>;
}
const None = () => <p className="col-span-full py-10 text-center text-sm text-muted-foreground">No results</p>;

/** Put one piece in, and take out what cannot be worn with it. */
const swap = (o: Outfit, k: Slot, i: Item | null): Outfit => { const x = { ...o }; if (i) x[k] = i; else delete x[k]; if (i && k === 'full') { delete x.top; delete x.bottom; } if (i && (k === 'top' || k === 'bottom')) delete x.full; return x; };
/** One piece per kind. Tapping a ticked piece takes it out again. */
export function PiecePicker({ title, start, first, ctx, avail, save, close }: { title: string; start: Outfit; first?: Slot; ctx: Ctx; avail: (i: Item) => Avail; save: (ids: string[]) => Promise<unknown>; close: () => void }) {
  const { s } = useApp(), [o, set] = useState(start), [k, setK] = useState<Slot>(first ?? (start.full ? 'full' : start.mid ? 'mid' : 'top')), [q, setQ] = useState(''), [busy, setBusy] = useState(false);
  const mine = useMemo(() => s.items.filter(i => slot(i) !== 'base' && (!i.home && (!i.sport || ctx.occ === 'sporty' || slot(i) === 'shoes') || pieces(start).some(p => p.id === i.id))), [s.items]);
  // best match first, worked out when a kind is opened: the boxes must not move under a finger
  const list = useMemo(() => { const f = finds(q), rank = { yes: 0, wash: 1, no: 2 }; return mine.filter(f ?? (i => slot(i) === k)).map(i => ({ i, a: avail(i), v: score(swap(o, slot(i), i), ctx) })).sort((a, b) => rank[a.a.k] - rank[b.a.k] || b.v - a.v); }, [mine, k, q]);
  const all = pieces(o), whole = !!o.full || !!upper(o) && !!o.bottom, bad = all.map(i => ({ i, a: avail(i) })).filter(x => x.a.k !== 'yes').sort((a, b) => (a.a.by ?? 0) - (b.a.by ?? 0))[0], calm = whole && (!bad || bad.a.k === 'wash' && !dueSoon(bad.a.by!, s.now));
  return <Sheet title={title} close={close} wide><Finder q={q} setQ={setQ} kinds={ORDER.filter(x => mine.some(i => slot(i) === x))} on={finds(q) ? null : k} set={x => setK(x as Slot)} />
    <div className={Grid}>{list.map(({ i, a }) => { const x = slot(i), on = o[x]?.id === i.id; return <PickBox key={i.id} i={i} on={on} off={a.k === 'no' && !on} line={availWords(a, i)} red={a.k === 'no' || a.k === 'wash' && dueSoon(a.by!, s.now)} tap={() => set(swap(o, x, on ? null : i))} />; })}{!list.length && <None />}</div>
    <div className={FOOT + ' flex-wrap'}><p className={'flex min-w-0 items-baseline gap-2 text-[13px] empty:hidden max-sm:basis-full sm:order-1 ' + (calm ? 'text-muted-foreground' : 'text-destructive')} aria-live="polite">{!whole ? upper(o) ? 'Add trousers' : 'Add a top' : bad && <><span className="truncate text-foreground">{bad.i.name}</span><span className="shrink-0">{availWords(bad.a, bad.i)}</span></>}</p><Strip items={all} row className="mr-auto min-w-0 flex-1" /><Button variant="outline" className="order-2 max-sm:hidden" onClick={close}>Cancel</Button><Button className="order-3" disabled={!whole || busy} onClick={async () => { setBusy(true); if (await save(all.map(i => i.id))) close(); else setBusy(false); }}>Save</Button></div></Sheet>;
}
/** Tick as many as wanted. */
export function PickSheet({ title, items, line, save, close }: { title: string; items: Item[]; line?: (i: Item) => { t: string; red?: boolean }; save: (ids: string[]) => Promise<unknown>; close: () => void }) {
  const [ids, set] = useState<string[]>([]), [q, setQ] = useState(''), [k, setK] = useState<Slot | ''>(''), [busy, setBusy] = useState(false), f = finds(q), seen = items.filter(f ?? (i => !k || slot(i) === k));
  return <Sheet title={title} close={close} wide><Finder q={q} setQ={setQ} kinds={['', ...ORDER.filter(x => items.some(i => slot(i) === x))]} on={f ? null : k} set={setK} />
    <div className={Grid}>{seen.map(i => { const x = line?.(i), on = ids.includes(i.id); return <PickBox key={i.id} i={i} on={on} line={x?.t} red={x?.red} tap={() => set(on ? ids.filter(y => y !== i.id) : [...ids, i.id])} />; })}{!seen.length && <None />}</div>
    <div className={FOOT}><p className="mr-auto text-sm" aria-live="polite">{ids.length} selected</p><Button variant="outline" onClick={close}>Cancel</Button><Button disabled={!ids.length || busy} onClick={async () => { setBusy(true); if (await save(ids)) close(); else setBusy(false); }}>Add</Button></div></Sheet>;
}
