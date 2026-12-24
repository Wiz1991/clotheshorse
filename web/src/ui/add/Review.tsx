// Checking what was found before it goes into the wardrobe: pictures left, form right, one after the other. Fields in doubt carry a small "Check".
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Draft, Either, Item } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { advice, forUpload, look } from '../../lib/photo.ts';
import { useApp } from '../../lib/store.tsx';
import { ItemForm } from '../ItemForm.tsx';
import { Empty, Icon, mediaUrl, Pic, Sheet, Spinner, StateIcon } from '../kit.tsx';
import { Page } from '../Pieces.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../shadcn/accordion.tsx';
import { Button } from '../shadcn/button.tsx';
import { Textarea } from '../shadcn/textarea.tsx';
import { Choose } from './Choose.tsx';
import { Matches } from './Code.tsx';
import { Face, FROM_ICON } from './DraftBox.tsx';
import { autoName, compKnown, doubts, has, settled, twin, waiting, type D } from './drafts.ts';
import { short } from './Guide.tsx';
import { unread } from './queue.ts';

export const Back = ({ href = '#add', children = 'Add' }: { href?: string; children?: ReactNode }) => <a className="hit -ml-1 inline-flex h-9 items-center gap-1 text-[13px] text-muted-foreground no-underline hover:text-foreground" href={href}><Icon k="back" size={16} />{children}</a>;
const UNREAD = /^(Retake the label|The label could not be read)/; // said next to the button that takes it again

/** The cut-out next to the photo it came from, so a bad cut shows at a glance. */
function Pictures({ d, i }: { d: Draft; i: Partial<Item> }) {
  const p = i.photos ?? {}, [big, setBig] = useState<{ id: string; name: string } | null>(null), own = p.front ?? p.back;
  const { act } = useApp(), byAi = p.flat, plain = p.shown === 'shop', main = ([[p.flat, 'AI image', false], [p.cut, 'Cut-out', false], [p.shop, 'Shop', true], [own, 'Photo', true]] as const).filter((x): x is readonly [string, 'Photo', true] => !!x[0]).slice(0, 2), more = ([[p.texture, 'Fabric'], [p.label, 'Label'], [p.back !== own ? p.back : undefined, 'Back']] as const).filter((x): x is readonly [string, 'Back'] => !!x[0]);
  const open = (id: string, name: string) => setBig({ id, name });
  return <div className="grid content-start gap-2 self-start md:sticky md:top-20">
    {main.length ? <div className={'grid gap-2 ' + (main.length > 1 ? 'grid-cols-2' : '')}>{main.map(([id, name, fill]) => <button type="button" key={id} onClick={() => open(id, name)} aria-label={`${name}, larger`} className={'relative overflow-hidden bg-tile ' + (main.length > 1 ? 'aspect-[4/5]' : 'aspect-square md:aspect-[4/5] lg:aspect-auto lg:h-[calc(100dvh-11rem)]')}><img src={mediaUrl(id, 960)} alt="" className={'absolute inset-0 size-full ' + (byAi && (id === byAi) === plain ? 'opacity-40 ' : '') + (!fill ? 'object-contain p-[7%]' : main.length > 1 ? 'object-cover' : 'object-contain')} /><span className="absolute bottom-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900">{name}</span></button>)}</div>
      : <div className={'relative overflow-hidden bg-tile md:aspect-[4/5] lg:aspect-auto lg:h-[calc(100dvh-11rem)] ' + (i.type ? 'aspect-[3/2]' : 'max-md:hidden')}><div className="absolute inset-0"><Face i={{ ...i, photos: {} }} icon={FROM_ICON[d.from]} /></div></div>}
    {p.worn === 'busy' && <Spinner label="Extracting the clothing" />}
    {byAi && p.shop && <Button variant="link" size="sm" className="justify-self-start px-0" onClick={() => act('PATCH', `/api/drafts/${d.id}`, { item: { photos: { shown: plain ? 'flat' : 'shop' } } })}>{plain ? 'Use AI image' : 'Use shop photo'}</Button>}
    {more.length > 0 && <div className="flex gap-2">{more.map(([id, name]) => <button type="button" key={id} className="h-20 w-16 overflow-hidden bg-tile" aria-label={`${name}, larger`} title={name} onClick={() => open(id, name)}><img src={mediaUrl(id, 160)} alt="" className="size-full object-cover" /></button>)}</div>}
    {big && <Sheet wide title={big.name} close={() => setBig(null)}><img className="max-h-[75dvh] w-full bg-tile object-contain" src={mediaUrl(big.id, 1600)} alt={big.name} /></Sheet>}
  </div>;
}

