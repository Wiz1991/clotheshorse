// Everything that comes into the wardrobe comes through here: the ways in, what is on its way, and what waits to be checked.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Item } from '../../../shared/types.ts';
import { go } from '../lib/route.ts';
import { Icon, type IconName } from '../ui/kit.tsx';
import { Head, Page } from '../ui/Pieces.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Code } from '../ui/add/Code.tsx';
import { DraftBox, Grid } from '../ui/add/DraftBox.tsx';
import { complete, twin, useDrafts, waiting } from '../ui/add/drafts.ts';
import { Mail, Orders } from '../ui/add/Orders.tsx';
import { allowAll, canAllow, HeldBox, InProgress, OpenBox, useProgress } from '../ui/add/Progress.tsx';
import { pump, settle } from '../ui/add/queue.ts';
import { holdPapers, isPaper, Receipt } from '../ui/add/Receipt.tsx';
import { Back, Review } from '../ui/add/Review.tsx';
import { Shots, useArrivals } from '../ui/add/Shots.tsx';

const WAYS: [string, IconName, string, string][] = [['photos', 'camera', 'Photo', 'Up to 40 at once'], ['barcode', 'code', 'Barcode', 'Or tag number'], ['link', 'link', 'Link', 'Product page'], ['receipt', 'receipt', 'Receipt', 'Photo, PDF or text'], ['email', 'mail', 'Email', 'Past orders']];
const ALSO: Record<string, string> = { code: 'barcode', orders: 'email' };
export function Add({ id }: { id: string }) {
  const x = useDrafts(), { s, say } = x, { take, sheet } = useArrivals(say), [over, setOver] = useState(false), [busy, setBusy] = useState(0), drafts = s.drafts, want = ALSO[id] ?? id, way = WAYS.find(w => w[0] === want)?.[0] ?? '', pr = useProgress(drafts);
  useEffect(() => { pump(); }, []); useEffect(() => settle(drafts), [drafts]);
  // files dropped or pasted anywhere on the screen
  const arrive = useRef((_: File[]) => {}); arrive.current = f => { const p = f.filter(isPaper), rest = f.filter(z => !isPaper(z)); if (p.length || way === 'receipt') { holdPapers(way === 'receipt' ? f : p); if (way !== 'receipt') go('add-receipt'); } if (rest.length && way !== 'receipt') { const one = rest.length === 1; take(rest); if (one && way !== 'photos') go('add-photos'); } };
  useEffect(() => {
    const files = (d: DataTransfer | null) => [...d?.files ?? []], has = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files'); let depth = 0;
    const enter = (e: DragEvent) => { if (has(e)) { depth++; setOver(true); } }, leave = (e: DragEvent) => { if (has(e) && --depth <= 0) { depth = 0; setOver(false); } }, on = (e: DragEvent) => { if (has(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => { depth = 0; setOver(false); if (e.defaultPrevented) return; const f = files(e.dataTransfer); if (f.length) { e.preventDefault(); arrive.current(f); } }, end = () => { depth = 0; setOver(false); };
    const paste = (e: ClipboardEvent) => { const f = files(e.clipboardData); if (f.length) { e.preventDefault(); arrive.current(f); } };
    addEventListener('dragenter', enter); addEventListener('dragleave', leave); addEventListener('dragover', on); addEventListener('drop', drop); addEventListener('drop', end, true); addEventListener('paste', paste);
    return () => { removeEventListener('dragenter', enter); removeEventListener('dragleave', leave); removeEventListener('dragover', on); removeEventListener('drop', drop); removeEventListener('drop', end, true); removeEventListener('paste', paste); };
  }, []);
  const veil = over && way !== 'photos' && <div className="pointer-events-none fixed inset-3 z-40 grid place-items-center rounded-md border-2 border-dashed border-foreground bg-background/90" aria-hidden="true">Drop files</div>;
  if (id.startsWith('review-')) return <>{veil}<Review id={id.slice(7)} x={x} />{sheet}</>;
  if (way === 'photos') return <Shots say={say} />;
  if (way) { const sub = (title: string, body: ReactNode) => <Page>{veil}<div className="mb-3 flex min-h-9 items-center"><Back /></div><div className="mb-4 flex min-h-11 items-center"><h1 className="text-2xl font-medium">{title}</h1></div>{body}{sheet}</Page>; return way === 'email' ? sub('Email', <Mail drafts={drafts} x={x} />) : way === 'receipt' ? sub('Receipt', <Receipt drafts={drafts} x={x} />) : sub(way === 'link' ? 'Link' : 'Barcode', <Code key={way} kind={way as 'link'} drafts={drafts} x={x} />); }

  const { bought, rest } = waiting(drafts), done = rest.filter(d => complete(d, x.itemOf(d)) && !twin(x.itemOf(d), s.items)?.sure), count = rest.length + pr.held.length + (pr.open ? 1 : 0), asks = canAllow(pr.held).length;
  /** Nothing left to do here: on to what was just saved. */
  const end = (got: Item[]) => { if (got.length && got.length === drafts.length && !pr.held.length && !pr.going.length && !pr.open) go(got.length > 1 ? 'wardrobe' : 'item-' + encodeURIComponent(got[0].id)); };
  return <Page>{veil}
    <div className="mb-3 flex min-h-11 items-center"><h1 className="text-2xl font-medium">Add</h1></div>
    <div className="grid gap-12">
      <nav aria-label="Ways to add"><ul className="grid grid-cols-5 divide-x rounded-md border">{WAYS.map(([k, i, t, line]) => <li key={k}><a href={'#add-' + k} className="flex h-full flex-col items-center gap-2 px-1 py-4 text-center text-xs no-underline hover:bg-accent md:items-start md:p-5 md:text-left md:text-sm"><Icon k={i} size={22} /><span>{t}<span className="block text-[13px] text-muted-foreground max-md:hidden">{line}</span></span></a></li>)}</ul></nav>
      <InProgress drafts={drafts} />
      {count > 0 && <section><Head title="To review" note={count}>{asks > 1 && <Button type="button" variant="outline" size="sm" onClick={() => allowAll(pr.held)}>Use all {asks}</Button>}{done.length > 1 && <Button type="button" size="sm" disabled={busy > 0} onClick={async () => end(await x.acceptAll(done, setBusy))}>{busy ? `Saving ${busy}` : done.length === rest.length ? 'Save all' : `Save ${done.length} ready`}</Button>}</Head>
        <Grid>{pr.open && <OpenBox g={pr.open} />}{pr.held.map(g => <HeldBox key={g.id} g={g} />)}{rest.map(d => <DraftBox key={d.id} d={d} x={x} />)}</Grid></section>}
      <Orders drafts={bought} x={x} done={end} />
    </div>{sheet}
  </Page>;
}
