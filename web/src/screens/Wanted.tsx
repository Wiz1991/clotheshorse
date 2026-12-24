// #wardrobe-wanted. Things that are not owned yet: does this one from a shop fit and go with the rest, prices being watched, and what is to be replaced.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Deal, GarmentFit, GarmentType, Item, ShopPage, State, Watch } from '../../../shared/types.ts';
import { SLOT_NAMES, TYPES, ctxOf, kindOf, outfits, pieces, slot } from '../../../shared/logic.ts';
import { sameColour } from '../../../shared/stylist.ts';
import { useApp } from '../lib/store.tsx';
import { api, type ApiFail } from '../lib/api.ts';
import { flatParts, flatPicture, type FlatKey } from '../lib/figure.ts';
import { FIT_SLOTS, among, around, bestSize, fits, judge, question, readSizes, refOf, type Sized } from '../lib/fitcheck.ts';
import { usePrice } from '../lib/price.ts';
import { go } from '../lib/route.ts';
import { able, cap, date } from '../lib/words.ts';
import { Field, Icon, Pic, Seg, Sheet, Spinner } from '../ui/kit.tsx';
import { Head, href } from '../ui/Pieces.tsx';
import { NumberInput } from '../ui/ItemForm.tsx';
import { copyText } from '../ui/PlanBits.tsx';
import { SearchPrefs } from '../ui/SearchPrefs.tsx';
import { SizePick, Verdict, useUnit } from '../ui/FitReport.tsx';
import { Fold, Report, Tile } from '../ui/FitCheck.tsx';
import { BOX, PickItem, ShopPic, TALL, shopLink } from '../ui/ShopBits.tsx';
import { Accordion } from '../ui/shadcn/accordion.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';
import { Textarea } from '../ui/shadcn/textarea.tsx';

/** Marks for a piece that should be bought again. */
const MARK = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;
const marked = (i: Item) => i.tags.find(t => MARK.test(t)), unmark = (i: Item) => i.tags.filter(t => !MARK.test(t));