/** What it is made of is only believed from a label, a shop page or the person. So the one thing worth doing now is offered right there. */
function ScanLabel({ d, i }: { d: Draft; i: Partial<Item> }) {
  const { act, say } = useApp(), [got, setGot] = useState<{ file: Blob; url: string; why: string } | null>(null), [busy, setBusy] = useState('');
  useEffect(() => () => { if (got) URL.revokeObjectURL(got.url); }, [got]);
  const send = async (file: Blob) => {
    setBusy('Uploading'); try { const b = new FormData(); b.append('kind', 'label'); b.append('file', await forUpload(file), 'label.jpg'); const m = (await api<{ data: { id: string } }>('POST', '/api/media', b)).data; if (await act('PATCH', `/api/drafts/${d.id}`, { item: { photos: { label: m.id } } })) setGot(null); } catch (e) { say((e as Error).message, { bad: true }); setGot({ file, url: URL.createObjectURL(file), why: 'Not sent' }); } setBusy('');
  };
  const take = async ([f]: File[]) => { setBusy('Checking'); try { const r = await look(f, 'label'), a = advice(r.check); if (a?.state === 'bad') { setGot({ file: f, url: URL.createObjectURL(r.thumb), why: short(a) }); setBusy(''); } else await send(f); } catch (e) { say(unread(e), { bad: true }); setBusy(''); } };
  if (busy || d.step) return <Spinner label={busy || d.step} />; if (compKnown(i)) return null;
  if (got) return <div className="flex items-center gap-3"><img src={got.url} alt="Label photo" className="h-20 w-16 bg-tile object-cover" /><div className="grid gap-2 text-sm"><p className="flex items-center gap-2" role="status"><StateIcon k="warn" />{got.why}</p><div className="flex flex-wrap gap-2"><Choose camera size="sm" variant="outline" on={take}>Retake</Choose><Button type="button" size="sm" variant="outline" onClick={() => send(got.file)}>Use anyway</Button></div></div></div>;
  return <div className="flex flex-wrap items-center gap-3"><Choose size="sm" variant="outline" on={take}><Icon k="camera" size={16} />Scan label</Choose>{i.photos?.label && <span className="text-[13px] text-warn">Label not readable</span>}</div>;
}

/** Why it did not work, and the two ways on: once more, or the text of a page the shop does not let the server read. */
function Failed({ d, i, x, again, busy }: { d: Draft; i: Partial<Item>; x: D; again: () => void; busy: boolean }) {
  const [t, setT] = useState(''), web = d.from === 'link' || d.from === 'code', retry = !!(i.photos?.front || i.photos?.back || i.photos?.label || i.url || i.code), page = i.url && /^https?:\/\//i.test(i.url) ? i.url : null;
  const read = () => x.act('POST', '/api/lookup', { text: t.trim(), draft: d.id });
  return <div className="grid gap-3 rounded-md border p-3 text-sm"><p className="flex gap-2" role="alert"><span className="mt-0.5"><StateIcon k="bad" /></span>{d.error ?? 'Could not be read'}</p>
    {web && <Textarea aria-label="Page text or link" placeholder="Paste page text or link" rows={3} className="max-h-48 md:text-base md:pointer-fine:text-sm" value={t} onChange={e => setT(e.target.value)} />}
    <div className="flex flex-wrap gap-2">{web && <Button type="button" size="sm" variant="outline" disabled={!t.trim()} onClick={read}>Read</Button>}{page && <Button asChild size="sm" variant="outline"><a href={page} target="_blank" rel="noopener noreferrer">Open page</a></Button>}{retry && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={again}><Icon k="refresh" />Try again</Button>}</div></div>;
}

