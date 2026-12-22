// One item, laid out like a product page: pictures left, what it is and what to do with it right.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { After, Item, Occasion } from '../../../shared/types.ts';
import { OCC, after, compare, dryClean, fit, info, pieces, similar, slot, where, type Outfit } from '../../../shared/logic.ts';
import { family } from '../lib/colour.ts';
import { useApp } from '../lib/store.tsx';
import { useList } from '../lib/list.ts';
import { paidIn, priceIn } from '../lib/price.ts';
import { costPerWear, date, statusText } from '../lib/words.ts';
import { Empty, Icon, Seg, Sheet, StateIcon } from '../ui/kit.tsx';
import { Box, Boxes, Controls, Head, Page, Thumbs } from '../ui/Pieces.tsx';
import { CareLabel } from '../ui/CareLabel.tsx';
import { OwnWash } from '../ui/WashBits.tsx';
import { DOTS } from '../ui/PlanBits.tsx';
import { startLoad } from '../ui/suggest.ts';
import { washes } from '../../../shared/washing.ts';
import { ItemForm, forServer } from '../ui/ItemForm.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/shadcn/accordion.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Textarea } from '../ui/shadcn/textarea.tsx';
import { PhotoInput, Strip, Views, usePhoto, useViews } from './ItemViews.tsx';
import { FlatLays } from './ItemFlatlay.tsx';
import { StyleIt } from './ItemStyle.tsx';
import { MeasureSheet, canMeasure, measured } from './ItemMeasure.tsx';

/** The server looks in the shops for things with this tag first. */
const REPLACE = 'replace';

