// Everything owned, as a store listing: kinds on top, filters, a grid. Several things can be changed at once.
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { Item, Settings, Slot, State } from '../../../shared/types.ts';
import { DAY, SLOT_NAMES, TYPES, convert, hsl, info, slot, where } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { FAMILIES, family, type Family } from '../lib/colour.ts';
import { fits, judge, refOf } from '../lib/fitcheck.ts';
import { go } from '../lib/route.ts';
import { priceIn } from '../lib/price.ts';
import { cap, costPerWear, day, n, statusText } from '../lib/words.ts';
import { Chip, Empty, Flag, Icon, Pic, Sheet, type IconName } from '../ui/kit.tsx';
import { Page, href } from '../ui/Pieces.tsx';
import { TabBar } from '../ui/ShopBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';
import { Tabs, TabsContent } from '../ui/shadcn/tabs.tsx';
import { Wanted } from './Wanted.tsx';

type Show = 'ready' | 'wash' | 'home' | 'unworn' | 'nofit';
type Sort = 'type' | 'new' | 'most' | 'least' | 'cost';
interface View { q: string; cat: Slot | ''; show: Show[]; colours: Family[]; sort: Sort }
const ORDER: Slot[] = ['top', 'mid', 'outer', 'full', 'bottom', 'shoes', 'extra', 'base'];
const SHORT: Record<Slot, string> = { top: 'Tops', mid: 'Knitwear', outer: 'Coats', full: 'Dresses', bottom: 'Trousers', shoes: 'Shoes', extra: 'Accessories', base: 'Sleep and swim' };
const SHOW: [Show, string][] = [['ready', 'Available'], ['wash', 'Laundry'], ['home', 'At home'], ['unworn', 'Not worn in 6 months'], ['nofit', 'Does not fit']];
const SORT: [Sort, string][] = [['type', 'Kind'], ['new', 'Newest'], ['most', 'Most worn'], ['least', 'Least worn'], ['cost', 'Cost per wear']];
const FRESH: View = { q: '', cat: '', show: [], colours: [], sort: 'type' }, KINDS = Object.keys(TYPES);

// Coming back from an item puts everything where it was. Coming from anywhere else starts fresh.
let kept: { v: View; id: string; top: number } | null = null;