const WHICH: Record<Either['k'], string> = { comp: 'Which material?', care: 'Which wash?', size: 'Which size?', code: 'Which number?', brand: 'Which brand?' };
const reading = (k: Either['k'], i: Partial<Item>) => k === 'comp' ? (i.comp ?? []).map(f => f.pct + f.fibre).sort().join() : k === 'care' ? `${i.care?.wash} ${i.care?.temp ?? ''}` : i[k];
/** A fact of the label that was read in two ways: a tap on the right one answers it. */
function Which({ e, i, pick }: { e: Either; i: Partial<Item>; pick: (p: Partial<Item>) => void }) {
  const done = i.src?.[e.k] === 'you';
  return <div role="group" aria-label={WHICH[e.k]} className="grid gap-2 text-sm"><p className="flex gap-2"><span className="mt-0.5"><StateIcon k={done ? 'ok' : 'warn'} /></span>{WHICH[e.k]}</p>
    <div className="flex flex-wrap gap-2">{e.options.map(o => { const on = done && reading(e.k, o.item) === reading(e.k, i); return <Button type="button" key={o.text} size="sm" variant={on ? 'default' : 'outline'} aria-pressed={on} className="h-auto min-h-11 max-w-full shrink py-1.5 text-left font-normal whitespace-normal pointer-fine:min-h-9" onClick={() => pick({ ...o.item, src: { [e.k]: 'you' } })}>{o.text}</Button>; })}</div></div>;
}

export function Review({ id, x }: { id: string; x: D }) {
  const drafts = x.s.drafts, found = drafts.find(z => z.id === id), kept = useRef(found), [leaving, leave] = useState(false); if (found) kept.current = found;
  const { bought, rest } = waiting(drafts), list = bought.some(z => z.id === id) ? bought : rest, k = list.findIndex(z => z.id === id), d = found ?? (leaving ? kept.current : undefined);
  const to = (z?: Draft) => location.replace(z ? '#add-review-' + encodeURIComponent(z.id) : '#add'), step = (by: number) => to(list[(k + by + list.length) % list.length]);
  /** Saves or throws away, then goes on with the next one; after the last one the new item opens. Where that is has to be known before this one is gone. */
  const away = async (f: () => Promise<Item | boolean | null>) => { const next = list[k + 1] ?? list[k - 1]; leave(true); const r = await f(); if (!r) leave(false); else if (next || r === true) to(next); else location.replace('#item-' + encodeURIComponent(r.id)); };
  if (!d) return <Page><Back /><Empty title="Item not found"><Button asChild variant="outline"><a href="#add">Add</a></Button></Empty></Page>;
  return <Page>
    <div className="mb-3 flex min-h-9 items-center justify-between gap-4"><Back />{list.length > 1 && k >= 0 && <div className="flex items-center gap-1 text-[13px] text-muted-foreground"><span className="mr-1" aria-live="polite">{k + 1} of {list.length}</span><Button type="button" variant="ghost" size="icon" aria-label="Previous" title="Previous" onClick={() => step(-1)}><Icon k="back" size={18} /></Button><Button type="button" variant="ghost" size="icon" className="-mr-2.5" aria-label="Next" title="Next" onClick={() => step(1)}><Icon k="next" size={18} /></Button></div>}</div>
    {d.state === 'ready' && d.candidates?.length ? <Matches d={d} x={x} none={() => d.from === 'photos' ? x.act('PATCH', `/api/drafts/${d.id}`, { candidates: null }) : away(() => x.remove(d))} /> : <One key={d.id} d={d} x={x} away={away} />}
  </Page>;
}

