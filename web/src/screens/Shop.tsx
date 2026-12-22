// Shop: things worth buying, each shown on the person and leading to the shop's own page. Also prices being watched.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Item, Settings, State, Watch } from '../../../shared/types.ts';
import { DAY, slot } from '../../../shared/logic.ts';
import { missing, person } from '../../../shared/stylist.ts';
import { useApp } from '../lib/store.tsx';
import { usePrice } from '../lib/price.ts';
import { able, cap, date, NOT_HERE } from '../lib/words.ts';
import { countries, currencyOf } from '../lib/world.ts';
import { Empty, Field, Icon, Pic, Seg, Sheet, Spinner, Toggle } from '../ui/kit.tsx';
import { Page, href } from '../ui/Pieces.tsx';
import { NumberInput } from '../ui/ItemForm.tsx';
import { BOX, DealCard, PickItem, ShopPic, TALL, TabBar, shopLink } from '../ui/DealCard.tsx';
import { DOTS } from '../ui/PlanBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';
import { Tabs, TabsContent } from '../ui/shadcn/tabs.tsx';

/** Marks that make the search look for a piece first. Shared with the server. */
const MARK = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;
const marked = (i: Item) => i.tags.find(t => MARK.test(t)), unmark = (i: Item) => i.tags.filter(t => !MARK.test(t));
/** A saved find stays among the others as long as a new one would, then only under Saved. */
const FRESH = 21 * DAY;
/** The one thing that would help most, if anything is missing. */
function Hint({ s }: { s: State }) {
  const photo = s.settings.adultConfirmed && s.bodyPhotos.some(p => p.kind !== 'face'), shows = able(s, 'tryon'), colour = useMemo(() => missing(person(s.items, s.settings)).includes('colouring'), [s.items, s.settings]);
  const x = shows && !photo ? ['#fit-tryon', 'Add a photo to see clothes on you'] : colour ? ['#fit-style', 'Add your colouring'] : null;
  return x && <p className="-mt-3 mb-3 text-sm"><a href={x[0]} className="inline-flex min-h-11 items-center underline underline-offset-4">{x[1]}</a></p>;
}

export function Shop({ id }: { id: string }) {
  const { s, act } = useApp(), [open, setOpen] = useState<'prefs' | 'watches' | 'again' | null>(null), [asked, ask] = useState(false), [tab, setTab] = useState(id === 'saved' ? 'saved' : 'you'), finds = able(s, 'search');
  const busy = s.notices.some(x => x.key === 'deals:running'), told = s.notices.some(x => x.key === 'deals'), waiting = busy || asked, few = s.items.filter(i => !i.home && !i.sport).length < 5;
  const all = s.deals.filter(d => d.state === 'new' || d.state === 'saved').sort((a, b) => (b.found ?? b.checked) - (a.found ?? a.checked)), saved = all.filter(d => d.state === 'saved'), mine = all.filter(d => d.state === 'new' || (d.found ?? d.checked) > s.now - FRESH);
  const was = useRef(false); useEffect(() => { if (was.current && !busy) ask(false); was.current = busy; if (asked && !busy) { const t = setTimeout(() => ask(false), 12e3); return () => clearTimeout(t); } }, [busy, asked]); // a search that ends at once never shows as running
  const find = async () => { setTab('you'); ask(true); if (!await act('POST', '/api/deals/run')) ask(false); }, search = <Button size="sm" disabled={waiting} onClick={find}>{waiting ? <Spinner label="Finding" /> : 'Find'}</Button>;
  const grid = (a: typeof all): ReactNode => <div className="grid grid-cols-2 gap-x-2 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">{a.map(d => <DealCard key={d.id} d={d} />)}</div>;
  return <Page>
    <div className="mb-2 flex min-h-11 items-center justify-between gap-2"><h1 className="text-2xl font-medium">Shop</h1><div className="flex items-center gap-2"><Button variant="outline" size="sm" className="min-w-11" title="Price alerts" aria-label={`Price alerts${s.watches.length ? `, ${s.watches.length}` : ''}`} onClick={() => setOpen('watches')}><Icon k="bell" size={16} /><span className="max-sm:hidden">Price alerts</span>{s.watches.length > 0 && <span>{s.watches.length}</span>}</Button>{finds && !few && mine.length > 0 && search}
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={DOTS} aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => setOpen('prefs')}>Budget and shops</DropdownMenuItem>{!few && <DropdownMenuItem onSelect={() => setOpen('again')}>Replacements</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu></div></div>
    <Tabs value={tab} onValueChange={setTab} className="gap-0">
      <TabBar tabs={[['you', 'For you'], ['saved', 'Saved', saved.length]]} />
      <TabsContent value="you">{mine.length > 0 ? <><Hint s={s} />{grid(mine)}</> : !finds ? <Empty title={NOT_HERE} /> : few ? <Empty title="Too few clothes"><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button></Empty>
        : <><Hint s={s} />{waiting ? <div className="py-20 text-center"><Spinner label="Finding clothes" /></div> : <Empty title={told ? 'Nothing found' : 'No finds'}>{search}</Empty>}</>}</TabsContent>
      <TabsContent value="saved">{saved.length ? grid(saved) : <Empty title="Nothing saved"><Button variant="outline" onClick={() => setTab('you')}>For you</Button></Empty>}</TabsContent>
    </Tabs>
    {open === 'prefs' && <Prefs s={s} close={() => setOpen(null)} />}{open === 'watches' && <Watches close={() => setOpen(null)} />}{open === 'again' && <Again close={() => setOpen(null)} />}
  </Page>;
}