export function ItemScreen({ id }: { id: string }) {
  const { s, byId } = useApp(), i = byId(id), was = useRef({ id: '', drafts: [] as string[] });
  // taken back with Undo while it was open: what it was made from is waiting again
  useEffect(() => { if (i) was.current = { id, drafts: s.drafts.map(d => d.id) }; else if (was.current.id === id) { const d = s.drafts.find(d => !was.current.drafts.includes(d.id)); location.replace(d ? '#add-review-' + encodeURIComponent(d.id) : '#wardrobe'); } }, [i, id, s.drafts]);
  return i ? <ItemPage i={i} /> : <Page><Empty title="Item not found"><Button asChild variant="outline"><a href="#wardrobe">Wardrobe</a></Button></Empty></Page>;
}
function ItemPage({ i }: { i: Item }) {
  const { s, act, byId } = useApp(), pics = useViews(i), [sheet, open] = useState<'edit' | 'measure' | null>(null), k = where(i, s.now, s.settings).k, own = `/api/items/${i.id}`;
  const today = s.day.findLast(o => o.ids.includes(i.id)), on = !!today && !today.did[i.id], cost = costPerWear(i), cur = i.currency ?? s.settings.currency, hunting = i.tags.includes(REPLACE), status = on ? 'Wearing' : statusText(i, s.settings);
  const twins = useMemo(() => s.items.filter(x => x.id !== i.id && similar(i, x) && family(i.hex) === family(x.hex)).slice(0, 5), [s.items, i]), log = useMemo(() => s.log.filter(l => l.ids.includes(i.id)), [s.log, i.id]);
  const set = (v: 'ready' | 'away' | 'repair', t: string) => act('PATCH', own, { status: v }, t), remove = () => { location.replace('#wardrobe'); act('DELETE', own, undefined, 'Deleted'); };
  const hunt = () => act('PATCH', own, { tags: hunting ? i.tags.filter(t => t !== REPLACE) : [...i.tags, REPLACE] }, hunting ? 'Stopped' : 'Looking for a replacement');
  // on top of what is on now, in the place of whatever filled that part of the body
  const wear = () => { if (!s.wearing && !['outer', 'shoes', 'extra'].includes(slot(i))) return act('POST', '/api/home', { add: i.id }, 'Wearing'); const w = s.wearing, now = w?.ids.map(byId).filter((x): x is Item => !!x) ?? [], o: Outfit = { ...Object.fromEntries(now.map(x => [slot(x), x])), [slot(i)]: i }; act('POST', '/api/wear', { ids: pieces(o).map(x => x.id), occ: w?.occ ?? ('casual' as Occasion), change: !!w, ...(w?.planId && { planId: w.planId }) }, 'Wearing'); };
  useEffect(() => { document.title = `${i.name} · Dresser`; }, [i.name]);
  return <Page>
    <a className="hit -ml-1 mb-3 inline-flex max-md:mb-1.5 h-9 items-center gap-1 text-[13px] text-muted-foreground no-underline hover:text-foreground" href="#wardrobe"><Icon k="back" size={16} />Wardrobe</a>
    {/* on a phone the pictures leave room for the name, the status and the buttons; the small ones follow below those */}
    <div className="grid gap-x-12 gap-y-4 md:grid-cols-[minmax(0,1.25fr)_minmax(300px,1fr)] md:gap-y-6">
      <div className="group/pics grid content-start gap-2 md:row-span-2 md:gap-6"><div className="grid gap-2"><Views i={i} v={pics} /><div className="grid gap-2 max-md:hidden"><Strip i={i} v={pics} /></div></div><div className="max-md:hidden"><FlatLays i={i} /></div><div className="empty:hidden md:hidden"><FlatLays i={i} phone="top" /></div></div>
      <div className="grid content-start gap-4 md:max-w-md md:gap-6">
        <header className="flex items-start justify-between gap-3"><div><h1 className="text-xl font-medium">{i.name}</h1><p className="text-sm text-muted-foreground">{[i.brand, i.colour, i.size].filter(Boolean).join(' · ') || info(i).label}</p>{i.look && <p className="mt-2 text-sm">{i.look}</p>}{status && <p className="mt-2 text-sm">{status}</p>}</div>
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={DOTS + ' -mt-1'} aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => open('edit')}>Edit</DropdownMenuItem><DropdownMenuItem onSelect={async () => { const r = await act<Item>('POST', own + '/copy', {}, 'Duplicated'); if (r?.data) location.hash = 'item-' + encodeURIComponent(r.data.id); }}>Duplicate</DropdownMenuItem><DropdownMenuItem onSelect={hunt}>{hunting ? 'Stop looking for a replacement' : 'Find a replacement'}</DropdownMenuItem>
            {k === 'ready' && after(i) === 'wardrobe' && <DropdownMenuItem onSelect={() => act('POST', '/api/piece', { id: i.id, to: 'basket' }, 'In laundry')}>Needs cleaning</DropdownMenuItem>}{k !== 'away' && <><DropdownMenuItem onSelect={() => set('away', 'Away')}>Lent or stored</DropdownMenuItem><DropdownMenuItem onSelect={() => set('repair', 'Repair')}>In repair</DropdownMenuItem></>}<DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={remove}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></header>
        {on ? <Controls i={i} outing={today!.id} /> : <div className="flex flex-wrap gap-2 max-[359px]:[&>button]:px-3">
          {k === 'basket' ? <><Button onClick={() => startLoad(act, washes([i], s.machine, s.settings)[0])}><Icon k={dryClean(i) ? 'ok' : 'washing'} />{dryClean(i) ? 'Dropped off' : 'Start wash'}</Button><Button variant="outline" onClick={() => act('POST', '/api/laundry/basket', { ids: [i.id], on: false }, 'Removed')}>Remove</Button></>
            : k === 'washing' || k === 'drying' ? <Button onClick={() => act('POST', '/api/laundry/dry', { ids: [i.id] }, 'Clean')}><Icon k="clean" />Clean</Button>
            : k === 'away' ? <Button onClick={() => set('ready', 'Back')}>Back</Button>
            : <><Button onClick={wear}><Icon k="wardrobe" />Wear</Button>{after(i) !== 'wardrobe' && <><Button variant="outline" onClick={() => act('POST', '/api/piece', { id: i.id, to: 'basket' }, 'In laundry')}><Icon k="basket" size={18} />Laundry</Button>{!dryClean(i) && <Button variant="outline" onClick={() => act('POST', '/api/piece', { id: i.id, to: 'washing' }, 'Washing')}><Icon k="washing" size={18} />Washing</Button>}</>}</>}</div>}
        <div className="mt-1 grid gap-2 md:hidden"><Strip i={i} v={pics} /></div>
        <Accordion type="multiple" defaultValue={['care']} className="border-t">
          <Part k="care" title="Materials and care"><Label i={i} /><OwnWash i={i} /><AfterWear i={i} /></Part>
          {canMeasure(i) && <Part k="fit" title="Fit"><FitBox i={i} measure={() => open('measure')} /></Part>}
          <Part k="details" title="Details"><dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-y-2 text-sm [&_dt]:text-muted-foreground">
            <dt>Last worn</dt><dd>{i.last ? date(i.last) : 'Never'}</dd>
            {i.price !== undefined && <><dt>Price</dt><dd>{priceIn(s, i.price, cur)}{i.total && cost !== undefined ? `, ${priceIn(s, Math.round(cost * 100) / 100, cur)} per wear` : ''}{paidIn(s, i.price, cur) && <span className="block text-muted-foreground">{paidIn(s, i.price, cur)} paid</span>}</dd></>}
            {i.bought && <><dt>Bought</dt><dd>{new Date(i.bought).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></>}
            {(i.store || i.url) && <><dt>Shop</dt><dd>{i.url && /^https:\/\//i.test(i.url) ? <a className="underline underline-offset-4" href={i.url} target="_blank" rel="noopener noreferrer">{i.store || host(i.url)}</a> : i.store}</dd></>}
            {i.code && <><dt>Code</dt><dd className="break-all">{i.code}</dd></>}</dl></Part>
          <Part k="notes" title="Tags and notes"><Tags i={i} /><Notes i={i} /></Part>
        </Accordion>
        <div className="empty:hidden md:hidden"><FlatLays i={i} phone="end" /></div>
      </div>
    </div>
    <div className="mt-14 grid gap-14">
      {slot(i) !== 'base' && !i.home && <StyleIt i={i} />}
      {log.length > 0 && <History i={i} log={log} />}
      {twins.length > 0 && <section><Head title="Similar" /><Boxes>{twins.map(x => <Box key={x.id} i={x} line={x.brand || x.colour} />)}</Boxes></section>}
    </div>
    {sheet === 'edit' && <EditSheet i={i} close={() => open(null)} />}
    {sheet === 'measure' && <MeasureSheet i={i} close={() => open(null)} />}
  </Page>;
}
const Part = ({ k, title, children }: { k: string; title: string; children: ReactNode }) => <AccordionItem value={k} className="border-b!"><AccordionTrigger className="items-center py-4 font-normal hover:no-underline">{title}</AccordionTrigger><AccordionContent className="grid gap-5 pb-6">{children}</AccordionContent></AccordionItem>;
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'Shop'; } };

