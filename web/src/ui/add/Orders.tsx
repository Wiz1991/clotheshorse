// Things found in order emails and receipts, one group per order. Everything is ticked except what probably should not be.
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Draft, Item } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';
import { date, money } from '../../lib/words.ts';
import { Connect, GmailMark } from '../Google.tsx';
import { Empty, Icon, Seg, Spinner } from '../kit.tsx';
import { Head } from '../Pieces.tsx';
import { Button } from '../shadcn/button.tsx';
import { Checkbox } from '../shadcn/checkbox.tsx';
import { Face, FROM_ICON } from './DraftBox.tsx';
import { doubts, toCheck, twin, type D } from './drafts.ts';

let ticks: Record<string, boolean> = {}; const subs = new Set<() => void>(), tick = (p: Record<string, boolean>) => { ticks = { ...ticks, ...p }; subs.forEach(f => f()); };
/** Why this one is not ticked. */
export function doubt(d: Draft, i: Partial<Item>, own: Item[]): string | null {
  const t = (d.notes ?? []).join(' '); if (/\b(return|returned|refund|refunded|sent back|cancelled)\b/i.test(t)) return /cancel/i.test(t) ? 'Cancelled' : 'Returned';
  if (d.state === 'failed') return 'Failed'; if (/not (be )?(clothing|clothes|something to wear)/i.test(t)) return 'Not clothing'; if (!i.type) return 'No type'; if (twin(i, own)?.sure) return 'Duplicate'; return null;
}
export function Orders({ drafts, x, done }: { drafts: Draft[]; x: D; done?: (got: Item[]) => void }) {
  const on = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => ticks), [busy, setBusy] = useState(0), own = x.s.items; if (!drafts.length) return null;
  const rows = drafts.map(d => { const i = x.itemOf(d), why = doubt(d, i, own), can = !!i.type && !!i.name; return { d, i, why, can, on: can && (on[d.id] ?? !why) }; }), yes = rows.filter(r => r.on), rest = rows.filter(r => !r.on), groups = new Map<string, typeof rows>();
  for (const r of rows) { const k = r.d.orderId ?? `${r.i.store ?? r.i.brand ?? ''}|${r.d.orderedAt ? new Date(r.d.orderedAt).toDateString() : r.d.id}`; groups.set(k, [...groups.get(k) ?? [], r]); }
  const discard = async () => { for (const r of rest) if (!await x.remove(r.d, rest.length === 1 ? 'Discarded' : `${rest.length} discarded`)) break; };
  return <section aria-label="Orders" className="grid gap-8">
    {[...groups].sort((a, b) => (b[1][0].d.orderedAt ?? b[1][0].d.created) - (a[1][0].d.orderedAt ?? a[1][0].d.created)).map(([k, g]) => { const f = g[0], can = g.filter(r => r.can), every = can.length > 0 && can.every(r => r.on); return <div key={k}>
      <Head title={f.i.store ?? f.i.brand ?? 'Order'} note={[f.d.orderedAt && date(f.d.orderedAt), f.d.orderId && !/^[a-z]?_?[\w-]{20,}$/.test(f.d.orderId) && f.d.orderId].filter(Boolean).join(' · ')}>{can.length > 1 && <Button type="button" variant="ghost" size="sm" className="-mr-3" onClick={() => tick(Object.fromEntries(can.map(r => [r.d.id, !every])))}>{every ? 'Select none' : 'Select all'}</Button>}</Head>
      <ul className="divide-y border-y">{g.map(r => { const u = doubts(r.d, r.i).filter(q => q !== 'type' && q !== 'name'), name = r.i.name || 'No name'; return <li key={r.d.id} className="flex items-center gap-3 py-3">
        <label className="flex flex-1 cursor-pointer items-center gap-3"><span className="grid size-11 shrink-0 place-items-center -m-2.5 mr-0"><Checkbox className="size-5" aria-label={name} checked={r.on} disabled={!r.can} onCheckedChange={v => tick({ [r.d.id]: v === true })} /></span>
          <span className={'h-14 w-11 shrink-0 overflow-hidden bg-tile' + (r.on ? '' : ' opacity-50')}><Face i={r.i} w={160} icon={FROM_ICON[r.d.from]} small /></span>
          <span className="flex-1 text-sm font-normal"><span className="block truncate">{name}</span><span className="block truncate text-[13px] text-muted-foreground">{[r.i.size, r.i.colour, money(r.i.price, r.i.currency)].filter(Boolean).join(' · ')}</span>{(r.why || u.length > 0) && <span className="block truncate text-[13px] text-warn">{r.why ?? toCheck(u)}</span>}</span></label>
        <Button asChild variant="outline" size="sm"><a href={'#add-review-' + encodeURIComponent(r.d.id)} aria-label={`Edit ${name}`}>Edit</a></Button></li>; })}</ul></div>; })}
    <div className="flex flex-wrap gap-2"><Button type="button" disabled={!yes.length || busy > 0} onClick={async () => { const got = await x.acceptAll(yes.map(r => r.d), setBusy); done?.(got); }}>{busy ? `Saving ${busy}` : `Save ${yes.length || ''}`.trim()}</Button>{rest.length > 0 && !busy && <Button type="button" variant="outline" onClick={discard}>Discard {rest.length}</Button>}</div>
  </section>;
}