const lastSeen = (i: Item) => i.last ?? i.bought ?? i.created;
const test: Record<Show, (i: Item, now: number, s: Settings, all: Item[]) => boolean> = {
  ready: (i, now, s) => where(i, now, s).k === 'ready', wash: i => i.status === 'basket', home: i => !!i.home, unworn: (i, now) => !i.home && lastSeen(i) < now - 180 * DAY,
  nofit: (i, _, settings, items) => { if (!fits(i)) return false; const j = judge(i, settings.body, refOf({ items, settings }, i)); return j.k === 'bad' || j.k === 'warn' && j.by === 'body'; }, // being a little different from the best one is not worth a look
};
const words = (i: Item) => `${i.name} ${i.brand} ${i.colour} ${family(i.hex)} ${info(i).label} ${SLOT_NAMES[slot(i)]} ${i.comp.map(c => c.fibre).join(' ')} ${i.tags.join(' ')} ${i.code ?? ''} ${(i.code ?? '').replace(/\W/g, '')} ${i.store ?? ''} ${i.pattern === 'plain' ? '' : i.pattern} ${i.size}`.toLowerCase();
/** In one currency, so that the cheapest really comes first. */
const perWear = (i: Item, s: Pick<State, 'settings' | 'rates'>) => { const c = costPerWear(i); return c === undefined ? undefined : convert(Math.round(c * 100) / 100, i.currency ?? s.settings.currency, s.settings.currency, s.rates) ?? c; };
function line(i: Item, sort: Sort, s: State) {
  if (sort === 'cost') { const c = costPerWear(i); return c === undefined ? '' : `${priceIn(s, Math.round(c * 100) / 100, i.currency)} per wear`; }
  if (sort === 'new') return cap(day(i.created)); const t = where(i, Date.now(), s.settings).k === 'ready' ? statusText(i, s.settings) : ''; return t === 'Clean' ? '' : t; // clean is the normal case, and the rest is written on the picture
}
/** `line` is a plain string, so scrolling and selecting redraw only the boxes that change. */
const Card = memo(function Card({ i, line, picking, on, tap, eager }: { i: Item; line: string; picking: boolean; on: boolean; tap: (i: Item, shift: boolean) => void; eager: boolean }) {
  const away = i.status === 'away' || i.status === 'repair' || i.status === 'packed', body = <>
    <span className="relative mb-2.5 grid aspect-[4/5] place-items-center overflow-hidden bg-tile"><Pic item={i} w={480} alt="" eager={eager} className={'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0' + (away ? ' opacity-40' : '')} />{!picking && <Flag item={i} />}{picking && <span className={'absolute top-2 left-2 grid size-6 place-items-center rounded-full border border-neutral-900 ' + (on ? 'bg-neutral-900 text-white' : 'bg-white text-transparent')}><Icon k="ok" size={14} /></span>}</span>
    <span className="block truncate text-sm">{i.name}</span><span className="block truncate text-[13px] text-muted-foreground">{i.brand || i.colour}</span>{line && <span className="block truncate text-[13px] text-muted-foreground">{line}</span>}</>;
  const c = 'block w-full self-start text-left no-underline [content-visibility:auto] [contain-intrinsic-size:auto_340px]';
  return picking ? <button type="button" className={c} data-id={i.id} aria-pressed={on} onClick={e => tap(i, e.shiftKey)}>{body}</button> : <a className={c} data-id={i.id} href={href(i)}>{body}</a>;
});
function Filter<T extends string>({ label, all, on, set }: { label: string; all: [T, string, string?][]; on: T[]; set: (v: T[]) => void }) {
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="font-normal">{label}{on.length > 0 && ` (${on.length})`}<Icon k="chevron" size={16} stroke="var(--muted-foreground)" /></Button></DropdownMenuTrigger><DropdownMenuContent align="start" className="max-h-[60dvh]">
    {all.map(([k, t, hex]) => <DropdownMenuCheckboxItem key={k} checked={on.includes(k)} onSelect={e => e.preventDefault()} onCheckedChange={c => set(c ? [...on, k] : on.filter(x => x !== k))}>{hex && <span className="size-3.5 rounded-full border" style={{ background: hex }} />}{t}</DropdownMenuCheckboxItem>)}</DropdownMenuContent></DropdownMenu>;
}

