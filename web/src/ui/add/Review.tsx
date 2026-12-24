// Checking what was found before it goes into the wardrobe, one after the other. Fields in doubt carry a small "Check".
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Draft, Either, Item } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { advice, forUpload, look } from '../../lib/photo.ts';
import { useApp } from '../../lib/store.tsx';
import { ItemForm } from '../ItemForm.tsx';
import { Icon, mediaUrl, Pic, Sheet, Spinner, StateIcon } from '../kit.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../shadcn/accordion.tsx';
import { Button } from '../shadcn/button.tsx';
import { Textarea } from '../shadcn/textarea.tsx';
import { Choose } from './Choose.tsx';
import { Matches } from './Code.tsx';
import { Face, FROM_ICON } from './Face.tsx';
import { autoName, compKnown, doubts, has, nameSource, settled, twin, waiting, type D } from './drafts.ts';
import { short } from './Guide.tsx';
import { unread } from './queue.ts';

const UNREAD = /^(Retake the label|The label could not be read)/; // said next to the button that takes it again

/** The picture it will get, and small beside it what that was made from, so a bad cut shows at a glance. All of them open larger. */
function Pictures({ d, i, children }: { d: Draft; i: Partial<Item>; children: ReactNode }) {
  const p = i.photos ?? {}, [big, setBig] = useState<{ id: string; name: string } | null>(null), own = p.front ?? p.back, { act } = useApp(), plain = p.shown === 'shop';
  const all = ([[plain ? p.shop : p.flat, plain ? 'Shop' : 'AI image'], [p.cut, 'Cut-out'], [p.shop, 'Shop'], [p.flat, 'AI image'], [own, 'Photo'], [p.texture, 'Fabric'], [p.label, 'Label'], [p.back, 'Back']] as [string | undefined, string][]).filter((x, k, xs): x is [string, string] => !!x[0] && xs.findIndex(y => y[0] === x[0]) === k), [main, ...more] = all, fits = (id: string) => id === p.cut || id === p.flat;
  return <div className="flex gap-4">
    {main ? <button type="button" className="relative h-36 w-30 shrink-0 overflow-hidden bg-tile" aria-label={`${main[1]}, larger`} onClick={() => setBig({ id: main[0], name: main[1] })}><img src={mediaUrl(main[0], 480)} alt="" className={'size-full ' + (fits(main[0]) ? 'object-contain p-[7%]' : 'object-cover')} /><span className="absolute bottom-1.5 left-1.5 bg-white px-1.5 py-0.5 text-xs text-neutral-900">{main[1]}</span></button>
      : <div className="h-36 w-30 shrink-0 overflow-hidden bg-tile"><Face i={{ ...i, photos: {} }} icon={FROM_ICON[d.from]} /></div>}
    <div className="grid min-w-0 flex-1 content-start gap-2">{children}
      {more.length > 0 && <div className="flex flex-wrap gap-1">{more.map(([id, name]) => <button type="button" key={id} className="h-14 w-11 overflow-hidden bg-tile" aria-label={`${name}, larger`} title={name} onClick={() => setBig({ id, name })}><img src={mediaUrl(id, 160)} alt="" className={'size-full ' + (fits(id) ? 'object-contain p-0.5' : 'object-cover')} /></button>)}</div>}
      {p.worn === 'busy' && <Spinner label="Extracting the clothing" />}
      {p.flat && p.shop && <Button type="button" variant="link" size="sm" className="justify-self-start px-0" onClick={() => act('PATCH', `/api/drafts/${d.id}`, { item: { photos: { shown: plain ? 'flat' : 'shop' } } })}>{plain ? 'Use AI image' : 'Use shop photo'}</Button>}</div>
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

/** Which one is open, and what comes after it. */
export function useReview(id: string, x: D) {
  const drafts = x.s.drafts, found = drafts.find(z => z.id === id), kept = useRef(found), [leaving, leave] = useState(false); if (found) kept.current = found;
  const list = waiting(drafts), k = list.findIndex(z => z.id === id), d = found ?? (leaving && kept.current?.id === id ? kept.current : undefined);
  const to = (z?: Draft) => location.replace(z ? '#add-review-' + encodeURIComponent(z.id) : '#add'), step = (by: number) => to(list[(k + by + list.length) % list.length]);
  /** Saves or throws away, then goes on with the next one; after the last one the new item opens. Where that is has to be known before this one is gone. */
  const away = async (f: () => Promise<Item | boolean | null>) => { const next = list[k + 1] ?? list[k - 1]; leave(true); const r = await f(); leave(false); if (!r) return; if (next || r === true) to(next); else location.replace('#item-' + encodeURIComponent(r.id)); };
  return { d, k, count: list.length, step, away };
}
/** The form for one of them. `inPanel`: beside the list, where the page has its title already. */
export function Review({ d, x, away, inPanel }: { d: Draft; x: D; away: ReturnType<typeof useReview>['away']; inPanel?: boolean }) {
  const heading = inPanel ? 'h2' : 'h1';
  return d.state === 'ready' && d.candidates?.length ? <Matches d={d} x={x} heading={heading} none={() => d.from === 'photos' ? x.act('PATCH', `/api/drafts/${d.id}`, { candidates: null }) : away(() => x.remove(d))} /> : <One key={d.id} d={d} x={x} away={away} heading={heading} />;
}

function One({ d, x, away, heading: H }: { d: Draft; x: D; away: (f: () => Promise<Item | boolean | null>) => Promise<void>; heading: 'h1' | 'h2' }) {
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
  return <form ref={form} noValidate className="grid max-w-xl content-start gap-5" onSubmit={e => { e.preventDefault(); if (!busy && !working) save(); }}>
      <Pictures d={d} i={i}><header><H className="text-base font-medium [overflow-wrap:anywhere]">{name || (working ? 'Reading' : 'New item')}</H><p className="text-sm text-muted-foreground">{nameSource(d, i)}</p></header></Pictures>
      {working ? <Spinner label={d.step ?? 'Reading'} /> : <>
        {d.state === 'failed' && <Failed d={d} i={i} x={x} again={again} busy={busy} />}
        {t && <div className="flex items-center gap-3 rounded-md border p-3"><a href={'#item-' + encodeURIComponent(t.item.id)} className="h-14 w-11 shrink-0 bg-tile" aria-label={`Open ${t.item.name}`}><Pic item={t.item} w={160} alt="" className="size-full object-contain p-0.5" /></a><div className="flex-1 text-sm"><p>{t.sure ? 'Duplicate' : 'Similar item'}</p><p className="truncate text-[13px] text-muted-foreground">{[t.item.name, t.item.size].filter(Boolean).join(' · ')}</p></div><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => save(t.item.id)}>Merge</Button></div>}
        {notes.map((m, k) => <p className="flex gap-2 text-sm" key={k}><span className="mt-0.5"><StateIcon k="warn" /></span>{m}</p>)}
        {d.either?.map(e => <Which key={e.k} e={e} i={i} pick={p => x.edit(d.id, p)} />)}
        <div><ItemForm value={compKnown(i) ? i : { ...i, comp: [] }} onChange={put} unsure={now} missing={missing} sizes={d.sizes} extra={!compKnown(i) || d.step ? <ScanLabel d={d} i={i} /> : undefined} />
          {facts.length > 0 && <Accordion type="single" collapsible><AccordionItem value="from" className="border-b!"><AccordionTrigger className="items-center py-4 font-normal hover:no-underline">Sources</AccordionTrigger><AccordionContent className="pb-6"><dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-y-2 text-sm [&_dt]:text-muted-foreground">{facts.map(f => <div key={f.from} className="contents"><dt>{SOURCE(f.from)}</dt><dd>{f.what}</dd></div>)}</dl></AccordionContent></AccordionItem></Accordion>}</div></>}
      <footer className={(working ? '' : '-mt-[21px] ') + "sticky bottom-[calc(3.4rem+env(safe-area-inset-bottom,0px))] z-10 -mx-4 flex gap-2 border-t bg-background px-4 py-3 md:mx-0 md:px-0 lg:bottom-0"}>{!working && <Button className="flex-1" disabled={busy}><Icon k="ok" size={18} />Save</Button>}<Button type="button" variant="outline" disabled={busy} onClick={() => away(() => x.remove(d))}><Icon k="trash" size={18} />Delete</Button></footer>
    </form>;
}
const SOURCE = (t: string) => { const s = t.replace(/^(From the |From |A )/, ''); return s[0].toUpperCase() + s.slice(1); };
