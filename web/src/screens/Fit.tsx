// Fit: the person's size, whether an owned or a new garment fits it, and how an outfit looks on them.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { GarmentFit, GarmentType, Item, State } from '../../../shared/types.ts';
import { SLOT_NAMES, TYPES, ctxOf, kindOf, outfits, slot, type Outfit } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { api, type ApiFail } from '../lib/api.ts';
import { flatParts, flatPicture, type FlatKey } from '../lib/figure.ts';
import { FIT_SLOTS, among, around, bestSize, fits, judge, question, readSizes, refOf, type Judged, type RefSlot, type Sized } from '../lib/fitcheck.ts';
import { Chip, Empty, Field, Icon, Pic, Seg, Spinner } from '../ui/kit.tsx';
import { Head, Page, href } from '../ui/Pieces.tsx';
import { NumberInput } from '../ui/ItemForm.tsx';
import { copyText } from '../ui/PlanBits.tsx';
import { AgainstBest, Figure, FitTable, SizePick, UnitSwitch, Verdict, useUnit } from '../ui/FitReport.tsx';
import { BodyForm } from '../ui/BodyForm.tsx';
import { UsualSizes } from '../ui/Sizes.tsx';
import { BOX, PickItem, TALL, TabBar } from '../ui/DealCard.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/shadcn/accordion.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';
import { Tabs, TabsContent } from '../ui/shadcn/tabs.tsx';
import { Textarea } from '../ui/shadcn/textarea.tsx';
import { MeasureSheet } from './ItemMeasure.tsx';
import { TryOn } from './FitTryOn.tsx';
import { Style } from './FitStyle.tsx';

export function Fit({ id }: { id: string }) {
  const [view, setView] = useState(id === 'tryon' || id === 'style' ? id : 'size'); useEffect(() => { if (id === 'tryon' || id === 'style') setView(id); }, [id]);
  return <Page><div className="mb-2 flex min-h-11 items-center"><h1 className="text-2xl font-medium">Fit</h1></div>
    <Tabs value={view} onValueChange={setView} className="gap-0"><TabBar tabs={[['size', 'Size'], ['tryon', 'Try on'], ['style', 'Style']]} />
      <TabsContent value="size"><div className="grid items-start gap-12 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-16">
        <section aria-label="My size"><Head title="My size"><UnitSwitch /></Head><BodyForm /><UsualSizes /><Best /></section><Check id={id} /></div></TabsContent>
      <TabsContent value="tryon"><TryOn /></TabsContent>
      <TabsContent value="style"><Style measure={() => setView('size')} /></TabsContent></Tabs></Page>;
}
const Tile = ({ i }: { i: Item }) => <span className="block h-14 w-11 shrink-0 bg-tile"><Pic item={i} w={160} alt="" className="size-full object-contain p-0.5" /></span>;
const Fold = ({ title, children }: { title: string; children: ReactNode }) => <AccordionItem value={title} className="border-b!"><AccordionTrigger className="items-center py-3 font-normal hover:no-underline">{title}</AccordionTrigger><AccordionContent className="grid gap-4">{children}</AccordionContent></AccordionItem>;

/** The piece that fits best for each part of the body. Without measurements everything else is compared with it. */
function Best() {
  const { s, act, byId } = useApp(), body = s.settings.body, [pick, setPick] = useState<RefSlot | null>(null), slots = FIT_SLOTS.filter(k => s.items.some(i => slot(i) === k)); if (!slots.length) return null;
  const put = (k: RefSlot, id?: string) => act('PATCH', '/api/settings', { body: { ...body, refs: Object.fromEntries(Object.entries({ ...body.refs, [k]: id }).filter(([, v]) => v)) } }, id ? 'Saved' : 'Removed');
  return <><Accordion type="single" collapsible><Fold title="Best-fitting items"><ul className="divide-y">{slots.map(k => { const i = body.refs?.[k] ? byId(body.refs[k]!) : undefined; return <li key={k} className="flex min-h-14 items-center gap-3 py-2">{i && <Tile i={i} />}<p className="flex-1">{SLOT_NAMES[k]}{i && <span className="block truncate text-[13px] text-muted-foreground">{i.name}</span>}</p><Button variant="outline" size="sm" aria-label={`${i ? 'Change' : 'Choose'} ${SLOT_NAMES[k].toLowerCase()}`} onClick={() => setPick(k)}>{i ? 'Change' : 'Choose'}</Button></li>; })}</ul></Fold></Accordion>
    {pick && <PickItem title={SLOT_NAMES[pick]} items={s.items.filter(i => slot(i) === pick).sort((a, b) => +!!b.fit - +!!a.fit || (b.total || 0) - (a.total || 0))} line={i => i.fit ? i.size : 'Not measured'} on={body.refs?.[pick] ?? ''} close={() => setPick(null)} pick={async i => { await put(pick, i.id); setPick(null); }}>{body.refs?.[pick] && <Button variant="outline" size="sm" className="justify-self-start" onClick={async () => { await put(pick); setPick(null); }}>Remove</Button>}</PickItem>}</>;
}

