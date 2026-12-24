// Pictures of an outfit on the person, made from their own photos. The calculated fit always stands next to the picture, because pictures flatter.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BodyPhoto, Item, TryOn as Try } from '../../../shared/types.ts';
import { answer, ctxOf, outfitName, pieces, slot, upcoming, type Outfit } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { api, type ApiFail } from '../lib/api.ts';
import { forUpload } from '../lib/photo.ts';
import { able, cap, date, time } from '../lib/words.ts';
import { MAIN } from '../lib/pose.ts';
import { fits, judge, refOf } from '../lib/fitcheck.ts';
import { BodyCamera } from '../ui/BodyCamera.tsx';
import { useConfirm } from '../ui/Confirm.tsx';
import { Empty, Icon, Pic, Seg, Sheet, Spinner, StateIcon, mediaUrl } from '../ui/kit.tsx';
import { Head, href } from '../ui/Pieces.tsx';
import { Mark } from '../ui/FitReport.tsx';
import { PiecePicker } from '../ui/PiecePicker.tsx';
import { PosePicture } from '../ui/PoseOutline.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/shadcn/accordion.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';

type Kind = BodyPhoto['kind'];
const SHOTS: [Kind, string, string][] = [['front', 'Front', 'Arms a little away from the body'], ['threequarter', 'Half turned', 'Turn 45 degrees'], ['side', 'Side', 'Arms relaxed'], ['back', 'Back', 'Look straight ahead'], ['face', 'Face', 'Close, no hat, no glasses']];
function Clock({ from }: { from: number }) { const [t, set] = useState(Date.now); useEffect(() => { const k = setInterval(() => set(Date.now()), 1000); return () => clearInterval(k); }, []); const s = Math.max(0, Math.round((t - from) / 1000)); return <span className="text-sm text-muted-foreground tabular-nums">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>; }
const seen = (i: Item) => !!(i.photos?.cut || i.photos?.shop || i.photos?.flat || i.photos?.front); // a drawing is not enough to try on
const nameOf = (items: Item[]) => outfitName(Object.fromEntries(items.map(i => [slot(i), i])));

