// Everything owned: the list on the left, and beside it the piece that was tapped. On a phone that piece is a sheet. Several can be changed at once.
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { Item, Settings, Slot, State } from '../../../shared/types.ts';
import { DAY, SLOT_NAMES, TYPES, convert, hsl, info, slot, where } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { FAMILIES, family, type Family } from '../lib/colour.ts';
import { fits, judge, refOf } from '../lib/fitcheck.ts';
import { go } from '../lib/route.ts';
import { priceIn } from '../lib/price.ts';
import { cap, costPerWear, day, n, statusText, wornNote } from '../lib/words.ts';
import { Chip, Empty, Icon, Pic, Sheet, type IconName } from '../ui/kit.tsx';
import { TopBar } from '../ui/Bar.tsx';
import { COLUMNS, SIDE } from '../ui/Panel.tsx';
import { Page } from '../ui/Pieces.tsx';
import { PiecePanel } from '../ui/PiecePanel.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/shadcn/tabs.tsx';
import { useWide } from '../lib/wide.ts';
import { Outfits } from './Outfits.tsx';
import { Wanted } from './Wanted.tsx';

type Show = 'ready' | 'wash' | 'home' | 'away' | 'unworn' | 'nofit';
type Sort = 'type' | 'new' | 'most' | 'least' | 'cost';
interface View { q: string; cat: Slot | ''; show: Show[]; colours: Family[]; sort: Sort }
const ORDER: Slot[] = ['top', 'mid', 'outer', 'full', 'bottom', 'shoes', 'extra', 'base'];
const SHORT: Record<Slot, string> = { top: 'Tops', mid: 'Knitwear', outer: 'Coats', full: 'Dresses', bottom: 'Trousers', shoes: 'Shoes', extra: 'Accessories', base: 'Sleep and swim' };
const SHOW: [Show, string][] = [['ready', 'Clean'], ['wash', 'Laundry'], ['home', 'At home'], ['away', 'Away'], ['unworn', 'Not worn in 6 months'], ['nofit', 'Does not fit']];
const SORT: [Sort, string][] = [['type', 'Kind'], ['new', 'Newest'], ['most', 'Most worn'], ['least', 'Least worn'], ['cost', 'Cost per wear']];
const FRESH: View = { q: '', cat: '', show: [], colours: [], sort: 'type' }, KINDS = Object.keys(TYPES);

// Coming back from an item puts everything where it was. Coming from anywhere else starts fresh.
let kept: { v: View; id: string; top: number } | null = null;
/** The card of a piece in the list. */
const cardOf = (id: string) => document.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);

const lastSeen = (i: Item) => i.last ?? i.bought ?? i.created;
const test: Record<Show, (i: Item, now: number, s: Settings, all: Item[]) => boolean> = {
  ready: (i, now, s) => where(i, now, s).k === 'ready', wash: (i, now, s) => ['basket', 'washing', 'drying'].includes(where(i, now, s).k), home: i => !!i.home, away: (i, now, s) => where(i, now, s).k === 'away', unworn: (i, now) => !i.home && lastSeen(i) < now - 180 * DAY,
  nofit: (i, _, settings, items) => { if (!fits(i)) return false; const j = judge(i, settings.body, refOf({ items, settings }, i)); return j.k === 'bad' || j.k === 'warn' && j.by === 'body'; }, // being a little different from the best one is not worth a look
};
const words = (i: Item) => `${i.name} ${i.brand} ${i.colour} ${family(i.hex)} ${info(i).label} ${SLOT_NAMES[slot(i)]} ${i.comp.map(c => c.fibre).join(' ')} ${i.tags.join(' ')} ${i.code ?? ''} ${(i.code ?? '').replace(/\W/g, '')} ${i.store ?? ''} ${i.pattern === 'plain' ? '' : i.pattern} ${i.size}`.toLowerCase();
/** In one currency, so that the cheapest really comes first. */
const perWear = (i: Item, s: Pick<State, 'settings' | 'rates'>) => { const c = costPerWear(i); return c === undefined ? undefined : convert(Math.round(c * 100) / 100, i.currency ?? s.settings.currency, s.settings.currency, s.rates) ?? c; };
function line(i: Item, sort: Sort, s: State) {
  if (sort === 'cost') { const c = costPerWear(i); return c === undefined ? '' : `${priceIn(s, Math.round(c * 100) / 100, i.currency)} per wear`; }
  if (sort === 'new') return cap(day(i.created)); return where(i, s.now, s.settings).k === 'ready' ? wornNote(i, s) : statusText(i, s.settings); // clean is the normal case and needs no word
}
/** `line` is a plain string, so scrolling and selecting redraw only the boxes that change. */
const Card = memo(function Card({ i, line, picking, on, off, tap, eager }: { i: Item; line: string; picking: boolean; on: boolean; /** in the laundry or away: it steps back */ off: boolean; tap: (i: Item, shift: boolean) => void; eager: boolean }) {
  return <button type="button" data-id={i.id} aria-pressed={on} onClick={e => tap(i, e.shiftKey)} className="group block w-full self-start text-left [content-visibility:auto] [contain-intrinsic-size:auto_220px]">
    <span className={'relative mb-2 grid aspect-[8/9] place-items-center bg-tile' + (on && !picking ? ' outline-2 -outline-offset-2 outline-background ring-2 ring-foreground' : '')}><Pic item={i} w={480} alt="" eager={eager} className={'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0' + (off ? ' opacity-40' : '')} />{picking && <span className={'absolute top-2 left-2 grid size-6 place-items-center rounded-full border border-neutral-900 ' + (on ? 'bg-neutral-900 text-white' : 'bg-white text-transparent')}><Icon k="ok" size={14} /></span>}</span>
    <span className="block truncate text-sm">{i.name}</span><span className="block min-h-5 truncate text-[13px] text-muted-foreground">{line}</span></button>;
});
const Swatch = ({ name, hex, on, tap }: { name: string; hex: string; on: boolean; tap: () => void }) => <button type="button" aria-label={name} title={name} aria-pressed={on} onClick={tap} className="group grid size-11 place-items-center pointer-fine:size-9"><span className="size-7 rounded-full border border-input outline-offset-2 outline-foreground group-aria-pressed:outline-2" style={{ background: hex }} /></button>;