/** What to draw around a piece: the best outfit with it, without anything that would cover it. */
function dress(s: State, i: Item): Item[] {
  const k = slot(i), lock: Partial<Record<keyof Outfit, Item | null>> = { [k]: i, ...(k !== 'outer' && { outer: null }), ...((k === 'top' || k === 'full') && { mid: null }) }, occ = (i.f ?? TYPES[i.type].f) >= 3.6 ? 'smart' as const : 'casual' as const, own = s.items.filter(x => !x.home && !x.sport && x.status !== 'away');
  const o = outfits(own.some(x => x.id === i.id) ? own : [...own, i], { ...ctxOf(s, occ), temp: k === 'outer' || k === 'mid' ? 9 : 17, rain: false }, { lock, n: 1 })[0]?.o ?? { [k]: i };
  return Object.values(o).filter((x): x is Item => !!x && slot(x) !== 'extra' && !(k === 'bottom' && slot(x) === 'mid' && !!o.top));
}
function Drawing({ i, j }: { i: Item; j: Judged }) { const { s } = useApp(), wear = useMemo(() => dress(s, i), [s.items, i]); return <div className="max-w-md"><Figure items={wear} body={s.settings.body} dept={s.settings.dept} rows={j.rows} focus={i.id} /></div>; }
/** The numbers behind a verdict, and the two closed details under them. */
function Report({ i, j }: { i: Item; j: Judged }) {
  const { s } = useApp(), body = s.settings.body, best = refOf(s, i), table = <FitTable j={j} body={body} fit={i.fit} />, against = best && j.ref && <AgainstBest best={best} j={j} />;
  return <>{j.rows.length ? table : against}<Accordion type="multiple" className="border-t">{j.rows.length > 0 && best && against && <Fold title={`Compared with ${best.name}`}>{against}</Fold>}<Fold title="Drawing"><Drawing i={i} j={j} /></Fold></Accordion></>;
}

