// Everything about one piece: pictures, what it is made of, how to wash it, what it cost. On a laptop it takes the place of the list, and the panel beside it stays.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { After, Item } from '../../../shared/types.ts';
import { OCC, after, compare, fit, similar, where } from '../../../shared/logic.ts';
import { family } from '../lib/colour.ts';
import { useApp } from '../lib/store.tsx';
import { useList } from '../lib/list.ts';
import type { Look } from '../lib/looks.ts';
import { useWide } from '../lib/wide.ts';
import { refOf } from '../lib/fitcheck.ts';
import { paidIn, priceIn } from '../lib/price.ts';
import { costPerWear, date } from '../lib/words.ts';
import { Empty, Icon, Pic, Seg } from '../ui/kit.tsx';
import { TopBar } from '../ui/Bar.tsx';
import { LookPanel } from '../ui/LookPanel.tsx';
import { COLUMNS, SIDE } from '../ui/Panel.tsx';
import { GoesWith, PieceActions, PieceFacts, PiecePanel } from '../ui/PiecePanel.tsx';
import { Page, Thumbs, href } from '../ui/Pieces.tsx';
import { OwnFit } from '../ui/FitCheck.tsx';
import { CareLabel } from '../ui/CareLabel.tsx';
import { OwnWash } from '../ui/WashBits.tsx';
import { ItemForm, forServer } from '../ui/ItemForm.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Textarea } from '../ui/shadcn/textarea.tsx';
import { PhotoInput, Strip, Views, usePhoto, useViews } from './ItemViews.tsx';
import { FlatLays } from './ItemFlatlay.tsx';
import { MeasureSheet, canMeasure, measured } from './ItemMeasure.tsx';

/** Listed under Wanted. */
const REPLACE = 'replace';

export function ItemScreen({ id, part }: { id: string; part: string }) {
  const { s, byId } = useApp(), i = byId(id), was = useRef({ id: '', drafts: [] as string[] });
  // taken back with Undo while it was open: what it was made from is waiting again
  useEffect(() => { if (i) was.current = { id, drafts: s.drafts.map(d => d.id) }; else if (was.current.id === id) { const d = s.drafts.find(d => !was.current.drafts.includes(d.id)); location.replace(d ? '#add-review-' + encodeURIComponent(d.id) : '#wardrobe'); } }, [i, id, s.drafts]);
  return i ? <ItemPage i={i} part={part} /> : <Page><Empty title="Item not found"><Button asChild variant="outline"><a href="#wardrobe">Wardrobe</a></Button></Empty></Page>;
}
const Section = ({ id, title, note, children }: { id?: string; title: string; note?: ReactNode; children: ReactNode }) => <section id={id} aria-label={title} className="grid scroll-mt-20 content-start gap-3"><div className="flex min-h-8 items-end justify-between gap-3"><h2 className="text-[15px] font-medium">{title}</h2>{note && <span className="text-[13px] text-muted-foreground">{note}</span>}</div>{children}</section>;
const Fact = ({ name, children }: { name: string; children: ReactNode }) => <div className="flex min-h-9 items-center justify-between gap-4 py-1.5 text-sm"><dt className="text-muted-foreground">{name}</dt><dd className="text-right [overflow-wrap:anywhere]">{children}</dd></div>;