const AFTER: [After, string][] = [['laundry', 'Laundry'], ['worn', 'Worn'], ['wardrobe', 'Wardrobe']];
function AfterWear({ i }: { i: Item }) {
  const { act } = useApp(), usual = after({ ...i, after: undefined });
  return <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm"><span>After wearing</span><Seg label="After wearing" value={after(i)} set={v => act('PATCH', `/api/items/${i.id}`, { after: v === usual ? null : v }, 'Saved')} options={AFTER} /></div>;
}
function Label({ i }: { i: Item }) {
  const { step, add } = usePhoto(i);
  return <CareLabel item={i}>{step ? <p className="text-sm text-muted-foreground" role="status">{step}</p> : !i.photos.label && (i.src.comp !== 'label' || !i.comp.length) && <Button asChild variant="outline" size="sm" className="relative justify-self-start"><label><Icon k="camera" size={16} />Scan label<PhotoInput label="Scan label" set={f => add('label', f)} /></label></Button>}</CareLabel>;
}
function FitBox({ i, measure }: { i: Item; measure: () => void }) {
  const { s, byId } = useApp(), body = s.settings.body, f = fit(i, body), sl = slot(i), refId = sl === 'top' || sl === 'mid' || sl === 'outer' || sl === 'bottom' || sl === 'full' ? body.refs?.[sl] : undefined, ref = refId && refId !== i.id ? byId(refId) : undefined, c = compare(i, ref), m = measured(i);
  return <>
    {f && <div className="grid gap-2 text-sm"><p className="flex items-center gap-2"><StateIcon k={f.ok ? 'ok' : f.fixable ? 'warn' : 'bad'} />{f.verdict}</p>{c && ref && <p className="text-muted-foreground">{`${c.text === 'Same' ? 'Same as' : c.text === 'Nearly the same' ? 'Nearly the same as' : 'A size apart from'} ${ref.name}`}</p>}</div>}
    {/* each part once: how long it is, and beside it how that sits on the person */}
    {m.length > 0 && <ul className="grid gap-1.5 text-sm">{m.map(([t, v]) => { const r = f?.rows.find(r => r.part === t || r.part === t + 's'); return <li key={t} className="grid grid-cols-[96px_64px_minmax(0,1fr)]"><span className="text-muted-foreground">{t}</span><span className="tabular-nums">{v} cm</span>{r && <span className={r.k === 'good' ? 'text-muted-foreground' : ''}>{r.text}{r.fix && `, ${r.fix.charAt(0).toLowerCase()}${r.fix.slice(1)}`}</span>}</li>; })}</ul>}
    <div className="flex gap-2"><Button variant="outline" size="sm" onClick={measure}>{m.length ? 'Edit measurements' : 'Add measurements'}</Button>{m.length > 0 && <Button asChild variant="outline" size="sm"><a href={f ? '#fit-' + encodeURIComponent(i.id) : '#fit'}>{f ? 'Try on' : 'Add my size'}</a></Button>}</div></>;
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
  return <section><Head title="Worn with" /><ul className="divide-y border-y">{(all ? log : log.slice(0, 3)).map(l => <li key={l.id} className="flex items-center gap-4 py-3"><span className="w-28 text-sm">{date(l.at)}<span className="block text-[13px] text-muted-foreground">{OCC[l.occ]?.label}</span></span><Thumbs items={l.ids.filter(x => x !== i.id).map(byId).filter((x): x is Item => !!x)} /></li>)}</ul>{log.length > 3 && !all && <Button variant="outline" size="sm" className="mt-4" onClick={() => set(true)}>Show all</Button>}</section>;
}
function EditSheet({ i, close }: { i: Item; close: () => void }) {
  const { act } = useApp(), [p, set] = useState<Partial<Item>>({}), v = { ...i, ...p }, guesses = Object.entries(i.src).filter(([, x]) => x === 'guess').map(x => x[0]);
  const save = async () => { if (!Object.keys(p).length || await act('PATCH', `/api/items/${i.id}`, forServer(p), 'Saved')) close(); };
  return <Sheet title="Edit" close={close}><form className="grid gap-5" onSubmit={e => { e.preventDefault(); save(); }}><ItemForm owned value={v} unsure={guesses} onChange={x => set(o => ({ ...o, ...x }))} /><div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3"><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button disabled={!v.name.trim()}>Save</Button></div></form></Sheet>;
}