/* ---------- check a size ---------- */
type Mode = 'item' | 'link' | 'chart' | 'type';
interface Draft { type: GarmentType; mode: Mode; item: string; url: string; text: string; sizes: string; own: Record<string, GarmentFit>; got: Sized[] | null; at: number | null; /** what the shop says about the link: without a type nobody knows what it is yet */ page: { url: string; type?: GarmentType; sizes: string[]; note?: string } | null; name: string } // at: the size being looked at; null follows the advice
let kept: Draft | null = null; // stays while the app is open, so a look at another screen loses nothing
const TYPE_GROUPS = FIT_SLOTS.map(k => [SLOT_NAMES[k], (Object.keys(TYPES) as GarmentType[]).filter(t => TYPES[t].slot === k)] as const);
const COL: Partial<Record<GarmentType, string>> = { jeans: '#2b3f66', shirt: '#dfe5ee', dress: '#3a3c42', chinos: '#b7a27f', trousers: '#4a4d55', coat: '#3b3d42' };
const usual = (s: State, t: GarmentType) => { const n = new Map<string, number>(); for (const i of s.items) if (i.size && slot(i) === TYPES[t].slot) n.set(i.size, (n.get(i.size) ?? 0) + (i.type === t ? 3 : 1)); return s.settings.sizes[t] || s.settings.sizes[TYPES[t].slot] || [...n].sort((a, b) => b[1] - a[1])[0]?.[0]; };
function Check({ id }: { id: string }) {
  const { s, byId } = useApp(), box = useRef<HTMLElement>(null), asked = byId(id), [d, setD] = useState<Draft>(() => { const o = kept ?? { type: 'tee', mode: 'item', item: '', url: '', text: '', sizes: around(usual(s, 'tee')).join(', '), own: {}, got: null, at: null, page: null, name: '' } satisfies Draft; return asked && fits(asked) ? { ...o, mode: 'item', item: asked.id } : id === 'check' && o.mode === 'item' ? { ...o, mode: 'link' } : o; });
  const set = (p: Partial<Draft>) => setD(o => kept = { ...o, ...p });
  useEffect(() => { if (asked || id === 'check') { const t = setTimeout(() => { const r = box.current?.getBoundingClientRect(); if (r && r.top > innerHeight / 2) box.current!.scrollIntoView({ block: 'start' }); }, 50); return () => clearTimeout(t); } }, []);
  return <section ref={box} aria-label="Check a size" className="scroll-mt-20 lg:max-w-3xl"><Head title="Check a size"><Seg label="What to check" value={d.mode === 'type' ? 'chart' : d.mode} set={m => set({ mode: m })} options={[['item', 'Item'], ['link', 'Shop link'], ['chart', 'Size chart']]} /></Head>
    <div className="grid gap-6">{d.mode === 'item' ? <Owned id={d.item} set={item => set({ item })} /> : <New d={d} set={set} />}</div></section>;
}

/** Worth a second look. Being a little different from the best one is not. */
const amiss = (j?: Judged) => !!j && (j.k === 'bad' || (j.k === 'warn' && j.by === 'body'));
function Owned({ id, set }: { id: string; set: (id: string) => void }) {
  const { s, act } = useApp(), body = s.settings.body, all = useMemo(() => s.items.filter(fits).sort((a, b) => FIT_SLOTS.indexOf(slot(a) as RefSlot) - FIT_SLOTS.indexOf(slot(b) as RefSlot)), [s.items]), [open, setOpen] = useState<'pick' | 'measure' | null>(null), [bad, only] = useState(false);
  const verdicts = useMemo(() => new Map(all.map(i => [i.id, judge(i, body, refOf(s, i))])), [all, body]), i = all.find(x => x.id === id) ?? all.find(x => s.wearing?.ids.includes(x.id) && x.fit) ?? all.find(x => verdicts.get(x.id)!.k !== 'unknown') ?? all[0];
  if (!i) return <Empty title="No clothes yet"><Button asChild><a href="#add">Add clothes</a></Button></Empty>;
  const j = verdicts.get(i.id)!, k = slot(i) as RefSlot, best = body.refs?.[k] === i.id, off = all.filter(x => amiss(verdicts.get(x.id)));
  const mark = () => act('PATCH', '/api/settings', { body: { ...body, refs: Object.fromEntries(Object.entries({ ...body.refs, [k]: best ? undefined : i.id }).filter(([, v]) => v)) } }, best ? 'Removed' : 'Saved');
  return <><div className="flex items-center gap-4"><a href={href(i)} tabIndex={-1} aria-hidden="true" className="block h-24 w-19 shrink-0 bg-tile"><Pic item={i} w={240} alt="" className="size-full object-contain p-1" /></a><p className="flex-1 text-sm"><a href={href(i)} className="no-underline hover:underline">{i.name}</a><span className="block text-[13px] text-muted-foreground">{[i.brand, i.size].filter(Boolean).join(', ') || i.colour}</span></p><Button variant="outline" size="sm" onClick={() => setOpen('pick')}>Change</Button></div>
    <Verdict k={j.k} text={j.text} />
    {j.k === 'unknown' ? <Missing j={j} measure={() => setOpen('measure')} /> : <Report i={i} j={j} />}
    {i.fit && <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => setOpen('measure')}>Edit measurements</Button><Button variant="outline" size="sm" aria-pressed={best} onClick={mark}>{best && <Icon k="ok" size={16} />}Best fit</Button></div>}
    {open === 'pick' && <PickItem title="Item" items={bad ? off : all} line={x => { const v = verdicts.get(x.id)!; return v.k === 'unknown' ? x.size : v.text; }} mark={x => { const v = verdicts.get(x.id)!; return v.k === 'unknown' ? undefined : v.k; }} on={i.id} close={() => setOpen(null)} pick={x => { set(x.id); setOpen(null); }}>{off.length > 0 && <div><Chip on={bad} onClick={() => only(!bad)}>Does not fit ({off.length})</Chip></div>}</PickItem>}
    {open === 'measure' && <MeasureSheet i={i} close={() => setOpen(null)} />}</>;
}
/** Exactly what is needed before anything can be said. */
const Missing = ({ j, measure }: { j: Judged; measure?: () => void }) => j.why === 'garment' ? measure ? <div><Button size="sm" onClick={measure}>Add measurements</Button></div> : null : <div><Button size="sm" onClick={() => document.getElementById('fit-chest')?.focus()}>Add my size</Button></div>;