function ItemPage({ i, part }: { i: Item; part: string }) {
  const { s, act } = useApp(), wide = useWide(), pics = useViews(i), [sheet, open] = useState<'measure' | null>(null), [look, setLook] = useState<Look | null>(null), k = where(i, s.now, s.settings).k, own = `/api/items/${i.id}`, page = '#item-' + encodeURIComponent(i.id);
  const hunting = i.tags.includes(REPLACE), twins = useMemo(() => s.items.filter(x => x.id !== i.id && similar(i, x) && family(i.hex) === family(x.hex)).slice(0, 6), [s.items, i]), log = useMemo(() => s.log.filter(l => l.ids.includes(i.id)), [s.log, i.id]), sized = measured(i).length > 0;
  const set = (v: 'away' | 'repair', t: string) => act('PATCH', own, { status: v }, t), remove = () => { location.replace('#wardrobe'); act('DELETE', own, undefined, 'Deleted'); };
  const hunt = () => act('PATCH', own, { tags: hunting ? i.tags.filter(t => t !== REPLACE) : [...i.tags, REPLACE] }, hunting ? 'Removed' : 'In Wanted');
  useEffect(() => { document.title = `${i.name} · Dresser`; }, [i.name]);
  useEffect(() => { if (part && part !== 'edit') { const t = setTimeout(() => document.getElementById('part-' + part)?.scrollIntoView({ block: 'start' }), 50); return () => clearTimeout(t); } }, []);
  const editing = part === 'edit', row = 'min-h-11 pointer-fine:min-h-9';
  const menu = <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    {canMeasure(i) && <DropdownMenuItem className={row} onSelect={() => open('measure')}>{sized ? 'Edit measurements' : 'Add measurements'}</DropdownMenuItem>}<DropdownMenuItem className={row} onSelect={async () => { const r = await act<Item>('POST', own + '/copy', {}, 'Duplicated'); if (r?.data) location.hash = 'item-' + encodeURIComponent(r.data.id); }}>Duplicate</DropdownMenuItem><DropdownMenuItem className={row} onSelect={hunt}>{hunting ? 'Do not replace' : 'Replace'}</DropdownMenuItem>
    {k === 'ready' && after(i) === 'wardrobe' && <DropdownMenuItem className={row} onSelect={() => act('POST', '/api/piece', { id: i.id, to: 'basket' }, 'In laundry')}>Needs cleaning</DropdownMenuItem>}{k !== 'away' && <><DropdownMenuItem className={row} onSelect={() => set('away', 'Away')}>Lent or stored</DropdownMenuItem><DropdownMenuItem className={row} onSelect={() => set('repair', 'Repair')}>In repair</DropdownMenuItem></>}<DropdownMenuSeparator /><DropdownMenuItem className={row} variant="destructive" onSelect={remove}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>;
  const head = wide ? <div className="flex min-h-11 items-center gap-2"><Button asChild variant="ghost" className="mr-auto -ml-3 font-normal"><a href="#wardrobe"><Icon k="back" size={18} />Clothes</a></Button>{!editing && <Button asChild variant="outline"><a href={page + '/edit'}><Icon k="edit" size={18} />Edit</a></Button>}{menu}</div>
    : <TopBar alone><Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0"><a href={editing ? page : '#wardrobe'} aria-label="Back" title="Back"><Icon k="back" /></a></Button><h1 className="mr-auto truncate text-base font-medium">{i.name}</h1>{!editing && <Button asChild variant="ghost" size="icon" className="shrink-0"><a href={page + '/edit'} aria-label="Edit" title="Edit"><Icon k="edit" /></a></Button>}{menu}</TopBar>;
  const similarOnes = twins.length > 0 && <Section title="Similar"><ul className="flex flex-wrap gap-2">{twins.map(x => <li key={x.id}><a href={href(x)} aria-label={x.name} title={x.name} className="block h-20 w-17 bg-tile p-1"><Pic item={x} w={240} alt="" className="size-full object-contain [&.photo]:object-cover" /></a></li>)}</ul></Section>;
  const facts = <><CareLabel item={i}><Label i={i} /><OwnWash i={i} /><AfterWear i={i} /></CareLabel>
    {canMeasure(i) && (sized || part === 'fit') && <Section id="part-fit" title="Fit"><FitBox i={i} measure={() => open('measure')} /></Section>}<Bought i={i} />{similarOnes}</>;
  const mine = <><Tags i={i} />{log.length > 0 && <History i={i} log={log} />}<Notes i={i} /></>;
  return <Page><div className={wide ? COLUMNS : ''}>{head}
    {editing ? <Edit i={i} done={() => { location.replace(page); }} />
      : wide ? <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,10fr)_minmax(0,11fr)]"><div className="group/pics grid content-start gap-4"><div className="grid gap-2"><Views i={i} v={pics} /><Strip i={i} v={pics} /></div>{i.look && <p className="text-sm">{i.look}</p>}{mine}<FlatLays i={i} /></div><div className="grid content-start gap-5">{facts}</div></div>
      : <div className="grid gap-6"><div className="group/pics grid gap-2"><Views i={i} v={pics} /><FlatLays i={i} phone="top" /><Strip i={i} v={pics} /></div>
        <div className="grid gap-3"><PieceFacts item={i} />{i.look && <p className="text-sm">{i.look}</p>}<PieceActions item={i} /></div>{facts}<GoesWith item={i} open={setLook} />{mine}<FlatLays i={i} phone="end" /></div>}
    {wide && <div className={SIDE}><PiecePanel item={i} page close={() => {}} /></div>}</div>
    {look && !wide && <LookPanel look={look} title={OCC[look.occ].label} close={() => setLook(null)} />}
    {sheet === 'measure' && <MeasureSheet i={i} close={() => open(null)} />}
  </Page>;
}
function Bought({ i }: { i: Item }) {
  const { s } = useApp(), cost = costPerWear(i), cur = i.currency ?? s.settings.currency, rows: [string, ReactNode][] = [];
  if (i.price !== undefined) rows.push(['Price', <>{priceIn(s, i.price, cur)}{paidIn(s, i.price, cur) && <span className="block text-[13px] text-muted-foreground">{paidIn(s, i.price, cur)} paid</span>}</>]);
  if (i.total && cost !== undefined) rows.push(['Per wear', priceIn(s, Math.round(cost * 100) / 100, cur)]);
  rows.push(['Last worn', i.last ? date(i.last) : 'Never']);
  if (i.bought) rows.push(['Bought', new Date(i.bought).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })]);
  if (i.store || i.url) rows.push(['Shop', i.url && /^https:\/\//i.test(i.url) ? <a className="hit-x underline underline-offset-4" href={i.url} target="_blank" rel="noopener noreferrer">{i.store || host(i.url)}</a> : i.store]);
  if (i.code) rows.push(['Code', i.code]);
  return <Section id="part-details" title="Bought"><dl className="divide-y border-t">{rows.map(([name, v]) => <Fact key={name} name={name}>{v}</Fact>)}</dl></Section>;
}
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'Shop'; } };