/** `ids`: the pieces to start with, from an outfit or a garment that was open. */
export function TryOn({ ids }: { ids?: string[] }) {
  const { s, act, say, refresh } = useApp(), on = able(s, 'tryon'), { first, sheet } = useConfirm(), latest = (k: Kind) => s.bodyPhotos.filter(p => p.kind === k).sort((a, b) => b.at - a.at)[0];
  const [up, setUp] = useState<Kind | null>(null), [picking, setPicking] = useState(false), [own, setOwn] = useState<string[] | null>(ids?.length ? ids : null), [key, choose] = useState(ids?.length ? 'own' : ''), [view, setView] = useState<Exclude<Kind, 'face'>>('front'), [busy, wait] = useState(false), [doubt, setDoubt] = useState<{ k: Kind; file: File; text: string } | null>(null), [at, look] = useState(''), [cam, setCam] = useState<Kind[] | null>(null), stage = useRef<HTMLElement>(null);
  const add = async (k: Kind, file: File | undefined, anyway = false) => { if (!file) return; setDoubt(null); setUp(k); try { const f = new FormData(); f.append('kind', k); if (anyway) f.append('anyway', '1'); f.append('file', await forUpload(file), `${k}.jpg`); await api('POST', '/api/body/photos', f); await refresh(); say('Added'); } catch (e) { const x = e as ApiFail; if (x.code === 'photo_check') setDoubt({ k, file, text: x.message }); else say(x.message, { bad: true }); } setUp(null); };
  const choices = useMemo(() => {
    const get = (ids: string[]) => ids.map(x => s.items.find(i => i.id === x)).filter((x): x is Item => !!x && slot(x) !== 'base'), out: { key: string; label: string; items: Item[] }[] = [];
    if (s.wearing) out.push({ key: 'on', label: 'Wearing', items: get(s.wearing.ids) }); else { const a = answer(s.items, ctxOf(s, 'casual')).ready[0]; if (a) out.push({ key: 'day', label: 'Today', items: pieces(a.o) }); }
    for (const p of upcoming(s)) if (p.pick && out.length < 5) out.push({ key: p.plan.id, label: `${cap(p.plan.title)}, ${date(p.plan.at)}`, items: pieces(p.pick.o) }); if (own) out.unshift({ key: 'own', label: 'Own choice', items: get(own) }); return out;
  }, [s.items, s.plans, s.wearing, own]);
  const cur = choices.find(c => c.key === key) ?? choices[0], views = (['front', 'threequarter', 'side', 'back'] as const).filter(latest), from = latest(view) ?? (views[0] && latest(views[0])), can = cur?.items.filter(seen) ?? [];
  const need = !from ? 'Add a front photo' : !cur ? 'Choose clothes' : !can.length ? 'Add item photos' : '';
  const run = async (ids: string[], photo?: string) => { wait(true); const r = await act('POST', '/api/tryon', { ids, ...(photo && { photo }) }); wait(false); if (r) { look(''); stage.current?.scrollIntoView({ block: 'start' }); } };
  const list = s.tryons.filter(t => !t.deal).sort((a, b) => b.created - a.created), shown = list.find(t => t.id === at) ?? list[0], start: Outfit = cur ? Object.fromEntries(cur.items.map(i => [slot(i), i])) : {};
  return <div className="grid items-start gap-12 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-16">
    <div className="grid gap-10">
      <section><Head title="Photos"><Button variant="outline" size="sm" onClick={() => { const left = MAIN.filter(k => !latest(k)); setCam(left.length ? left : MAIN); }}>Take photos</Button></Head>
        <ul className="grid max-w-md grid-cols-5 gap-1.5">{SHOTS.map(([k, name]) => { const p = latest(k), wait = up === k && <span className="absolute inset-0 grid place-items-center bg-white/80 text-neutral-900 [&_*]:text-neutral-900"><Spinner /></span>, input = <input id={'shot-' + k} type="file" className="hidden" accept="image/jpeg,image/png,image/webp" aria-label={`${p ? 'Replace' : 'Add'} the photo of your ${name.toLowerCase()}`} disabled={!!up} onChange={e => { const f = e.target.files?.[0]; if (f) first(() => add(k, f), f); e.target.value = ''; }} />;
          return <li key={k} className="text-xs"><DropdownMenu><DropdownMenuTrigger className="relative mb-1 block aspect-[2/3] w-full overflow-hidden bg-tile text-neutral-900" aria-label={`${name} photo`} title={name} disabled={!!up}>{p ? <img src={mediaUrl(p.id, 240)} alt="" className="absolute inset-0 size-full object-cover object-top" /> : <><PosePicture k={k} /><span className="absolute inset-0 grid place-items-center"><span className="grid size-7 place-items-center rounded-full bg-white"><Icon k="plus" size={16} /></span></span></>}{wait}</DropdownMenuTrigger><DropdownMenuContent align="start"><DropdownMenuItem onSelect={() => setCam([k])}>Take photo</DropdownMenuItem><DropdownMenuItem onSelect={() => document.getElementById('shot-' + k)?.click()}>Choose photo</DropdownMenuItem>{p && <DropdownMenuItem variant="destructive" onSelect={() => act('DELETE', `/api/body/photos/${p.id}`, undefined, 'Deleted')}>Delete</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu>{input}{name}</li>; })}</ul>
        <Accordion type="single" collapsible className="mt-4 border-t"><AccordionItem value="tips" className="border-b!"><AccordionTrigger className="items-center py-3 font-normal hover:no-underline">Photo tips</AccordionTrigger><AccordionContent><dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-y-2 [&_dt]:text-muted-foreground"><dt>All</dt><dd>Fitted clothes, plain wall, daylight</dd><dt>Phone</dt><dd>Waist height, 3 m away</dd>{SHOTS.map(([k, name, tip]) => <div key={k} className="contents"><dt>{name}</dt><dd>{tip}</dd></div>)}</dl></AccordionContent></AccordionItem></Accordion></section>
      {(on || list.length > 0) && <section><Head title="Clothes"><Button variant="outline" size="sm" onClick={() => setPicking(true)}>{cur ? 'Change' : 'Choose'}</Button></Head>
        {choices.length > 1 && <Select value={cur!.key} onValueChange={choose}><SelectTrigger aria-label="Outfit" className="mb-3 h-11! w-full max-w-md pointer-fine:h-9!"><SelectValue /></SelectTrigger><SelectContent>{choices.map(c => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}</SelectContent></Select>}
        {cur && <ul className="grid max-w-md grid-cols-5 gap-1.5">{cur.items.map(i => <li key={i.id}><a href={href(i)} title={i.name} aria-label={i.name} className="block text-xs text-muted-foreground no-underline"><span className="mb-1 block aspect-[4/5] bg-tile"><Pic item={i} w={240} alt="" className={'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0' + (seen(i) ? '' : ' opacity-40')} /></span>{!seen(i) && 'No photo'}</a></li>)}</ul>}
        {views.length > 1 && <div className="mt-4 max-w-full"><Seg label="Seen from" value={views.includes(view) ? view : views[0]} set={setView} options={views.map(v => [v, SHOTS.find(x => x[0] === v)![1]])} /></div>}
        {on && <div className="mt-5 flex items-center gap-4"><Button disabled={!!need || busy} onClick={() => first(() => run(can.map(i => i.id), from?.id))}>{busy ? <Spinner label="Sending" /> : 'Try on'}</Button><p className="text-[13px] text-muted-foreground">{need || '1–2 min'}</p></div>}</section>}
    </div>
    <section ref={stage} aria-label="Result" className={'scroll-mt-20' + (shown ? '' : ' max-lg:hidden')}>{shown ? <><Result key={shown.id} t={shown} again={() => first(() => run(shown.ids, shown.photo))} can={on && !busy} />
      {list.length > 1 && <ul className="mt-10 grid grid-cols-5 gap-2 sm:grid-cols-8" aria-label="Earlier">{list.map(t => <li key={t.id}><button type="button" aria-pressed={t === shown} aria-label={`${nameOf(t.ids.map(x => s.items.find(i => i.id === x)).filter((x): x is Item => !!x))}, ${date(t.created)}`} onClick={() => look(t.id)} className="grid aspect-[3/4] w-full place-items-center overflow-hidden bg-muted aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground">{t.state === 'ready' && t.media ? <img src={mediaUrl(t.media, 240)} alt="" loading="lazy" className="size-full object-cover" /> : <Icon k={t.state === 'failed' ? 'warn' : 'more'} size={18} />}</button></li>)}</ul>}</> : on && <Empty title="No try-ons" />}</section>
    {sheet}{cam && <BodyCamera kinds={cam} close={() => setCam(null)} />}
    {doubt && <Sheet title="Check photo" close={() => setDoubt(null)}><p className="text-sm">{doubt.text}</p><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => add(doubt.k, doubt.file, true)}>Use anyway</Button><Button size="sm" onClick={() => setDoubt(null)}>Choose another</Button></div></Sheet>}
    {picking && <PiecePicker title="Clothes" start={start} ctx={ctxOf(s, 'casual')} avail={() => ({ k: 'yes' })} save={async ids => { setOwn(ids); choose('own'); return true; }} close={() => setPicking(false)} />}</div>;
}

const Badge = ({ t, low }: { t: string; low?: boolean }) => <figcaption className={(low ? 'bottom-2' : 'top-2') + ' absolute left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900'}>{t}</figcaption>;
function Result({ t, again, can }: { t: Try; again: () => void; can: boolean }) {
  const { s, act, byId } = useApp(), items = t.ids.map(byId).filter((x): x is Item => !!x), was = s.bodyPhotos.find(p => p.id === t.photo), name = nameOf(items), odd = t.checks?.filter(c => !c.ok) ?? [], frame = 'relative grid aspect-[3/4] w-full lg:h-[min(74vh,780px)] lg:w-auto place-content-center justify-items-center gap-2 overflow-hidden text-center ';
  return <article className="grid gap-x-6 gap-y-5 sm:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,240px)] lg:justify-start">
    {t.state === 'ready' && t.media ? <figure className={frame + 'bg-tile'}><img src={mediaUrl(t.media, 1100)} alt={`${name} on you, made by AI`} className="absolute inset-0 size-full object-contain" /><Badge t="AI image" /></figure>
      : t.state === 'working' ? <div className={frame + 'bg-muted px-6'}><Spinner label={t.step || 'Working'} /><Clock from={t.created} /></div>
        : <div className={frame + 'bg-muted px-6'}><p className="text-sm font-medium">Try-on failed</p>{t.error && <p className="text-[13px] text-muted-foreground">{t.error.replace(/\.$/, '')}</p>}</div>}
    <div className="grid content-start gap-5 max-sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] max-sm:gap-4">
      {was && <figure className="relative aspect-[3/4] self-start overflow-hidden bg-tile"><img src={mediaUrl(was.id, 480)} alt="Your photo" className="size-full object-contain" /><Badge t="Original" low /></figure>}
      <div className={was ? '' : 'max-sm:col-span-2'}>{items.some(fits) && <ul className="mb-3 divide-y border-y text-sm" aria-label="Fit">{items.filter(fits).map(i => { const j = judge(i, s.settings.body, refOf(s, i)); return <li key={i.id}><a href={href(i) + '/fit'} className="flex items-start gap-2 py-2 no-underline [&>svg]:mt-0.5"><Mark k={j.k} /><span className="flex-1"><span className="block truncate">{i.name}</span><span className="block text-[13px] text-muted-foreground">{j.text}</span></span></a></li>; })}</ul>}
        {odd.length > 0 && <ul className="mb-3 grid gap-1 text-[13px]">{odd.map(c => <li key={c.name} className="flex items-start gap-2 [&>svg]:mt-0.5"><StateIcon k="warn" />{cap((c.note || c.name).replace(/\.$/, ''))}</li>)}</ul>}
        <p className="text-[13px] text-muted-foreground">{date(t.created)} {time(t.created)}</p>
        {t.state !== 'working' && <div className="mt-3 flex gap-2">{t.state === 'ready' && <Button variant="outline" size="sm" aria-pressed={!!t.keep} onClick={() => act('PATCH', `/api/tryon/${t.id}`, { keep: !t.keep }, t.keep ? 'Removed' : 'Kept')}>{t.keep && <Icon k="ok" size={16} />}{t.keep ? 'Kept' : 'Keep'}</Button>}{can && (t.state === 'failed' || odd.some(c => c.name === 'Colour')) && <Button variant="outline" size="sm" onClick={again}><Icon k="refresh" />Try again</Button>}<Button variant="ghost" size="icon" aria-label="Delete" title="Delete" onClick={() => act('DELETE', `/api/tryon/${t.id}`, undefined, 'Deleted')}><Icon k="trash" size={18} /></Button></div>}</div></div></article>;
}