/* ---------- replacements ---------- */
/** Pieces that are worn out, or so good that they should be bought again. The search looks for these first. */
function Again({ close }: { close: () => void }) {
  const { s, act } = useApp(), list = s.items.filter(marked), [add, setAdd] = useState(!list.length); if (add) return <Seek close={() => list.length ? setAdd(false) : close()} done={() => setAdd(false)} />;
  return <Sheet title="Replacements" close={close}>{list.length ? <ul className="divide-y border-y">{list.map(i => <li key={i.id} className="flex min-h-20 items-center gap-4 py-3"><span className="block h-14 w-11 shrink-0 bg-tile"><Pic item={i} w={160} alt="" className="size-full object-contain p-0.5" /></span><p className="flex-1 text-sm"><a href={href(i)} className="-my-3 block py-3 no-underline hover:underline">{i.name}</a><span className="block text-[13px] text-muted-foreground">{[/^replace/i.test(marked(i)!) ? 'Replace' : 'Buy again', i.size].filter(Boolean).join(', ')}</span></p><Button variant="ghost" size="icon" className="-mr-2" aria-label={`Remove ${i.name}`} title="Remove" onClick={() => act('PATCH', `/api/items/${i.id}`, { tags: unmark(i) }, 'Removed')}><Icon k="close" size={18} /></Button></li>)}</ul> : <p className="py-4 text-sm">No replacements</p>}
    <div className="flex justify-end"><Button size="sm" onClick={() => setAdd(true)}>Add</Button></div></Sheet>;
}
function Seek({ close, done }: { close: () => void; done: () => void }) {
  const { s, act } = useApp(), [how, setHow] = useState<'replace' | 'buy again'>('replace'), all = useMemo(() => s.items.filter(i => !marked(i) && slot(i) !== 'base').sort((a, b) => b.total - a.total), [s.items]);
  return <PickItem title="Add replacement" items={all} line={i => i.colour} close={close} pick={async i => { if (await act('PATCH', `/api/items/${i.id}`, { tags: [...i.tags, how] }, 'Added')) done(); }}><div><Seg label="Reason" value={how} set={setHow} options={[['replace', 'Replace'], ['buy again', 'Buy again']]} /></div></PickItem>;
}