/** Whether this server can offer it is only asked here, where somebody is about to press it. */
function NoMail() {
  const [ready, set] = useState<boolean | null>(null); useEffect(() => { api<{ data: { google: { ready: boolean } } }>('GET', '/api/secrets').then(r => set(r.data.google.ready), () => set(false)); }, []);
  return <Empty title="Find clothes in your order emails">{ready === false ? <p className="text-sm text-muted-foreground">Gmail is not set up on this server</p> : <Connect part="mail" ready={!!ready} variant="outline" size="lg" className="h-12! gap-3"><GmailMark />Connect Gmail</Connect>}</Empty>;
}
const RANGE: [string, string][] = [['3', '3 months'], ['12', '1 year'], ['36', '3 years']];
export function Mail({ drafts, x }: { drafts: Draft[]; x: D }) {
  const { s, act } = useApp(), box = s.integrations.find(i => i.id === 'mail'), [m, setM] = useState('12'), [asked, setAsked] = useState(0), mine = drafts.filter(d => d.from === 'mail'), work = mine.filter(d => d.state === 'working'), ready = mine.filter(d => d.state !== 'working');
  if (!box || box.state === 'off') return ready.length ? <Orders drafts={ready} x={x} /> : <NoMail />;
  const busy = work.length > 0 || /^(reading|looking)\b/i.test(box.detail ?? '');
  return <div className="grid gap-8">
    {box.state === 'error' && <div className="flex flex-wrap items-center gap-3 rounded-md border p-3 text-sm" role="alert"><p className="flex flex-1 gap-2"><Icon k="warn" size={18} stroke="var(--destructive)" />{box.detail ?? 'Mailbox did not answer'}</p><Connect part="mail" again variant="outline" /></div>}
    <Orders drafts={ready} x={x} />
    {busy ? <Spinner label={work[0]?.step ?? box.detail ?? 'Reading orders'} />
      : <div className="grid justify-items-start gap-4"><Seg label="Range" value={m} set={setM} options={RANGE} /><Button type="button" variant={ready.length ? 'outline' : 'default'} onClick={async () => { if (await act('POST', '/api/mail/scan', { months: +m })) setAsked(Date.now()); }}>Find orders</Button>{asked > 0 && !ready.length && <p className="text-sm text-muted-foreground" role="status">{(box.detail && box.detail !== 'Connected' ? box.detail : 'No new orders').replace(/\.$/, '')}</p>}</div>}
  </div>;
}
