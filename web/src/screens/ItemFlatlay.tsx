// A flat lay made from the person's own photo. Nothing replaces the real picture until they have compared the two and said so.
import { useEffect, useState, type ReactNode } from 'react';
import { hasShopPicture } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { useApp } from '../lib/store.tsx';
import { able } from '../lib/words.ts';
import { Button } from '../ui/shadcn/button.tsx';
import { Icon, Sheet, Spinner, StateIcon, mediaUrl } from '../ui/kit.tsx';
import { viewsOf } from './ItemViews.tsx';

function Clock({ from }: { from: number }) { const [t, set] = useState(Date.now()); useEffect(() => { const k = setInterval(() => set(Date.now()), 1000); return () => clearInterval(k); }, []); const s = Math.max(0, Math.round((t - from) / 1000)); return <>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</>; }
/** On a phone what is waiting stands right under the picture (top) and the rest at the end, so the buttons stay in sight. */
export function FlatLays({ i, phone }: { i: Item; phone?: 'top' | 'end' }) {
  const { s, act } = useApp(), real = viewsOf(i).find(v => v.k === 'cut' || v.k === 'front'), on = able(s, 'pictures') && !hasShopPicture(i), [busy, wait] = useState(false), [open, setOpen] = useState(false);
  const f = s.flatlays.filter(x => x.itemId === i.id).sort((a, b) => b.created - a.created)[0], done = f?.state === 'ready' && f.candidates.some(c => c.media === i.photos.flat);
  const make = async () => { wait(true); const ok = await act('POST', `/api/items/${i.id}/flatlay`, {}); wait(false); if (ok && phone) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, choose = async (media: string | null) => { wait(true); await act('POST', `/api/flatlays/${f!.id}/choose`, { media }, media ? 'Main picture changed' : `${real!.name} kept`); wait(false); setOpen(false); };
  if (!real || phone && (phone === 'top') !== (f?.state === 'working' || f?.state === 'ready' && !done && !!f.candidates.length)) return null;
  if (f?.state === 'working') return <div data-line="" className="flex items-center justify-between text-sm max-md:min-h-11 md:border-y md:py-3" role="status"><Spinner label={f.step || 'Making flat lay'} /><span className="text-muted-foreground tabular-nums"><Clock from={f.created} /></span></div>;
  if (f?.state === 'failed') return <div className="flex flex-wrap items-center justify-between gap-3 border-y py-3 text-sm"><p>{f.error || 'Flat lay failed'}</p><div className="flex gap-2">{on && <Button variant="outline" size="sm" disabled={busy} onClick={make}><Icon k="refresh" />Try again</Button>}<Button variant="ghost" size="sm" onClick={() => act('DELETE', `/api/flatlays/${f.id}`)}>Dismiss</Button></div></div>;
  if (f?.state === 'ready' && !done && f.candidates.length) {
    const best = f.candidates.find(c => c.checks.every(x => x.ok)), list = <section aria-label="Choose the picture">{!phone && <h2 className="mb-3 text-base font-medium">Main picture</h2>}<div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3"><Choice src={real.id} name={real.name} tag=""><Button variant="outline" size="sm" disabled={busy} onClick={() => choose(null)}>Keep</Button></Choice>
      {f.candidates.map((c, n) => <Choice key={c.media} src={c.media} name={'Flat lay' + (f.candidates.length > 1 ? ` ${n + 1}` : '')} tag="AI image" checks={c.checks}><Button variant={c === best ? 'default' : 'outline'} size="sm" disabled={busy} onClick={() => choose(c.media)}>Use</Button></Choice>)}</div></section>;
    return phone ? <><div data-line="" className="flex min-h-11 items-center justify-between gap-3 text-sm"><p>Flat lay ready</p><Button variant="outline" size="sm" onClick={() => setOpen(true)}>Choose</Button></div>{open && <Sheet title="Main picture" close={() => setOpen(false)}>{list}</Sheet>}</> : list;
  }
  return on ? <Button variant="outline" size="sm" disabled={busy} onClick={make}>{i.photos.flat ? 'New flat lay' : 'Make flat lay'}</Button> : null;
}
/** Only what differs from the real thing is worth reading. */
const Choice = ({ src, name, tag, checks = [], children }: { src: string; name: string; tag: string; checks?: { name: string; ok: boolean; note?: string }[]; children: ReactNode }) => <figure className="grid content-start gap-2 text-sm"><div className="relative aspect-[4/5] bg-tile"><img className="size-full object-contain p-[5%]" src={mediaUrl(src, 640)} alt={name} />{tag && <span className="absolute bottom-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900">{tag}</span>}</div><figcaption>{name}</figcaption>
  {checks.length > 0 && <ul className="grid gap-1">{checks.map(x => <li key={x.name} className="grid grid-cols-[18px_minmax(0,1fr)] text-[13px]"><StateIcon k={x.ok ? 'ok' : 'warn'} /><span>{x.name}{!x.ok && x.note && <span className="block text-muted-foreground">{x.note}</span>}</span></li>)}</ul>}<div>{children}</div></figure>;