export function Wardrobe({ id }: { id: string }) {
  const { s } = useApp(), [v, setV] = useState<View>(() => kept?.v ?? FRESH), view = id === 'wanted' ? 'wanted' : 'clothes', drafts = s.drafts.filter(d => d.state !== 'working').length;
  return <Page>
    <div className="mb-2 flex min-h-11 items-center gap-2"><h1 className="mr-auto shrink-0 text-2xl font-medium">Wardrobe</h1>
      {view === 'clothes' && s.items.length > 0 && <label className="relative w-full max-w-72 max-sm:max-w-44"><span className="sr-only">Search</span><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground"><Icon k="search" size={18} /></span><Input type="search" autoFocus={id === 'search'} enterKeyHint="search" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Search" className="h-11 pl-10 pointer-fine:h-9" value={v.q} onChange={e => setV(o => ({ ...o, q: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>}
      <Button asChild variant="ghost" size="icon" title="Add" className="-mr-2.5 shrink-0"><a href="#add" aria-label={drafts ? `Add, ${drafts} to review` : 'Add'} className="relative"><Icon k="plus" />{drafts > 0 && <span className="absolute top-2 right-2 size-1.5 rounded-full bg-destructive" />}</a></Button></div>
    <Tabs value={view} onValueChange={k => go(k === 'wanted' ? 'wardrobe-wanted' : 'wardrobe')} className="gap-0"><TabBar tabs={[['clothes', 'Clothes'], ['wanted', 'Wanted']]} />
      <TabsContent value="clothes"><Clothes v={v} setV={setV} /></TabsContent><TabsContent value="wanted"><Wanted /></TabsContent></Tabs>
  </Page>;
}
function Clothes({ v, setV }: { v: View; setV: Dispatch<SetStateAction<View>> }) {
  const { s, act } = useApp(), set = (p: Partial<View>) => setV(o => ({ ...o, ...p }));
  const [picking, setPicking] = useState(false), [sel, setSel] = useState<Set<string>>(new Set()), [tagging, setTagging] = useState(false), last = useRef<string | null>(null);
  const q = useDeferredValue(v.q.trim().toLowerCase()), items = s.items;

  const index = useMemo(() => new Map(items.map(i => [i.id, words(i)])), [items]);
  const found = useMemo(() => { const ws = q.split(/\s+/).filter(Boolean); return items.filter(i => ws.every(w => index.get(i.id)!.includes(w)) && v.show.every(k => test[k](i, s.now, s.settings, items)) && (!v.colours.length || v.colours.includes(family(i.hex)))); }, [items, index, q, v.show, v.colours, s.now, s.settings]);
  const have = useMemo(() => new Set(items.map(i => family(i.hex))), [items]), slots = useMemo(() => ORDER.filter(k => items.some(i => slot(i) === k)), [items]);
  const flat = useMemo(() => {
    const list = v.cat ? found.filter(i => slot(i) === v.cat) : found, by = (f: (i: Item) => number) => [...list].sort((a, b) => f(a) - f(b) || a.name.localeCompare(b.name));
    if (v.sort === 'type') return [...list].sort((a, b) => ORDER.indexOf(slot(a)) - ORDER.indexOf(slot(b)) || KINDS.indexOf(a.type) - KINDS.indexOf(b.type) || hsl(b.hex).l - hsl(a.hex).l || a.created - b.created);
    return v.sort === 'new' ? by(i => -i.created) : v.sort === 'most' ? by(i => -i.total) : v.sort === 'least' ? by(i => i.total) : by(i => perWear(i, s) ?? Infinity);
  }, [found, v.cat, v.sort]);

  // where the person was: the same item at the same height, however the page is laid out now
  const from = useRef(kept);
  useEffect(() => {
    const k = from.current; kept = null; if (!k?.id) return;
    // boxes above get their real height only once they have been near the screen, so keep correcting until it holds still or the person takes over
    let f = 0, tries = 0, still = 0; const off = () => { cancelAnimationFrame(f); for (const e of ['touchstart', 'wheel', 'keydown']) removeEventListener(e, off); };
    const go = () => { const el = document.querySelector<HTMLElement>(`[data-id="${CSS.escape(k.id)}"]`), d = el ? el.getBoundingClientRect().top - k.top : 0; if (Math.abs(d) > 1) { scrollBy({ top: d, behavior: 'instant' }); still = 0; } else still++; if (still < 12 && ++tries < 90) f = requestAnimationFrame(go); else off(); };
    f = requestAnimationFrame(go); for (const e of ['touchstart', 'wheel', 'keydown']) addEventListener(e, off, { passive: true }); return off;
  }, []);
  const view = useRef(v); view.current = v;
  useEffect(() => {
    // the address has already changed when it leaves, so remember on the tap
    const note = (e: MouseEvent) => { const el = (e.target as Element).closest?.<HTMLElement>('a[data-id]'); if (el) kept = { v: view.current, id: el.dataset.id!, top: el.getBoundingClientRect().top }; };
    addEventListener('click', note, true); return () => { removeEventListener('click', note, true); if (!/^#(item-|add)/.test(location.hash)) kept = null; else kept ??= { v: view.current, id: '', top: 0 }; };
  }, []);
  useEffect(() => { if (!picking) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role=dialog],[role=menu],[role=listbox]')) stop(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [picking]);

  const stop = () => { setPicking(false); setSel(new Set()); last.current = null; };
  const order = useRef(flat); order.current = flat;
  const tap = useMemo(() => (i: Item, shift: boolean) => { const from = last.current; last.current = i.id; setSel(o => { const c = new Set(o), a = order.current.findIndex(x => x.id === from), b = order.current.findIndex(x => x.id === i.id); if (shift && a >= 0) for (const x of order.current.slice(Math.min(a, b), Math.max(a, b) + 1)) c.add(x.id); else c.has(i.id) ? c.delete(i.id) : c.add(i.id); return c; }); }, []);

  if (!items.length) return <Empty title="No clothes yet"><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button></Empty>;

  const chosen = items.filter(i => sel.has(i.id)), ids = chosen.map(i => i.id), count = ids.length, filtered = v.show.length || v.colours.length || v.cat || q, clear = () => setV({ ...FRESH, sort: v.sort });
  const run = async (p: Promise<unknown>) => { if (await p) stop(); }, all = (f: (i: Item) => boolean) => count > 0 && chosen.every(f);
  const allHome = all(i => !!i.home), allAway = all(i => i.status === 'away' || i.status === 'repair'), dirty = chosen.filter(i => i.status === 'basket' || i.status === 'washing' || i.wears > 0), toWash = chosen.filter(i => i.status !== 'basket' && i.status !== 'washing');
  const acts: [IconName, string, boolean, () => void][] = [
    ['basket', 'Laundry', toWash.length > 0, () => run(act('POST', '/api/laundry/basket', { ids: toWash.map(i => i.id), on: true }, `${n(toWash.length, 'item')} in laundry`))],
    ['ok', 'Clean', dirty.length > 0, () => run(act('POST', '/api/laundry/dry', { ids: dirty.map(i => i.id) }, `${n(dirty.length, 'item')} clean`))],
    ['home', allHome ? 'Not home' : 'At home', count > 0, () => run(act('POST', '/api/items/bulk', { ids, set: { home: !allHome } }, 'Saved'))],
    ['out', allAway ? 'Back' : 'Away', count > 0, () => run(act('POST', '/api/items/bulk', { ids, set: { status: allAway ? 'ready' : 'away' } }, allAway ? 'Back' : 'Away'))],
    ['tag', 'Tag', count > 0, () => setTagging(true)],
    ['trash', 'Delete', count > 0, () => run(act('POST', '/api/items/bulk', { ids, remove: true }, `${n(count, 'item')} deleted`))],
  ];
  return <>
    <div className="-mx-4 flex gap-6 overflow-x-auto border-b px-4 [scrollbar-width:none] lg:mx-0 lg:px-0" role="group" aria-label="Kind">{(['', ...slots] as (Slot | '')[]).map(k => <button type="button" key={k} aria-pressed={v.cat === k} onClick={() => set({ cat: k })} className="tab-ring group -mx-3 h-11 shrink-0 px-3 text-sm pointer-coarse:-mx-[15px] pointer-coarse:px-[15px] text-muted-foreground hover:text-foreground aria-pressed:text-foreground"><span className="grid h-full items-center border-b border-transparent group-aria-pressed:border-foreground">{k ? SHORT[k] : 'All'}</span></button>)}</div>
    {/* on a phone the filters scroll by themselves, so that Select is always there */}
    <div className="sticky top-14 z-10 -mx-4 mb-4 flex items-center gap-2 bg-background px-4 lg:top-16 lg:mx-0 lg:px-0"><div className="-ml-4 flex flex-1 items-center gap-2 overflow-x-auto py-3 pl-4 [scrollbar-width:none] lg:-ml-1 lg:pl-1">
      <Filter label="Status" all={SHOW} on={v.show} set={show => set({ show })} /><Filter label="Colour" all={FAMILIES.filter(([k]) => have.has(k)).map(([k, hex]) => [k, cap(k), hex])} on={v.colours} set={colours => set({ colours })} />
      <Select value={v.sort} onValueChange={x => set({ sort: x as Sort })}><SelectTrigger aria-label="Sort" className="h-11! shrink-0 pointer-fine:h-9!"><span className="sm:text-muted-foreground">Sort</span><span className="max-sm:hidden"><SelectValue /></span></SelectTrigger><SelectContent position="popper" align="start">{SORT.map(([k, t]) => <SelectItem key={k} value={k}>{t}</SelectItem>)}</SelectContent></Select>
      {filtered ? <Button variant="link" size="sm" className="px-2" onClick={clear}>Clear</Button> : null}</div>
      <span className="ml-auto shrink-0 pl-2 text-[13px] text-muted-foreground max-sm:sr-only" role="status">{n(flat.length, 'item')}</span><Button variant="outline" size="sm" className="font-normal" aria-pressed={picking} onClick={() => picking ? stop() : setPicking(true)}>{picking ? 'Done' : 'Select'}</Button></div>
    {flat.length > 0 ? <div className={'grid grid-cols-2 gap-x-2 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5' + (picking ? ' pb-32' : '')}>{flat.map((i, x) => <Card key={i.id} i={i} line={line(i, v.sort, s)} picking={picking} on={sel.has(i.id)} tap={tap} eager={x < 8} />)}</div>
      : <Empty title="No results"><Button variant="outline" onClick={clear}>Clear filters</Button></Empty>}

    {picking && <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom,0px)]" role="region" aria-label="Selected"><div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 px-4 py-2 lg:px-8"><p className="text-sm" aria-live="polite">{count} selected</p><Button variant="link" size="sm" className="hit-x px-0" onClick={() => setSel(count === flat.length ? new Set() : new Set(flat.map(i => i.id)))}>{count === flat.length && count ? 'None' : 'All'}</Button>
      <div className="flex max-sm:w-full sm:ml-auto">{acts.map(([k, t, ok, f]) => <button type="button" key={t} disabled={!ok} onClick={f} className={'flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] hover:bg-accent disabled:opacity-35 disabled:hover:bg-transparent sm:w-20 ' + (k === 'trash' ? 'text-destructive' : '')}><Icon k={k} size={20} />{t}</button>)}</div></div></div>}
    {tagging && <TagSheet chosen={chosen} close={() => setTagging(false)} send={(p, t) => { setTagging(false); run(act('POST', '/api/items/bulk', { ids, ...p }, t)); }} />}
  </>;
}
function TagSheet({ chosen, close, send }: { chosen: Item[]; close: () => void; send: (p: { tag?: string; untag?: string }, t: string) => void }) {
  const { s } = useApp(), [t, set] = useState(''), used = [...new Set(s.items.flatMap(i => i.tags))].sort(), on = used.filter(x => chosen.every(i => i.tags.includes(x))), add = (x: string) => { const v = x.trim().slice(0, 40); if (v) send({ tag: v }, 'Tagged'); };
  return <Sheet title="Tag" close={close}><form className="flex gap-2" onSubmit={e => { e.preventDefault(); add(t); }}><Input autoFocus aria-label="Tag" autoCapitalize="none" maxLength={40} className="h-11 flex-1 pointer-fine:h-10" value={t} onChange={e => set(e.target.value)} placeholder="holiday" /><Button disabled={!t.trim()}>Add</Button></form>
    {used.length > 0 && <div className="flex flex-wrap gap-2">{used.map(x => <Chip key={x} on={on.includes(x)} label={on.includes(x) ? `Remove ${x}` : `Add ${x}`} onClick={() => on.includes(x) ? send({ untag: x }, 'Tag removed') : add(x)}>{x}</Chip>)}</div>}</Sheet>;
}