/* ---------- price alerts ---------- */
function Watches({ close }: { close: () => void }) {
  const { s, act } = useApp(), price = usePrice(), [form, setForm] = useState<Watch | 'new' | null>(s.watches.length ? null : 'new'), all = [...s.watches].sort((a, b) => +(b.state === 'broken') - +(a.state === 'broken') || (b.created ?? 0) - (a.created ?? 0));
  if (form) return <WatchForm w={form === 'new' ? undefined : form} s={s} close={close} back={() => s.watches.length ? setForm(null) : close()} done={() => setForm(null)} />;
  return <Sheet title="Price alerts" close={close}>
    {all.length ? <ul className="divide-y border-y">{all.map(w => { const url = shopLink(w.url), first = w.prices?.[0], broken = w.state === 'broken', line = [w.size && (w.inStock === undefined ? w.size : `${w.size} ${w.inStock ? 'in stock' : 'sold out'}`), w.target !== undefined && `below ${price(w.target, w.currency)}`].filter(Boolean).join(', ');
      return <li key={w.id} className="flex items-center gap-3 py-3"><span className="block h-14 w-11 shrink-0 overflow-hidden bg-tile"><ShopPic id={w.image} small /></span>
        <div className="flex-1 text-sm">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="-my-3 block py-3 no-underline hover:underline"><span className="line-clamp-2">{w.title}</span></a> : w.title}{line && <span className="block text-[13px] text-muted-foreground">{cap(line)}</span>}{broken || w.error ? <span className="block text-[13px] text-destructive">{broken ? 'Price not readable' : 'Not read today'}</span> : w.state === 'off' && <span className="block text-[13px] text-muted-foreground">Paused</span>}</div>
        <div className="text-right text-sm">{w.price !== undefined ? <>{price(w.price, w.currency)}{first && first.price > w.price && <s className="block text-[13px] text-muted-foreground"><span className="sr-only">Before </span>{price(first.price, w.currency)}</s>}</> : !w.error && w.state === 'on' && <Spinner label="Reading" />}</div>
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="-mr-2" aria-label={`More for ${w.title}`} title="More"><Icon k="more" size={18} /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{broken && <DropdownMenuItem onSelect={() => act('PATCH', `/api/watches/${w.id}`, { state: 'on' }, 'Reading')}>Try again</DropdownMenuItem>}<DropdownMenuItem onSelect={() => setForm(w)}>Edit</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={() => act('DELETE', `/api/watches/${w.id}`, undefined, 'Deleted')}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></li>; })}</ul> : <p className="py-4 text-sm">No price alerts</p>}
    <div className="flex justify-end"><Button size="sm" onClick={() => setForm('new')}>Add</Button></div></Sheet>;
}
function WatchForm({ w, s, close, back, done }: { w?: Watch; s: State; close: () => void; back: () => void; done: () => void }) {
  const { act } = useApp(), price = usePrice(), [url, setUrl] = useState(''), [size, setSize] = useState(w?.size ?? ''), [target, setTarget] = useState(w?.target), [busy, wait] = useState(false), [err, setErr] = useState(''), past = [...w?.prices ?? []].reverse().slice(0, 5);
  const save = async () => { if (!w && !/\w\.\w/.test(url)) return setErr('Paste a product link'); wait(true); const r = await (w ? act('PATCH', `/api/watches/${w.id}`, { size: size.trim() || null, target: target ?? null }, 'Saved') : act('POST', '/api/watches', { url: /^https?:/i.test(url.trim()) ? url.trim() : 'https://' + url.trim(), ...(size.trim() && { size: size.trim() }), ...(target && { target }) }, 'Added')); wait(false); if (r) done(); };
  return <Sheet title={w ? 'Edit price alert' : 'Add price alert'} close={close}><form noValidate className="grid gap-5" onSubmit={e => { e.preventDefault(); save(); }}>
    {w ? <p className="text-sm">{w.title}</p> : <div><Field label="Product link"><Input type="url" inputMode="url" autoComplete="off" autoFocus placeholder="https://shop.com/product" maxLength={2000} className={TALL} aria-invalid={!!err} value={url} onChange={e => { setUrl(e.target.value); setErr(''); }} /></Field>{err && <p className="mt-1.5 text-[13px] text-destructive" role="alert">{err}</p>}</div>}
    <div className="grid grid-cols-2 gap-3"><Field label="Size"><Input value={size} maxLength={40} autoComplete="off" placeholder="Any" className={TALL} onChange={e => setSize(e.target.value)} /></Field><Field label={`Below, ${w?.currency ?? s.settings.currency}`}><NumberInput className={BOX} value={target} set={setTarget} placeholder="Any drop" /></Field></div>
    {past.length > 1 && <dl className="divide-y border-y text-sm">{past.map(x => <div key={x.at} className="flex justify-between py-2"><dt className="text-muted-foreground">{date(x.at)}</dt><dd>{price(x.price, w?.currency)}</dd></div>)}</dl>}
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" size="sm" onClick={back}>Cancel</Button><Button size="sm" disabled={busy}>{busy ? <Spinner label="Saving" /> : 'Save'}</Button></div></form></Sheet>;
}