const AFTER: [After, string][] = [['laundry', 'Laundry'], ['worn', 'Worn'], ['wardrobe', 'Wardrobe']];
function AfterWear({ i }: { i: Item }) {
  const { act } = useApp(), usual = after({ ...i, after: undefined });
  return <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm"><span>After wearing</span><Seg label="After wearing" value={after(i)} set={v => act('PATCH', `/api/items/${i.id}`, { after: v === usual ? null : v }, 'Saved')} options={AFTER} /></div>;
}
function Label({ i }: { i: Item }) {
  const { step, add } = usePhoto(i); if (step) return <p className="text-sm text-muted-foreground" role="status">{step}</p>;
  return !i.photos.label && (i.src.comp !== 'label' || !i.comp.length) ? <Button asChild variant="outline" size="sm" className="relative justify-self-start"><label><Icon k="camera" size={16} />Scan label<PhotoInput label="Scan label" set={f => add('label', f)} /></label></Button> : null;
}
function FitBox({ i, measure }: { i: Item; measure: () => void }) {
  const { s } = useApp(), m = measured(i), said = fit(i, s.settings.body) ?? compare(i, refOf(s, i));
  return <>{!said && m.length > 0 && <ul className="grid gap-1.5 text-sm">{m.map(([t, v]) => <li key={t} className="grid grid-cols-[96px_minmax(0,1fr)]"><span className="text-muted-foreground">{t}</span><span className="tabular-nums">{v} cm</span></li>)}</ul>}
    <OwnFit i={i}><Button variant="outline" size="sm" onClick={measure}>{m.length ? 'Edit measurements' : 'Add measurements'}</Button></OwnFit></>;
}
function Tags({ i }: { i: Item }) {
  const { s, act } = useApp(), [t, set] = useState(''), [tags, change] = useList(i.tags, (tags, text) => act('PATCH', `/api/items/${i.id}`, { tags }, text)), used = useMemo(() => [...new Set(s.items.flatMap(x => x.tags))].filter(x => x !== REPLACE && !tags.includes(x)).sort(), [s.items, tags]);
  const add = (typed = t) => { const v = typed.trim().replace(/,+$/, '').slice(0, 40); set(''); if (v && !tags.includes(v)) change(l => [...l.filter(x => x !== v), v], 'Tagged'); };
  return <div className="flex flex-wrap items-center gap-2" aria-label="Tags">{tags.filter(x => x !== REPLACE).map(x => <span className="inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9" key={x}>{x}<button type="button" className="grid h-full w-9 place-items-center text-muted-foreground hover:text-foreground" aria-label={`Remove ${x}`} onClick={() => change(l => l.filter(y => y !== x), 'Tag removed')}><Icon k="close" size={14} /></button></span>)}
    <form className="w-32" onSubmit={e => { e.preventDefault(); add(); }}><Input aria-label="Add tag" list="it-tags" autoCapitalize="none" autoComplete="off" enterKeyHint="done" maxLength={40} placeholder="Add tag" className="h-11 pointer-fine:h-9" value={t} onChange={e => { set(e.target.value); if (e.target.value.endsWith(',')) setTimeout(add, 0, e.target.value); }} onKeyDown={e => { const box = e.currentTarget; if (e.key === 'Enter' && !e.nativeEvent.isComposing) setTimeout(() => box.value.trim() && add(box.value)); /* Safari's list of suggestions can keep Enter for itself; empty when the form took it */ }} onBlur={() => t.trim() && add()} /><datalist id="it-tags">{used.map(x => <option key={x} value={x} />)}</datalist></form></div>;
}
function Notes({ i }: { i: Item }) {
  const { act } = useApp(), [t, set] = useState<string | null>(null);
  return <Textarea aria-label="Notes" rows={2} maxLength={2000} placeholder="Notes" value={t ?? i.notes ?? ''} onChange={e => set(e.target.value)} onBlur={async () => { if (t !== null && t.trim() !== (i.notes ?? '')) await act('PATCH', `/api/items/${i.id}`, { notes: t.trim() }, 'Saved'); set(null); }} />;
}
function History({ i, log }: { i: Item; log: ReturnType<typeof useApp>['s']['log'] }) {
  const { byId } = useApp(), [all, set] = useState(false);
  return <Section title="Worn with"><ul className="divide-y border-y">{(all ? log : log.slice(0, 3)).map(l => <li key={l.id} className="flex items-center gap-4 py-2"><span className="w-24 text-sm">{date(l.at)}<span className="block text-[13px] text-muted-foreground">{OCC[l.occ]?.label}</span></span><Thumbs items={l.ids.filter(x => x !== i.id).map(byId).filter((x): x is Item => !!x)} /></li>)}</ul>{log.length > 3 && !all && <Button variant="outline" size="sm" className="justify-self-start" onClick={() => set(true)}>Show all</Button>}</Section>;
}
/** The whole form as a page of its own, where the details were. */
function Edit({ i, done }: { i: Item; done: () => void }) {
  const { act } = useApp(), [p, set] = useState<Partial<Item>>({}), v = { ...i, ...p }, guesses = Object.entries(i.src).filter(([, x]) => x === 'guess').map(x => x[0]);
  const save = async () => { if (!Object.keys(p).length || await act('PATCH', `/api/items/${i.id}`, forServer(p), 'Saved')) done(); };
  return <form aria-label="Edit" className="mt-3 grid max-w-3xl gap-5" onSubmit={e => { e.preventDefault(); save(); }}><ItemForm owned value={v} unsure={guesses} onChange={x => set(o => ({ ...o, ...x }))} /><div className="flex gap-2"><Button disabled={!v.name.trim()}><Icon k="ok" />Save</Button><Button type="button" variant="outline" onClick={done}>Cancel</Button></div></form>;
}