/** Something that is not owned yet: from a product page, a pasted size chart or typed numbers. */
function New({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const { s, act, say } = useApp(), body = s.settings.body, [busy, wait] = useState(''), [err, setErr] = useState<{ text: string; code?: string } | null>(null), stop = useRef<AbortController | null>(null), out = useRef<HTMLDivElement>(null); useEffect(() => () => stop.current?.abort(), []); useEffect(() => setErr(null), [d.mode]);
  const sizes = readSizes(d.sizes), parts = flatParts(d.type), ref = refOf(s, { type: d.type }), typed: Sized[] = (sizes.length ? sizes : ['']).map(z => ({ size: z, fit: d.own[z] })), list = d.mode === 'type' ? typed.some(t => t.fit && Object.values(t.fit).some(Boolean)) ? typed : null : d.got;
  const link = d.mode === 'link', url = /^https?:/i.test(d.url.trim()) ? d.url.trim() : 'https://' + d.url.trim(), page = link && d.page?.url === url ? d.page : null, known = !link || !!page?.type;
  const run = async (p: Partial<Draft> = {}) => {
    let o = { ...d, ...p }; if (link && !/\w\.\w/.test(o.url)) return setErr({ text: 'Paste a product link' }); if (d.mode === 'chart' && !/\d/.test(o.text)) return setErr({ text: 'Paste the size chart' });
    stop.current?.abort(); const c = stop.current = new AbortController(), got: Sized[] = [], ask = async (b: object) => (await api<{ data?: { fit?: GarmentFit; note?: string; type?: GarmentType; name?: string; sizes?: string[] } }>('POST', '/api/fit/sizechart', b, c.signal)).data ?? {}; setErr(null); set({ ...p, got: null });
    try {
      if (link && o.page?.url !== url) { // what is it? Only then is there a type to read the chart for
        wait('Reading'); const f = await ask({ url }), type = f.type && fits({ type: f.type }) ? f.type : undefined, next = { page: { url, type, sizes: f.sizes ?? [], note: f.note }, name: f.name ?? '', own: {}, ...(type && { type, sizes: among(usual(s, type), f.sizes ?? []).join(', ') }) }; set(next); o = { ...o, ...next }; if (f.type && !type) return setErr({ text: 'Only clothes can be checked' });
      }
      const all = readSizes(o.sizes), shut = link ? o.page!.note : undefined; if (link && !shut && !o.page!.type) return setErr({ text: 'Choose the type' }); if (!shut && !all.length) return setErr({ text: 'Add a size' });
      if (shut) got.push(...(all.length ? all : ['']).map(size => ({ size, note: shut })));
      else for (const z of all) { wait(`Reading ${z}`); const r = await ask({ ...(link ? { url } : { text: o.text }), type: o.type, size: z }), f = Object.fromEntries(Object.entries(r.fit ?? {}).filter(([, v]) => v)) as GarmentFit; got.push({ size: z, note: r.note, ...(Object.keys(f).length && { fit: f }) }); }
      set({ got, at: null }); setTimeout(() => out.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }), 60); }
    catch (e) { if ((e as Error).name !== 'AbortError') setErr({ text: (e as Error).message, code: (e as ApiFail).code }); } finally { if (stop.current === c) wait(''); }
  };
  const judged = list?.map(z => ({ ...z, j: judge({ type: d.type, fit: z.fit }, body, ref) })), take = list && bestSize(d.type, list, body, ref), at = Math.min(d.at ?? take?.at ?? 0, (list?.length ?? 1) - 1), sel = judged?.[at], notes = [...new Set(list?.filter(z => !z.fit).map(z => z.note).filter((x): x is string => !!x))];
  const name = page ? d.name.trim() : '', ghost = useMemo((): Item => ({ id: 'check', type: d.type, name: name || `The ${kindOf({ type: d.type })}`, brand: '', colour: '', hex: COL[d.type] ?? '#5f6f86', pattern: 'plain', texture: TYPES[d.type].slot === 'bottom' ? 'twill' : 'jersey', size: sel?.size ?? '', comp: [], fit: sel?.fit, tags: [], status: 'ready', wears: 0, total: 0, photos: {}, src: {}, created: 0, updated: 0 }), [d.type, name, sel?.size, sel?.fit]), q = question(d.type, sizes, name);
  const newType = (t: GarmentType) => { const p: Partial<Draft> = { type: t, own: {}, got: null, at: null, ...((!known || TYPES[t].slot !== TYPES[d.type].slot) && { sizes: among(usual(s, t), page?.sizes ?? []).join(', ') }), ...(page && { page: { ...page, type: t } }) }; if (page) run(p); else set(p); };
  return <><form noValidate className="grid gap-4" onSubmit={e => { e.preventDefault(); run(); }}>
      {link && <Field label="Product link"><Input type="url" inputMode="url" autoComplete="off" className={TALL} value={d.url} placeholder="https://shop.com/product" maxLength={2000} onChange={e => set({ url: e.target.value, got: null, at: null })} /></Field>}
      {d.mode === 'chart' && <Field label="Size chart"><Textarea rows={5} className="min-h-32" value={d.text} maxLength={20000} placeholder={'Size  S  M  L\nChest  51  54  57\nLength  69  71  73'} onChange={e => set({ text: e.target.value })} /></Field>}
      <div className="flex flex-wrap items-end gap-3">{(!link || page) && <>{page && <div className="flex-1 basis-60"><Field label="Name"><Input value={d.name} autoComplete="off" maxLength={120} className={TALL} onChange={e => set({ name: e.target.value })} /></Field></div>}<div className="grid w-40 gap-1.5 text-sm"><span className="font-medium" aria-hidden="true">Type</span><Select value={known ? d.type : ''} onValueChange={v => { if (v) newType(v as GarmentType); }}><SelectTrigger aria-label="Type" className="h-11! w-full pointer-fine:h-9!"><SelectValue placeholder="Choose" /></SelectTrigger><SelectContent>{TYPE_GROUPS.map(([g, ts]) => <SelectGroup key={g}><SelectLabel>{g}</SelectLabel>{ts.map(t => <SelectItem key={t} value={t}>{TYPES[t].label}</SelectItem>)}</SelectGroup>)}</SelectContent></Select></div>
        <div className="w-32"><Field label="Sizes"><Input value={d.sizes} autoComplete="off" autoCapitalize="characters" placeholder="M, L" maxLength={60} className={TALL} onChange={e => set({ sizes: e.target.value, at: null })} /></Field></div></>}
        {d.mode !== 'type' && <Button size="sm" disabled={!!busy}>{busy ? <Spinner label={busy} /> : 'Check'}</Button>}{!link && <Button type="button" variant="outline" size="sm" onClick={() => set({ mode: d.mode === 'type' ? 'chart' : 'type' })}>{d.mode === 'type' ? 'Paste chart' : 'Enter numbers'}</Button>}</div>
      {d.mode === 'type' && <Typed parts={parts} type={d.type} sizes={typed.map(t => t.size)} own={d.own} set={own => set({ own })} />}
      {err && <div className="flex flex-wrap items-center gap-3" role="alert"><p className="text-sm text-destructive">{err.text.replace(/\.$/, '')}</p>{err.code && err.code !== 'offline' && link && <Button type="button" variant="outline" size="sm" onClick={() => set({ mode: 'chart' })}>Paste chart</Button>}</div>}</form>
    <div ref={out} className="grid gap-6 empty:hidden" aria-live="polite">{judged && sel && (take ? <>
        <Verdict k={judged[take.at].j.k} text={judged[take.at].size ? take.text.replace(/\.$/, '') : judged[take.at].j.text} />
        {judged.length > 1 && <SizePick sizes={judged} on={at} pick={n => set({ at: n })} />}
        {sel.j.k === 'unknown' ? <Verdict k="unknown" text={sel.j.text} /> : <Report i={ghost} j={sel.j} />}
        {link && d.url && <div><Button type="button" variant="outline" size="sm" onClick={() => act('POST', '/api/watches', { url: d.url, ...(sel.size && { size: sel.size }) }, 'Added')}>Price alert</Button></div>}</>
      : <><Verdict k="unknown" text="Unknown" />{notes.map(n => <p key={n} className="-mt-4 text-sm text-muted-foreground">{n.replace(/\.$/, '')}</p>)}
        {sel.j.why === 'body' ? <Missing j={sel.j} /> : <>{link && <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => set({ mode: 'chart', got: null })}>Paste chart</Button><Button type="button" variant="outline" size="sm" onClick={() => set({ mode: 'type' })}>Enter numbers</Button></div>}{known && <Accordion type="single" collapsible className="border-t"><Fold title="Message to the shop"><p>{q}</p><div><Button type="button" variant="outline" size="sm" onClick={async () => say(await copyText(q) ? 'Copied' : 'Select and copy the text')}>Copy</Button></div></Fold></Accordion>}</>}</>)}</div></>;
}
/** Flat measurements for one or several sizes, next to a drawing that shows where each is taken. */
function Typed({ parts, type, sizes, own, set }: { parts: ReturnType<typeof flatParts>; type: GarmentType; sizes: string[]; own: Record<string, GarmentFit>; set: (o: Record<string, GarmentFit>) => void }) {
  const u = useUnit(), [on, focus] = useState<FlatKey | null>(null), html = useMemo(() => flatPicture({ type, hex: '#cbc4b7' }, { guide: true, active: on }), [type, on]), k = u === 'in' ? 2.54 : 1;
  return <div className="grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)]"><div className="grid place-items-center bg-tile p-3 [&>svg]:h-auto [&>svg]:max-h-72 [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: html }} />
    <table className="w-full text-sm"><thead><tr><th scope="col" className="pb-2 text-left font-normal text-muted-foreground">Flat, {u}</th>{sizes.map((z, n) => <th scope="col" key={n} className="pb-2 font-normal">{z}</th>)}</tr></thead><tbody>{parts.map((p, n) => <tr key={p.k}><th scope="row" className="py-1.5 pr-3 text-left font-normal"><span className="grid grid-cols-[1.25rem_minmax(0,1fr)]"><span className="text-muted-foreground">{n + 1}</span><span>{p.label}<span className="block text-[13px] text-muted-foreground max-sm:hidden">{p.how.replace(/\.$/, '')}</span></span></span></th>
      {sizes.map((z, m) => { const v = own[z]?.[p.k]; return <td key={m} className="w-18 py-1.5 pl-2 sm:w-20"><NumberInput key={u} className={BOX + ' px-2! text-center'} aria-label={`${p.label}${z ? `, ${z}` : ''}, ${u}`} value={v === undefined ? undefined : Math.round(v / (p.twice ? 2 : 1) / k * 10) / 10} onFocusCapture={() => focus(p.k)} onBlurCapture={() => focus(null)} set={x => set({ ...own, [z]: { ...own[z], [p.k]: x ? Math.round(x * k * (p.twice ? 2 : 1) * 10) / 10 : undefined } })} /></td>; })}</tr>)}</tbody></table></div>;
}