function One({ d, x, away }: { d: Draft; x: D; away: (f: () => Promise<Item | boolean | null>) => Promise<void> }) {
  const i = x.itemOf(d), now = doubts(d, i), [missing, setMissing] = useState<string[]>([]), [busy, setBusy] = useState(false), form = useRef<HTMLFormElement>(null), t = useMemo(() => twin(i, x.s.items), [i, x.s.items]), name = i.name || autoName(i), facts = settled(i, now), working = d.state === 'working';
  useEffect(() => { if (missing.length) form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(); }, [missing]);
  // a name nobody typed follows the type and the colour
  const put = (p: Partial<Item>) => { const auto = (p.type || p.colour) && !('name' in p) && (!i.name || i.name === autoName(i)), named = auto && autoName({ ...i, ...p }), all = named ? { ...p, name: named } : p; setMissing(m => m.filter(k => !(k in all))); x.edit(d.id, all); };
  const save = async (into?: string) => {
    const lack = into ? [] : [!name && 'name', !i.type && 'type'].filter((k): k is string => !!k); if (lack.length) return setMissing(lack); setBusy(true);
    // guesses that were on screen with a "Check" next to them have now been checked. What it is made of stays a guess until someone reads it.
    const seen = into ? [] : now.filter(k => k !== 'comp' && has(i, k) && (i.src?.[k as 'name'] ?? 'guess') === 'guess'), extra: Partial<Item> = { ...(!i.name && name && { name }), ...(seen.length && { src: Object.fromEntries(seen.map(k => [k, 'you'])) }) };
    await away(() => x.accept(d, { into, extra })); setBusy(false);
  };
  const again = async () => {
    setBusy(true); const p = i.photos ?? {}, shots = (['front', 'back', 'texture', 'label'] as const).filter(k => p[k]);
    if (!shots.length) await x.act('POST', '/api/lookup', { text: i.url || i.code || i.name, draft: d.id });
    else { const r = await x.act<Draft>('POST', '/api/drafts', { photos: Object.fromEntries(shots.map(k => [k, p[k]])) }); if (r?.data) { await x.remove(d, ''); location.replace('#add-review-' + encodeURIComponent(r.data.id)); } } setBusy(false);
  };
  const notes = (d.notes ?? []).filter(m => !(t && /^You may already have this/.test(m)) && !UNREAD.test(m));
  return <div className="grid gap-x-12 gap-y-5 md:grid-cols-[minmax(0,1.25fr)_minmax(300px,1fr)]">
    <Pictures d={d} i={i} />
    <form ref={form} noValidate className="grid content-start gap-5 md:max-w-md" onSubmit={e => { e.preventDefault(); if (!busy && !working) save(); }}>
      <header><h1 className="text-xl font-medium">{name || (working ? 'Reading' : 'New item')}</h1>{[i.brand, i.colour, i.size].some(Boolean) && <p className="text-sm text-muted-foreground">{[i.brand, i.colour, i.size].filter(Boolean).join(' · ')}</p>}</header>
      {working ? <Spinner label={d.step ?? 'Reading'} /> : <>
        {d.state === 'failed' && <Failed d={d} i={i} x={x} again={again} busy={busy} />}
        {t && <div className="flex items-center gap-3 rounded-md border p-3"><a href={'#item-' + encodeURIComponent(t.item.id)} className="h-14 w-11 shrink-0 bg-tile" aria-label={`Open ${t.item.name}`}><Pic item={t.item} w={160} alt="" className="size-full object-contain p-0.5" /></a><div className="flex-1 text-sm"><p>{t.sure ? 'Duplicate' : 'Similar item'}</p><p className="truncate text-[13px] text-muted-foreground">{[t.item.name, t.item.size].filter(Boolean).join(' · ')}</p></div><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => save(t.item.id)}>Merge</Button></div>}
        {notes.map((m, k) => <p className="flex gap-2 text-sm" key={k}><span className="mt-0.5"><StateIcon k="warn" /></span>{m}</p>)}
        {d.either?.map(e => <Which key={e.k} e={e} i={i} pick={p => x.edit(d.id, p)} />)}
        <div><ItemForm value={compKnown(i) ? i : { ...i, comp: [] }} onChange={put} unsure={now} missing={missing} sizes={d.sizes} extra={!compKnown(i) || d.step ? <ScanLabel d={d} i={i} /> : undefined} />
          {facts.length > 0 && <Accordion type="single" collapsible><AccordionItem value="from" className="border-b!"><AccordionTrigger className="items-center py-4 font-normal hover:no-underline">Sources</AccordionTrigger><AccordionContent className="pb-6"><dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-y-2 text-sm [&_dt]:text-muted-foreground">{facts.map(f => <div key={f.from} className="contents"><dt>{SOURCE(f.from)}</dt><dd>{f.what}</dd></div>)}</dl></AccordionContent></AccordionItem></Accordion>}</div></>}
      <footer className={(working ? '' : '-mt-[21px] ') + "sticky bottom-[calc(3.4rem+env(safe-area-inset-bottom,0px))] z-10 -mx-4 flex gap-2 border-t bg-background px-4 py-3 md:mx-0 md:px-0 lg:bottom-0"}>{!working && <Button disabled={busy}>Save</Button>}<Button type="button" variant="outline" disabled={busy} onClick={() => away(() => x.remove(d))}>Discard</Button></footer>
    </form>
  </div>;
}
const SOURCE = (t: string) => { const s = t.replace(/^(From the |From |A )/, ''); return s[0].toUpperCase() + s.slice(1); };