const TAB = 'h-11 flex-none px-3 text-[15px] font-normal data-[state=active]:bg-foreground! data-[state=active]:text-background! after:hidden';
type Set1 = Dispatch<SetStateAction<View>>;
const Search = ({ v, setV, focus }: { v: View; setV: Set1; focus: boolean }) => <label className="relative min-w-0 flex-1"><span className="sr-only">Search</span><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground"><Icon k="search" size={18} /></span><Input type="search" autoFocus={focus} enterKeyHint="search" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Search" className="h-11 pl-10" value={v.q} onChange={e => setV(o => ({ ...o, q: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>;

export function Wardrobe({ id }: { id: string }) {
  const { s } = useApp(), [v, setV] = useState<View>(() => kept?.v ?? FRESH), wide = useWide(), view = id === 'wanted' || id === 'outfits' ? id : 'clothes', drafts = s.drafts.filter(d => d.state !== 'working').length, wanted = s.deals.filter(d => d.state === 'saved').length;
  const counts: Record<string, number> = { clothes: s.items.length, outfits: s.outfits.length, wanted }, dot = drafts > 0 && <span className="absolute top-2 right-2 size-1.5 rounded-full bg-destructive" />, label = drafts ? `Add, ${drafts} to review` : 'Add';
  const tabs = <TabsList className="h-auto! shrink-0 gap-1 rounded-none bg-transparent p-0">{[['clothes', 'Clothes'], ['outfits', 'Outfits'], ['wanted', 'Wanted']].map(([k, t]) => <TabsTrigger key={k} value={k} className={TAB}>{t}{wide && counts[k] > 0 && <span className="text-[13px] opacity-60">{counts[k]}</span>}</TabsTrigger>)}</TabsList>;
  return <Page><h1 className="sr-only">Wardrobe</h1>
    <Tabs value={view} onValueChange={k => go(k === 'clothes' ? 'wardrobe' : 'wardrobe-' + k)} className={wide && view !== 'wanted' ? COLUMNS : 'block'}>
      {wide ? <div className="flex min-h-11 items-center gap-3">{tabs}{view === 'clothes' && s.items.length > 0 && <Search v={v} setV={setV} focus={id === 'search'} />}<Button asChild variant="outline" className="relative ml-auto h-11"><a href="#add" aria-label={label}><Icon k="plus" />Add{dot}</a></Button></div>
        : <TopBar>{tabs}<Button asChild variant="ghost" size="icon" title="Add" className="relative ml-auto shrink-0"><a href="#add" aria-label={label}><Icon k="plus" />{dot}</a></Button></TopBar>}
      <TabsContent value="clothes" className="contents"><Clothes v={v} setV={setV} find={id === 'search'} /></TabsContent>
      <TabsContent value="outfits" className="contents"><Outfits /></TabsContent>
      <TabsContent value="wanted" className={wide ? 'mt-6' : ''}><Wanted /></TabsContent>
    </Tabs>
  </Page>;
}
function Clothes({ v, setV, find }: { v: View; setV: Set1; find: boolean }) {
  const { s, act } = useApp(), set = (p: Partial<View>) => setV(o => ({ ...o, ...p }));
  const [picking, setPicking] = useState(false), [sel, setSel] = useState<Set<string>>(new Set()), [tagging, setTagging] = useState(false), [filtering, setFiltering] = useState(false), wide = useWide(), [open, setOpen] = useState(() => wide && kept?.id || ''), last = useRef<string | null>(null);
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
    const go = () => { const el = cardOf(k.id), d = el ? el.getBoundingClientRect().top - k.top : 0; if (Math.abs(d) > 1) { scrollBy({ top: d, behavior: 'instant' }); still = 0; } else still++; if (still < 12 && ++tries < 90) f = requestAnimationFrame(go); else off(); };
    f = requestAnimationFrame(go); for (const e of ['touchstart', 'wheel', 'keydown']) addEventListener(e, off, { passive: true }); return off;
  }, []);
  // the address has already changed when it leaves, so remember on the tap
  const now = useRef({ v, id: open }); now.current = { v, id: open };
  useEffect(() => {
    const note = (e: MouseEvent) => { const { v, id } = now.current; if ((e.target as Element).closest?.('a[href^="#item-"]')) kept = { v, id, top: cardOf(id)?.getBoundingClientRect().top ?? 0 }; };
    addEventListener('click', note, true); return () => { removeEventListener('click', note, true); if (!/^#(item-|add)/.test(location.hash)) kept = null; else kept ??= { v: now.current.v, id: '', top: 0 }; };
  }, []);
  useEffect(() => { if (!picking) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role=dialog],[role=menu],[role=listbox]')) stop(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [picking]);

  const stop = () => { setPicking(false); setSel(new Set()); last.current = null; };
  const order = useRef(flat); order.current = flat;
  const many = useRef(picking); many.current = picking;
  const tap = useMemo(() => (i: Item, shift: boolean) => { if (!many.current) return setOpen(i.id); const from = last.current; last.current = i.id; setSel(o => { const c = new Set(o), a = order.current.findIndex(x => x.id === from), b = order.current.findIndex(x => x.id === i.id); if (shift && a >= 0) for (const x of order.current.slice(Math.min(a, b), Math.max(a, b) + 1)) c.add(x.id); else c.has(i.id) ? c.delete(i.id) : c.add(i.id); return c; }); }, []);

  if (!items.length) return <Empty title="No clothes yet"><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button></Empty>;

  const chosen = items.filter(i => sel.has(i.id)), ids = chosen.map(i => i.id), count = ids.length, clear = () => setV({ ...FRESH, sort: v.sort });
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
  const shown = items.find(i => i.id === open) ?? (wide ? flat[0] : undefined), flip = <T,>(l: T[], x: T) => l.includes(x) ? l.filter(y => y !== x) : [...l, x], small = 'h-11 shrink-0 font-normal pointer-fine:h-9';
  const toggles = <><Button variant={filtering ? 'default' : 'outline'} className={small} aria-expanded={filtering} onClick={() => setFiltering(!filtering)}>Filter{v.show.length + v.colours.length > 0 && ` (${v.show.length + v.colours.length})`}</Button></>;
  const select = <Button variant="outline" className={small} aria-pressed={picking} onClick={() => picking ? stop() : setPicking(true)}>{picking ? 'Cancel' : 'Select'}</Button>;
  const bar = <><div className="flex min-h-11 items-center justify-between gap-3"><h2 className="text-base font-medium" aria-live="polite">{count} selected</h2><Button variant="link" className="px-0" onClick={() => setSel(count === flat.length ? new Set() : new Set(flat.map(i => i.id)))}>{count === flat.length && count ? 'None' : 'All'}</Button></div>
    <div className="flex gap-2">{acts.slice(0, 2).map(([k, t, ok, f], x) => <Button key={t} variant={x ? 'outline' : 'default'} className="flex-1" disabled={!ok} onClick={f}><Icon k={k} size={18} />{t}</Button>)}
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="More" title="More" disabled={!count}><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{acts.slice(2).map(([k, t, ok, f]) => <DropdownMenuItem key={t} disabled={!ok} variant={k === 'trash' ? 'destructive' : 'default'} className="min-h-11 pointer-fine:min-h-9" onSelect={f}><Icon k={k} size={18} />{t}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></div></>;
  return <>
    <div className="min-w-0">
      {!wide && <div className="mb-2 flex gap-2"><Search v={v} setV={setV} focus={find} />{toggles}</div>}
      <div className="flex min-h-14 items-center gap-2"><div className={'-ml-4 flex flex-1 overflow-x-auto pl-4 [scrollbar-width:none] lg:ml-0 lg:pl-0'} role="group" aria-label="Kind">{(['', ...slots] as (Slot | '')[]).map(k => <button type="button" key={k} aria-pressed={v.cat === k} onClick={() => set({ cat: k })} className="h-11 shrink-0 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 aria-pressed:bg-accent aria-pressed:text-foreground pointer-fine:h-9">{k ? SHORT[k] : 'All'}</button>)}</div>
        {wide && <>{toggles}<Button variant={v.show.includes('ready') ? 'default' : 'outline'} className={small} aria-pressed={v.show.includes('ready')} onClick={() => set({ show: flip(v.show, 'ready') })}>Clean</Button></>}{select}</div>
      {filtering && <div role="region" aria-label="Filters" className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Status"><Chip on={!v.show.length} onClick={() => set({ show: [] })}>All</Chip>{SHOW.map(([k, t]) => <Chip key={k} on={v.show.includes(k)} onClick={() => set({ show: flip(v.show, k) })}>{t}</Chip>)}</div>
        <div className="-mx-1 flex flex-wrap" role="group" aria-label="Colour">{FAMILIES.filter(([k]) => have.has(k)).map(([k, hex]) => <Swatch key={k} name={cap(k)} hex={hex} on={v.colours.includes(k)} tap={() => set({ colours: flip(v.colours, k) })} />)}</div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Sort">{SORT.map(([k, t]) => <Chip key={k} on={v.sort === k} onClick={() => set({ sort: k })}>{t}</Chip>)}</div></div>}
      <span className="sr-only" role="status">{n(flat.length, 'item')}</span>
      {flat.length > 0 ? <div className={'grid gap-x-2 gap-y-4 ' + (wide ? 'grid-cols-4 xl:grid-cols-6' : 'grid-cols-3 sm:grid-cols-5') + (picking && !wide ? ' pb-32' : '')}>{flat.map((i, x) => <Card key={i.id} i={i} line={line(i, v.sort, s)} picking={picking} on={picking ? sel.has(i.id) : wide && i === shown} off={where(i, s.now, s.settings).k !== 'ready'} tap={tap} eager={x < 12} />)}</div>
        : <Empty title="No results"><Button variant="outline" onClick={clear}>Clear filters</Button></Empty>}
    </div>
    {picking ? <div role="region" aria-label="Selected" className={wide ? SIDE + ' grid gap-3' : 'fixed inset-x-0 bottom-0 z-30 grid gap-1 border-t bg-background px-4 pt-1 pb-[calc(.75rem+env(safe-area-inset-bottom,0px))]'}>{bar}</div>
      : shown && <div className={wide ? SIDE : ''}><PiecePanel key={shown.id} item={shown} close={() => setOpen('')} /></div>}
    {tagging && <TagSheet chosen={chosen} close={() => setTagging(false)} send={(p, t) => { setTagging(false); run(act('POST', '/api/items/bulk', { ids, ...p }, t)); }} />}
  </>;
}
function TagSheet({ chosen, close, send }: { chosen: Item[]; close: () => void; send: (p: { tag?: string; untag?: string }, t: string) => void }) {
  const { s } = useApp(), [t, set] = useState(''), used = [...new Set(s.items.flatMap(i => i.tags))].sort(), on = used.filter(x => chosen.every(i => i.tags.includes(x))), add = (x: string) => { const v = x.trim().slice(0, 40); if (v) send({ tag: v }, 'Tagged'); };
  return <Sheet title="Tag" close={close}><form className="flex gap-2" onSubmit={e => { e.preventDefault(); add(t); }}><Input autoFocus aria-label="Tag" autoCapitalize="none" maxLength={40} className="h-11 flex-1 pointer-fine:h-10" value={t} onChange={e => set(e.target.value)} placeholder="holiday" /><Button disabled={!t.trim()}>Add</Button></form>
    {used.length > 0 && <div className="flex flex-wrap gap-2">{used.map(x => <Chip key={x} on={on.includes(x)} label={on.includes(x) ? `Remove ${x}` : `Add ${x}`} onClick={() => on.includes(x) ? send({ untag: x }, 'Tag removed') : add(x)}>{x}</Chip>)}</div>}</Sheet>;
}