export function Wanted() { return <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16"><Check /><div className="grid gap-10"><Found /><Watches /><Saved /><Again /></div></div>; }

/* ---------- something from a shop ---------- */
type Mode = 'link' | 'chart' | 'type';
interface Draft { type: GarmentType; mode: Mode; url: string; text: string; sizes: string; own: Record<string, GarmentFit>; got: Sized[] | null; at: number | null; /** what the shop says about the link: without a type nobody knows what it is yet */ page: { url: string; type?: GarmentType; sizes: string[]; note?: string; about?: ShopPage } | null; name: string } // at: the size being looked at; null follows the advice
let kept: Draft | null = null; // stays while the app is open, so a look at another screen loses nothing
const TYPE_GROUPS = FIT_SLOTS.map(k => [SLOT_NAMES[k], (Object.keys(TYPES) as GarmentType[]).filter(t => TYPES[t].slot === k)] as const);
const COL: Partial<Record<GarmentType, string>> = { jeans: '#2b3f66', shirt: '#dfe5ee', dress: '#3a3c42', chinos: '#b7a27f', trousers: '#4a4d55', coat: '#3b3d42' };
const usual = (s: State, t: GarmentType) => { const n = new Map<string, number>(); for (const i of s.items) if (i.size && slot(i) === TYPES[t].slot) n.set(i.size, (n.get(i.size) ?? 0) + (i.type === t ? 3 : 1)); return s.settings.sizes[t] || s.settings.sizes[TYPES[t].slot] || [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; };
const EMPTY = (s: State): Draft => ({ type: 'tee', mode: 'link', url: '', text: '', sizes: around(usual(s, 'tee')).join(', '), own: {}, got: null, at: null, page: null, name: '' });
/** A product, before anything is known of it, as a garment that rules and drawings can work with. */
const asItem = (x: Partial<Item> & Pick<Item, 'type' | 'name'>): Item => ({ brand: '', colour: '', hex: COL[x.type] ?? '#5f6f86', pattern: 'plain', texture: TYPES[x.type].slot === 'bottom' ? 'twill' : 'jersey', size: '', comp: [], tags: [], status: 'ready', wears: 0, total: 0, photos: {}, src: {}, created: 0, updated: 0, ...x, id: 'check' });
/** Own pieces from the best outfits with it, the closest first. */
function goesWith(s: State, i: Item): Item[] {
  const own = s.items.filter(x => !x.home && !x.sport && x.status !== 'away'), occ = (i.f ?? TYPES[i.type].f) >= 3.6 ? 'smart' as const : 'casual' as const, k = slot(i), warm = k === 'outer' || k === 'mid' ? 9 : 17;
  return [...new Set(outfits([...own, i], { ...ctxOf(s, occ), temp: warm, rain: false }, { lock: { [k]: i }, n: 3 }).flatMap(o => pieces(o.o)))].filter(x => x.id !== i.id && slot(x) !== 'extra').slice(0, 5);
}

/** Is it worth buying? From a product page; a pasted size chart or typed numbers say at least whether it fits. */
function Check() {
  const { s, act, say } = useApp(), [d, setD] = useState<Draft>(() => kept ?? EMPTY(s)), set = (p: Partial<Draft>) => setD(o => kept = { ...o, ...p }), body = s.settings.body, [busy, wait] = useState(''), [err, setErr] = useState<{ text: string; code?: string } | null>(null), stop = useRef<AbortController | null>(null), out = useRef<HTMLDivElement>(null); useEffect(() => () => stop.current?.abort(), []); useEffect(() => setErr(null), [d.mode]);
  const sizes = readSizes(d.sizes), parts = flatParts(d.type), ref = refOf(s, { type: d.type }), typed: Sized[] = (sizes.length ? sizes : ['']).map(z => ({ size: z, fit: d.own[z] })), list = d.mode === 'type' ? typed.some(t => t.fit && Object.values(t.fit).some(Boolean)) ? typed : null : d.got;
  const link = d.mode === 'link', url = /^https?:/i.test(d.url.trim()) ? d.url.trim() : 'https://' + d.url.trim(), page = link && d.page?.url === url ? d.page : null, known = !link || !!page?.type;
  const run = async (p: Partial<Draft> = {}) => {
    let o = { ...d, ...p }; if (link && !/\w\.\w/.test(o.url)) return setErr({ text: 'Paste a product link' }); if (d.mode === 'chart' && !/\d/.test(o.text)) return setErr({ text: 'Paste the size chart' });
    stop.current?.abort(); const c = stop.current = new AbortController(), got: Sized[] = [], ask = async (b: object) => (await api<{ data?: { fit?: GarmentFit; note?: string; type?: GarmentType; name?: string; sizes?: string[]; about?: ShopPage } }>('POST', '/api/fit/sizechart', b, c.signal)).data ?? {}; setErr(null); set({ ...p, got: null });
    try {
      if (link && o.page?.url !== url) { // what is it? Only then is there a type to read the chart for
        wait('Reading'); const f = await ask({ url }), type = f.type && fits({ type: f.type }) ? f.type : undefined, next = { page: { url, type, sizes: f.sizes ?? [], note: f.note, about: f.about }, name: f.name ?? '', own: {}, ...(type && { type, sizes: among(usual(s, type), f.sizes ?? []).join(', ') }) }; set(next); o = { ...o, ...next }; if (f.type && !type) return setErr({ text: 'Only clothes can be checked' });
      }
      const all = readSizes(o.sizes), shut = link ? o.page!.note : undefined; if (link && !shut && !o.page!.type) return setErr({ text: 'Choose the type' }); if (!shut && !all.length) return setErr({ text: 'Add a size' });
      if (shut) got.push(...(all.length ? all : ['']).map(size => ({ size, note: shut })));
      else for (const z of all) { wait(`Reading ${z}`); const r = await ask({ ...(link ? { url } : { text: o.text }), type: o.type, size: z }), f = Object.fromEntries(Object.entries(r.fit ?? {}).filter(([, v]) => v)) as GarmentFit; got.push({ size: z, note: r.note, ...(Object.keys(f).length && { fit: f }) }); }
      set({ got, at: null }); setTimeout(() => out.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }), 60); }
    catch (e) { if ((e as Error).name !== 'AbortError') setErr({ text: (e as Error).message, code: (e as ApiFail).code }); } finally { if (stop.current === c) wait(''); }
  };
  const judged = list?.map(z => ({ ...z, j: judge({ type: d.type, fit: z.fit }, body, ref) })), take = list && bestSize(d.type, list, body, ref), at = Math.min(d.at ?? take?.at ?? 0, (list?.length ?? 1) - 1), sel = judged?.[at], notes = [...new Set(list?.filter(z => !z.fit).map(z => z.note).filter((x): x is string => !!x))];
  const name = page ? d.name.trim() : '', ghost = useMemo(() => asItem({ ...page?.about?.item, type: d.type, name: name || `The ${kindOf({ type: d.type })}`, size: sel?.size ?? '', fit: sel?.fit }), [d.type, name, sel?.size, sel?.fit, page?.about]), q = question(d.type, sizes, name);
  const newType = (t: GarmentType) => { const p: Partial<Draft> = { type: t, own: {}, got: null, at: null, ...((!known || TYPES[t].slot !== TYPES[d.type].slot) && { sizes: among(usual(s, t), page?.sizes ?? []).join(', ') }), ...(page && { page: { ...page, type: t } }) }; if (page) run(p); else set(p); };
  return <section aria-label="Check" className="scroll-mt-20"><Head title="Check"><Seg label="What to check" value={link ? 'link' : 'chart'} set={m => set({ mode: m })} options={[['link', 'Shop link'], ['chart', 'Size chart']]} /></Head>
    <div className="grid gap-6"><form noValidate className="grid gap-4" onSubmit={e => { e.preventDefault(); run(); }}>
      {link && <Field label="Product link"><Input type="url" inputMode="url" autoComplete="off" className={TALL} value={d.url} placeholder="https://shop.com/product" maxLength={2000} onChange={e => set({ url: e.target.value, got: null, at: null })} /></Field>}
      {d.mode === 'chart' && <Field label="Size chart"><Textarea rows={5} className="min-h-32" value={d.text} maxLength={20000} placeholder={'Size  S  M  L\nChest  51  54  57\nLength  69  71  73'} onChange={e => set({ text: e.target.value })} /></Field>}
      <div className="flex flex-wrap items-end gap-3">{(!link || page) && <>{page && <div className="flex-1 basis-60"><Field label="Name"><Input value={d.name} autoComplete="off" maxLength={120} className={TALL} onChange={e => set({ name: e.target.value })} /></Field></div>}<div className="grid w-40 gap-1.5 text-sm"><span className="font-medium" aria-hidden="true">Type</span><Select value={known ? d.type : ''} onValueChange={v => { if (v) newType(v as GarmentType); }}><SelectTrigger aria-label="Type" className="h-11! w-full pointer-fine:h-9!"><SelectValue placeholder="Choose" /></SelectTrigger><SelectContent>{TYPE_GROUPS.map(([g, ts]) => <SelectGroup key={g}><SelectLabel>{g}</SelectLabel>{ts.map(t => <SelectItem key={t} value={t}>{TYPES[t].label}</SelectItem>)}</SelectGroup>)}</SelectContent></Select></div>
        <div className="w-32"><Field label="Sizes"><Input value={d.sizes} autoComplete="off" autoCapitalize="characters" placeholder="M, L" maxLength={60} className={TALL} onChange={e => set({ sizes: e.target.value, at: null })} /></Field></div></>}
        {d.mode !== 'type' && <Button size="sm" disabled={!!busy}>{busy ? <Spinner label={busy} /> : 'Check'}</Button>}{!link && <Button type="button" variant="outline" size="sm" onClick={() => set({ mode: d.mode === 'type' ? 'chart' : 'type' })}>{d.mode === 'type' ? 'Paste chart' : 'Enter numbers'}</Button>}</div>
      {d.mode === 'type' && <Typed parts={parts} type={d.type} sizes={typed.map(t => t.size)} own={d.own} set={own => set({ own })} />}
      {err && <div className="flex flex-wrap items-center gap-3" role="alert"><p className="text-sm text-destructive">{err.text.replace(/\.$/, '')}</p>{err.code && err.code !== 'offline' && link && <Button type="button" variant="outline" size="sm" onClick={() => set({ mode: 'chart' })}>Paste chart</Button>}</div>}</form>
    {page && <Product page={page} name={name} url={url} size={sel?.size} />}
    <div ref={out} className="grid gap-6 empty:hidden" aria-live="polite">{judged && sel && (take ? <>
        <Verdict k={judged[take.at].j.k} text={judged[take.at].size ? take.text.replace(/\.$/, '') : judged[take.at].j.text} />
        {judged.length > 1 && <SizePick sizes={judged} on={at} pick={n => set({ at: n })} />}
        {sel.j.k === 'unknown' ? <Verdict k="unknown" text={sel.j.text} /> : <Report i={ghost} j={sel.j} />}</>
      : <><Verdict k="unknown" text="Fit unknown" />{notes.map(n => <p key={n} className="-mt-4 text-sm text-muted-foreground">{n.replace(/\.$/, '')}</p>)}
        {sel.j.why === 'body' ? <div><Button asChild size="sm"><a href="#you-size">Add my size</a></Button></div> : <>{link && <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => set({ mode: 'chart', got: null })}>Paste chart</Button><Button type="button" variant="outline" size="sm" onClick={() => set({ mode: 'type' })}>Enter numbers</Button></div>}{known && <Accordion type="single" collapsible className="border-t"><Fold title="Message to the shop"><p>{q}</p><div><Button type="button" variant="outline" size="sm" onClick={async () => say(await copyText(q) ? 'Copied' : 'Select and copy the text')}>Copy</Button></div></Fold></Accordion>}</>}</>)}</div>
    {page?.about?.item.hex && known && <Owned i={ghost} />}</div></section>;
}
/** The product itself, and the two things that can be done about it. */
function Product({ page, name, url, size }: { page: NonNullable<Draft['page']>; name: string; url: string; size?: string }) {
  const { act } = useApp(), price = usePrice(), [busy, wait] = useState(false), x = page.about, to = shopLink(url), alert = () => act('POST', '/api/watches', { url, ...(size && { size }) }, 'Added');
  const bought = async () => { wait(true); if (await act('POST', '/api/lookup', { text: url }, 'Bought')) { kept = null; go('add'); } wait(false); };
  return <div className="flex gap-4">{x && <span className="block h-32 w-24 shrink-0 overflow-hidden bg-tile"><ShopPic id={x.image} alt="" w={480} /></span>}
    <div className="grid min-w-0 flex-1 content-start gap-3">{x && <div className="text-sm">{to ? <a href={to} target="_blank" rel="noopener noreferrer" className="hit line-clamp-2 no-underline hover:underline">{name}</a> : name}<p className="text-[13px] text-muted-foreground">{[x.shop, x.item.colour].filter(Boolean).join(', ')}</p>{x.price !== undefined && <p className="mt-1">{price(x.price, x.currency)}</p>}</div>}
      <div className="flex flex-wrap gap-2">{x && <Button type="button" variant="outline" size="sm" onClick={alert}>Price alert</Button>}<Button type="button" variant="outline" size="sm" disabled={busy} onClick={bought}>{busy ? <Spinner label="Adding" /> : 'Bought it'}</Button></div></div></div>;
}
/** What is owned already: the same kind in the same colour, and what it would be worn with. */
function Owned({ i }: { i: Item }) {
  const { s } = useApp(), like = useMemo(() => s.items.filter(x => x.type === i.type && sameColour(x.hex, i.hex)).slice(0, 5), [s.items, i.type, i.hex]), goes = useMemo(() => goesWith(s, i), [s.items, i.type, i.hex]);
  return <>{([['You own', like], ['Goes with', goes]] as const).map(([t, a]) => a.length > 0 && <div key={t}><h3 className="mb-2 text-sm font-medium">{t}</h3><ul className="grid max-w-md grid-cols-5 gap-2" aria-label={t}>{a.map(x => <li key={x.id}><a href={href(x)} title={x.name} aria-label={x.name} className="block aspect-[4/5] bg-tile"><Pic item={x} w={240} alt="" className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0" /></a></li>)}</ul></div>)}</>;
}
/** Flat measurements for one or several sizes, next to a drawing that shows where each is taken. */
function Typed({ parts, type, sizes, own, set }: { parts: ReturnType<typeof flatParts>; type: GarmentType; sizes: string[]; own: Record<string, GarmentFit>; set: (o: Record<string, GarmentFit>) => void }) {
  const u = useUnit(), [on, focus] = useState<FlatKey | null>(null), html = useMemo(() => flatPicture({ type, hex: '#cbc4b7' }, { guide: true, active: on }), [type, on]), k = u === 'in' ? 2.54 : 1;
  return <div className="grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)]"><div className="grid place-items-center bg-tile p-3 [&>svg]:h-auto [&>svg]:max-h-72 [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: html }} />
    <table className="w-full text-sm"><thead><tr><th scope="col" className="pb-2 text-left font-normal text-muted-foreground">Flat, {u}</th>{sizes.map((z, n) => <th scope="col" key={n} className="pb-2 font-normal">{z}</th>)}</tr></thead><tbody>{parts.map((p, n) => <tr key={p.k}><th scope="row" className="py-1.5 pr-3 text-left font-normal"><span className="grid grid-cols-[1.25rem_minmax(0,1fr)]"><span className="text-muted-foreground">{n + 1}</span><span>{p.label}<span className="block text-[13px] text-muted-foreground max-sm:hidden">{p.how.replace(/\.$/, '')}</span></span></span></th>
      {sizes.map((z, m) => { const v = own[z]?.[p.k]; return <td key={m} className="w-18 py-1.5 pl-2 sm:w-20"><NumberInput key={u} className={BOX + ' px-2! text-center'} aria-label={`${p.label}${z ? `, ${z}` : ''}, ${u}`} value={v === undefined ? undefined : Math.round(v / (p.twice ? 2 : 1) / k * 10) / 10} onFocusCapture={() => focus(p.k)} onBlurCapture={() => focus(null)} set={x => set({ ...own, [z]: { ...own[z], [p.k]: x ? Math.round(x * k * (p.twice ? 2 : 1) * 10) / 10 : undefined } })} /></td>; })}</tr>)}</tbody></table></div>;
}

/* ---------- price alerts ---------- */
function Watches() {
  const { s, act } = useApp(), price = usePrice(), [form, setForm] = useState<Watch | 'new' | null>(null), all = [...s.watches].sort((a, b) => +(b.state === 'broken') - +(a.state === 'broken') || (b.created ?? 0) - (a.created ?? 0));
  return <section aria-label="Price alerts"><Head title="Price alerts"><Button variant="outline" size="sm" aria-label="Add price alert" onClick={() => setForm('new')}><Icon k="plus" size={16} />Add</Button></Head>
    {all.length > 0 && <ul className="divide-y border-y">{all.map(w => { const url = shopLink(w.url), first = w.prices?.[0], broken = w.state === 'broken', line = [w.size && (w.inStock === undefined ? w.size : `${w.size} ${w.inStock ? 'in stock' : 'sold out'}`), w.target !== undefined && `below ${price(w.target, w.currency)}`].filter(Boolean).join(', ');
      return <li key={w.id} className="flex items-center gap-3 py-3"><span className="block h-14 w-11 shrink-0 overflow-hidden bg-tile"><ShopPic id={w.image} small /></span>
        <div className="flex-1 text-sm">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="-my-3 block py-3 no-underline hover:underline"><span className="line-clamp-2">{w.title}</span></a> : w.title}{line && <span className="block text-[13px] text-muted-foreground">{cap(line)}</span>}{broken || w.error ? <span className="block text-[13px] text-destructive">{broken ? 'Price not readable' : 'Not read today'}</span> : w.state === 'off' && <span className="block text-[13px] text-muted-foreground">Paused</span>}</div>
        <div className="text-right text-sm">{w.price !== undefined ? <>{price(w.price, w.currency)}{first && first.price > w.price && <s className="block text-[13px] text-muted-foreground"><span className="sr-only">Before </span>{price(first.price, w.currency)}</s>}</> : !w.error && w.state === 'on' && <Spinner label="Reading" />}</div>
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="-mr-2" aria-label={`More for ${w.title}`} title="More"><Icon k="more" size={18} /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{broken && <DropdownMenuItem onSelect={() => act('PATCH', `/api/watches/${w.id}`, { state: 'on' }, 'Reading')}>Try again</DropdownMenuItem>}<DropdownMenuItem onSelect={() => setForm(w)}>Edit</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={() => act('DELETE', `/api/watches/${w.id}`, undefined, 'Deleted')}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></li>; })}</ul>}
    {form && <WatchForm w={form === 'new' ? undefined : form} s={s} close={() => setForm(null)} />}</section>;
}
function WatchForm({ w, s, close }: { w?: Watch; s: State; close: () => void }) {
  const { act } = useApp(), price = usePrice(), [url, setUrl] = useState(''), [size, setSize] = useState(w?.size ?? ''), [target, setTarget] = useState(w?.target), [busy, wait] = useState(false), [err, setErr] = useState(''), past = [...w?.prices ?? []].reverse().slice(0, 5);
  const save = async () => { if (!w && !/\w\.\w/.test(url)) return setErr('Paste a product link'); wait(true); const r = await (w ? act('PATCH', `/api/watches/${w.id}`, { size: size.trim() || null, target: target ?? null }, 'Saved') : act('POST', '/api/watches', { url: /^https?:/i.test(url.trim()) ? url.trim() : 'https://' + url.trim(), ...(size.trim() && { size: size.trim() }), ...(target && { target }) }, 'Added')); wait(false); if (r) close(); };
  return <Sheet title={w ? 'Edit price alert' : 'Add price alert'} close={close}><form noValidate className="grid gap-5" onSubmit={e => { e.preventDefault(); save(); }}>
    {w ? <p className="text-sm">{w.title}</p> : <div><Field label="Product link"><Input type="url" inputMode="url" autoComplete="off" autoFocus placeholder="https://shop.com/product" maxLength={2000} className={TALL} aria-invalid={!!err} value={url} onChange={e => { setUrl(e.target.value); setErr(''); }} /></Field>{err && <p className="mt-1.5 text-[13px] text-destructive" role="alert">{err}</p>}</div>}
    <div className="grid grid-cols-2 gap-3"><Field label="Size"><Input value={size} maxLength={40} autoComplete="off" placeholder="Any" className={TALL} onChange={e => setSize(e.target.value)} /></Field><Field label={`Below, ${w?.currency ?? s.settings.currency}`}><NumberInput className={BOX} value={target} set={setTarget} placeholder="Any drop" /></Field></div>
    {past.length > 1 && <dl className="divide-y border-y text-sm">{past.map(x => <div key={x.at} className="flex justify-between py-2"><dt className="text-muted-foreground">{date(x.at)}</dt><dd>{price(x.price, w?.currency)}</dd></div>)}</dl>}
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" size="sm" onClick={close}>Cancel</Button><Button size="sm" disabled={busy}>{busy ? <Spinner label="Saving" /> : 'Save'}</Button></div></form></Sheet>;
}

/* ---------- finds ---------- */
/** What the search came back with: things that go with what is owned. */
function Found() {
  const { s, act } = useApp(), [asked, ask] = useState(false), [prefs, setPrefs] = useState(false), busy = asked || s.notices.some(x => x.key === 'deals:running'), all = s.deals.filter(d => d.state === 'new').sort((a, b) => (b.found ?? b.checked) - (a.found ?? a.checked)); if (!able(s, 'search') && !all.length) return null;
  const find = async () => { ask(true); await act('POST', '/api/deals/run'); ask(false); };
  return <section aria-label="For you"><Head title="For you"><Button variant="ghost" size="icon" aria-label="Budget and shops" title="Budget and shops" onClick={() => setPrefs(true)}><Icon k="sliders" size={18} /></Button>{able(s, 'search') && <Button variant="outline" size="sm" disabled={busy} onClick={find}>{busy ? <Spinner label="Finding" /> : 'Find'}</Button>}</Head>
    {all.length > 0 && <ul className="divide-y border-y">{all.map(d => <Find key={d.id} d={d} />)}</ul>}{prefs && <SearchPrefs s={s} close={() => setPrefs(false)} />}</section>;
}
function Saved() {
  const { s } = useApp(), all = s.deals.filter(d => d.state === 'saved' && !s.watches.some(w => w.id === d.watchId)).sort((a, b) => (b.found ?? b.checked) - (a.found ?? a.checked)); if (!all.length) return null;
  return <section aria-label="Saved"><Head title="Saved" /><ul className="divide-y border-y">{all.map(d => <Find key={d.id} d={d} />)}</ul></section>;
}
function Find({ d }: { d: Deal }) {
  const { s, act } = useApp(), price = usePrice(), url = shopLink(d.url), on = s.tryons.find(t => t.id === d.tryon && t.state === 'ready')?.media, set = (state: Deal['state'], said: string) => act('PATCH', `/api/deals/${d.id}`, { state }, said);
  const bought = async () => { if (await act('POST', '/api/lookup', { text: d.url })) { await set('bought', 'Bought'); go('add'); } };
  return <li className="flex items-center gap-3 py-3"><span className="block h-14 w-11 shrink-0 overflow-hidden bg-tile"><ShopPic id={on ?? d.image} alt={on ? 'On you, made by AI' : ''} small /></span>
    <div className="min-w-0 flex-1 text-sm">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="-my-3 block py-3 no-underline hover:underline"><span className="line-clamp-2">{d.title}</span></a> : d.title}<span className="block text-[13px] text-muted-foreground">{d.shop}</span>{d.inStock === false && <span className="block text-[13px] text-destructive">{d.size ? `Size ${d.size} sold out` : 'Sold out'}</span>}</div>
    <div className="text-right text-sm">{d.verified ? <>{price(d.price, d.currency)}{d.was !== undefined && d.was > d.price && <s className="block text-[13px] text-muted-foreground"><span className="sr-only">Before </span>{price(d.was, d.currency)}</s>}</> : <span className="text-muted-foreground">Price in shop</span>}</div>
    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="-mr-2" aria-label={`More for ${d.title}`} title="More"><Icon k="more" size={18} /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={bought}>Bought it</DropdownMenuItem>{able(s, 'tryon') && d.image && s.bodyPhotos.length > 0 && <DropdownMenuItem onSelect={() => act('POST', `/api/deals/${d.id}/tryon`, undefined, 'Making picture')}>Try on</DropdownMenuItem>}{d.state === 'new' && <DropdownMenuItem onSelect={() => set('saved', 'Saved')}>Save</DropdownMenuItem>}<DropdownMenuItem onSelect={() => act('POST', '/api/watches', { url: d.url, ...(d.size && { size: d.size }) }, 'Added')}>Price alert</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={() => set('hidden', 'Discarded')}>Discard</DropdownMenuItem></DropdownMenuContent></DropdownMenu></li>;
}

/* ---------- replacements ---------- */
/** Pieces that are worn out, or so good that they should be bought again. Marked here or on the page of the piece. */
function Again() {
  const { s, act } = useApp(), list = s.items.filter(marked), [add, setAdd] = useState(false);
  return <section aria-label="Replace"><Head title="Replace"><Button variant="outline" size="sm" aria-label="Add replacement" onClick={() => setAdd(true)}><Icon k="plus" size={16} />Add</Button></Head>
    {list.length > 0 && <ul className="divide-y border-y">{list.map(i => <li key={i.id} className="flex min-h-20 items-center gap-3 py-3"><Tile i={i} /><p className="flex-1 text-sm"><a href={href(i)} className="-my-3 block py-3 no-underline hover:underline">{i.name}</a><span className="block text-[13px] text-muted-foreground">{[/^replace/i.test(marked(i)!) ? 'Replace' : 'Buy again', i.size].filter(Boolean).join(', ')}</span></p><Button variant="ghost" size="icon" className="-mr-2" aria-label={`Remove ${i.name}`} title="Remove" onClick={() => act('PATCH', `/api/items/${i.id}`, { tags: unmark(i) }, 'Removed')}><Icon k="close" size={18} /></Button></li>)}</ul>}
    {add && <Seek close={() => setAdd(false)} done={() => setAdd(false)} />}</section>;
}
function Seek({ close, done }: { close: () => void; done: () => void }) {
  const { s, act } = useApp(), [how, setHow] = useState<'replace' | 'buy again'>('replace'), all = useMemo(() => s.items.filter(i => !marked(i) && slot(i) !== 'base').sort((a, b) => b.total - a.total), [s.items]);
  return <PickItem title="Add replacement" items={all} line={i => i.colour} close={close} pick={async i => { if (await act('PATCH', `/api/items/${i.id}`, { tags: [...i.tags, how] }, 'Added')) done(); }}><div><Seg label="Reason" value={how} set={setHow} options={[['replace', 'Replace'], ['buy again', 'Buy again']]} /></div></PickItem>;
}