/* ---------- budget and shops ---------- */
/** Sizes are not here: they are in Fit, and the search takes them from there. */
function Prefs({ s, close }: { s: State; close: () => void }) {
  const { act } = useApp(), t = s.settings, [v, setV] = useState(() => ({ dept: t.dept, country: t.country, budget: t.budget, dealsEvery: t.dealsEvery, fitAuto: t.fitAuto, shops: t.shops })), [shop, setShop] = useState(''), [busy, wait] = useState(false), set = (p: Partial<typeof v>) => setV(o => ({ ...o, ...p }));
  const add = () => { const x = shop.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/.*$/, '').slice(0, 80); setShop(''); if (x && !v.shops.some(y => y.toLowerCase() === x.toLowerCase())) { set({ shops: [...v.shops, x].slice(0, 40) }); return [...v.shops, x]; } return v.shops; };
  const save = async () => { const shops = add(); wait(true); const p: Partial<Record<keyof Settings, unknown>> = { dept: v.dept, country: v.country, ...(v.country !== t.country && { currency: currencyOf(v.country) ?? t.currency }), budget: v.budget || null, dealsEvery: v.dealsEvery, fitAuto: v.fitAuto, shops }; const r = await act('PATCH', '/api/settings', p, 'Saved'); wait(false); if (r) close(); };
  return <Sheet title="Budget and shops" close={close}><form className="grid gap-5" onSubmit={e => { e.preventDefault(); save(); }}>
    <div className="grid grid-cols-2 gap-3"><Field label={`Max price, ${v.country !== t.country ? currencyOf(v.country) ?? t.currency : t.currency}`}><NumberInput className={BOX} value={v.budget} set={budget => set({ budget })} placeholder="No limit" /></Field>
      <div className="grid gap-1.5 text-sm"><span className="font-medium" aria-hidden="true">Deliver to</span><Select value={v.country} onValueChange={country => set({ country })}><SelectTrigger aria-label="Deliver to" className="h-11! w-full pointer-fine:h-9!"><SelectValue /></SelectTrigger><SelectContent>{countries(v.country).map(([c, w]) => <SelectItem key={c} value={c}>{w}</SelectItem>)}</SelectContent></Select></div></div>
    <div className="grid justify-items-start gap-1.5 text-sm"><span className="font-medium" aria-hidden="true">Department</span><Seg label="Department" value={v.dept} set={dept => set({ dept })} options={[['women', 'Women'], ['men', 'Men'], ['any', 'Both']]} /></div>
    <div className="grid gap-2"><div className="flex items-end gap-2"><div className="flex-1"><Field label="Shops first"><Input value={shop} maxLength={80} autoComplete="off" autoCapitalize="none" placeholder="arket.com" className={TALL} onChange={e => setShop(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /></Field></div><Button type="button" variant="outline" size="sm" onClick={() => add()}>Add</Button></div>
      {v.shops.length > 0 && <div className="flex flex-wrap gap-2">{v.shops.map(x => <span className="inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9" key={x}>{x}<button type="button" className="-my-px grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9" aria-label={`Remove ${x}`} onClick={() => set({ shops: v.shops.filter(y => y !== x) })}><Icon k="close" size={14} /></button></span>)}</div>}</div>
    {able(s, 'search') && <div className="grid justify-items-start gap-1.5 text-sm"><span className="font-medium" aria-hidden="true">Automatic search</span><Seg label="Automatic search" value={v.dealsEvery} set={dealsEvery => set({ dealsEvery })} options={[['never', 'Off'], ['weekly', 'Weekly'], ['daily', 'Daily']]} /></div>}
    {able(s, 'tryon') && <Toggle on={v.fitAuto} set={fitAuto => set({ fitAuto })}>Show finds on me</Toggle>}
    <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3"><Button type="button" variant="outline" size="sm" onClick={close}>Cancel</Button><Button size="sm" disabled={busy}>Save</Button></div></form></Sheet>;
}
