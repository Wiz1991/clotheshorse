// What stands under an answer: a trip with its days, an event with its outfit, garments, what was done with a way back, and "Which one?" with pictures to tap.
import { useMemo, useState } from 'react';
import type { ChatAsk, ChatCard, ChatDone, Item, Trip } from '../../../../shared/types.ts';
import { DAY, OCC, after, pack, pieces, shortName, tripWashes, upcoming, weatherAt } from '../../../../shared/logic.ts';
import { useApp } from '../../lib/store.tsx';
import { date, n, statusText, time } from '../../lib/words.ts';
import { Icon, Pic, Spinner } from '../kit.tsx';
import { href } from '../Pieces.tsx';
import { Strip, skyText, span, washBy } from '../PlanBits.tsx';
import { DaySky, dayName, tripSky } from '../TripBits.tsx';
import { Button } from '../shadcn/button.tsx';
import { ChoicesCard } from './ChoicesCard.tsx';
import { pick, undo, type Msg } from './talk.ts';
import { WashCard } from './WashCard.tsx';

const FIRST = 7, up = (t: string) => t && t[0].toUpperCase() + t.slice(1);
const facts = (t: Trip) => [tripSky(t), t.how?.bag === 'hand' && 'Hand luggage', tripWashes(t).length > 0 && `Washing on ${tripWashes(t).map(d => date(t.from + d * DAY).split(' ')[0]).join(', ')}`].filter(Boolean).join(' · ');
const many = (items: Item[], days: (i: Item) => number) => items.map(i => `${shortName(i)} ${n(days(i), 'day')}`).join(', ');

function TripCard({ id }: { id: string }) {
  const { s } = useApp(), t = s.trips.find(x => x.id === id), k = useMemo(() => t && pack(s, t), [s, t]), [all, setAll] = useState(false); if (!t || !k) return null;
  const again = k.list.filter(i => k.worn[i.id] > 1 && after(i) !== 'wardrobe'), days = all ? k.days : k.days.slice(0, k.days.length > FIRST + 1 ? FIRST : undefined), more = k.days.length - days.length, stale = [...new Set(k.stale.map(x => x.item))], line = facts(t);
  return <section aria-label={t.place} className="rounded-lg border">
    <a href={'#trip-' + t.id} className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 no-underline hover:bg-muted/50"><span className="text-sm font-medium">{t.place}<span className="block text-[13px] font-normal text-muted-foreground">{span(t.from, t.days)}</span>{line && <span className="block text-[13px] font-normal text-muted-foreground">{line}</span>}</span><Icon k="next" size={16} /></a>
    <ul className="divide-y border-t">{days.map(d => <li key={d.d} className="grid gap-2 px-4 py-3"><span className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0"><span className="text-muted-foreground">{date(d.at)}</span> {dayName(t, d)}</span><DaySky t={t} d={d.d} /></span>{d.outfit ? <Strip items={pieces(d.outfit.o)} row /> : <span className="text-[13px] text-muted-foreground">No outfit</span>}</li>)}</ul>
    {more > 0 && <Button type="button" variant="ghost" size="sm" className="w-full rounded-none border-t font-normal" onClick={() => setAll(true)}>{n(more, 'more day')}</Button>}
    {(again.length > 0 || stale.length > 0 || k.wash.length > 0) && <div className="grid gap-1 border-t px-4 py-3 text-[13px]">
      {again.length > 0 && <p><span className="text-muted-foreground">Worn again</span> {many(again, i => k.worn[i.id])}</p>}
      {stale.length > 0 && <p className="text-warn">Not fresh: {stale.map(shortName).join(', ')}</p>}
      {k.wash.length > 0 && <p><span className="text-muted-foreground">{up(washBy(k.wash[0].i, k.by!))}</span> {k.wash.map(x => shortName(x.i)).join(', ')}</p>}</div>}
  </section>;
}
function PlanCard({ id }: { id: string }) {
  const { s } = useApp(), p = s.plans.find(x => x.id === id && !x.hidden), u = useMemo(() => p && upcoming(s, Math.max(14, Math.ceil((p.at - s.now) / DAY) + 1)).find(x => x.plan.id === id), [s, p]); if (!p) return null;
  const w = weatherAt(s, Math.max(p.at, s.now), p), items = u?.pick ? pieces(u.pick.o) : [], wash = u?.answer.wash && (!u.answer.ready.length || p.ids?.length) ? u.answer.wash : null;
  return <section aria-label={p.title} className="rounded-lg border">
    <a href={'#plan-' + encodeURIComponent(p.id)} className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 no-underline hover:bg-muted/50"><span className="text-sm font-medium">{p.title}<span className="block text-[13px] font-normal text-muted-foreground">{[`${date(p.at)}, ${time(p.at)}`, w.known && skyText(w), p.place].filter(Boolean).join(' · ')}</span></span><Icon k="next" size={16} /></a>
    <div className="border-t px-4 py-3">{items.length ? <Strip items={items} row /> : <span className="text-[13px] text-muted-foreground">No outfit</span>}</div>
    {wash && <p className="border-t px-4 py-3 text-[13px]"><span className="text-muted-foreground">{washBy(wash.need[0], wash.by)}</span> {wash.need.map(shortName).join(', ')}</p>}
  </section>;
}
const Tile = ({ i, w = 240 }: { i: Item; w?: number }) => <span className="block aspect-[4/5] overflow-hidden bg-tile p-1"><Pic item={i} w={w} alt="" className="size-full object-contain [&.photo]:object-cover" /></span>;
/** Garments, each leading to its page. */
function ItemsCard({ ids }: { ids: string[] }) { const { s, byId } = useApp(), l = ids.flatMap(x => byId(x) ?? []); return l.length ? <ul className="grid grid-cols-3 gap-x-2 gap-y-4 @xl:grid-cols-5">{l.map(i => <li key={i.id}><a href={href(i)} className="block no-underline"><Tile i={i} /><span className="mt-1.5 block truncate text-[13px]">{i.name}</span><span className="block truncate text-[13px] text-muted-foreground">{statusText(i, s.settings) || i.colour}</span></a></li>)}</ul> : null; }
/** One outfit for each style. */
function LooksCard({ looks }: { looks: Extract<ChatCard, { kind: 'looks' }>['looks'] }) { const { byId } = useApp(); return <ul className="divide-y rounded-lg border">{looks.map((l, j) => <li key={j} className="grid gap-2 px-4 py-3"><span className="text-sm">{OCC[l.style].label}</span><Strip items={l.ids.flatMap(x => byId(x) ?? [])} row /></li>)}</ul>; }
/** Something new. It is looked up in the background and waits for a look at it. */
function DraftCard({ id }: { id: string }) { const { s } = useApp(), d = s.drafts.find(x => x.id === id); if (!d) return null; const i = { type: 'tee', hex: '#8a8d94', pattern: 'plain', texture: 'jersey', photos: {}, colour: '', ...d.item, id, name: d.item.name || 'New' } as Item; return <a href="#add" className="flex min-h-16 items-center gap-3 rounded-lg border p-2 pr-3 text-sm no-underline hover:bg-muted/50"><span className="w-11 shrink-0"><Tile i={i} w={160} /></span><span className="min-w-0 flex-1 truncate">{i.name}<span className={'block text-[13px] ' + (d.state === 'failed' ? 'text-destructive' : 'text-muted-foreground')}>{d.state === 'working' ? d.step ?? 'Looking it up' : d.state === 'failed' ? d.error ?? 'Not found' : 'To review'}</span></span>{d.state === 'working' ? <Spinner /> : <Icon k="next" size={16} />}</a>; }
/** What was done, to what, and the way back. Undo works as long as the server remembers: ten minutes. */
function DoneCard({ d }: { d: ChatDone }) {
  const { s, byId, say } = useApp(), [busy, set] = useState(false), l = d.was ?? (d.ids ?? []).flatMap(x => byId(x) ?? []), can = !!d.undo && !d.undone && s.now - d.at < 10 * 6e4, name = d.title ?? l.map(i => i.name).join(', ');
  return <div className="flex min-h-14 items-center gap-3 rounded-lg border p-2 pl-3 text-sm">{l.length > 0 && <Strip items={l} row max={4} className="shrink-0" />}<span className="min-w-0 flex-1">{/* several pictures say more than their names in a row */}{(l.length < 2 || d.title) && <span className={'line-clamp-2' + (d.was || d.title ? d.undone ? '' : ' text-muted-foreground line-through' : '')}>{name}</span>}<span className={l.length < 2 || d.title ? 'block text-[13px] text-muted-foreground' : ''}>{d.undone ? 'Undone' : d.text}</span></span>{can && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={async () => { set(true); try { await undo(d.id); } catch (e) { say((e as Error).message, { bad: true }); } finally { set(false); } }}>Undo</Button>}</div>;
}
/** Nothing has happened yet: the person says with a tap which one it is. */
function AskCard({ a }: { a: ChatAsk }) {
  const { byId, say } = useApp(), [busy, set] = useState(false), go = async (g: number, x?: string) => { set(true); try { await pick(a.id, g, x); } catch (e) { say((e as Error).message, { bad: true }); } finally { set(false); } };
  if (a.state !== 'open') return null;
  return <div className="grid gap-4">{a.groups.map((g, j) => { const l = g.ids.flatMap(x => byId(x) ?? []); return g.chosen ? null : <div key={j} role="group" aria-label={g.words}>{a.groups.length > 1 && <p className="mb-2 text-[13px] text-muted-foreground">{up(g.words)}</p>}<div className="grid grid-cols-3 gap-x-2 gap-y-3 @xl:grid-cols-5">{l.map(i => <button type="button" key={i.id} disabled={busy} onClick={() => void go(j, i.id)} className="text-left outline-offset-2 hover:opacity-70 disabled:opacity-40"><Tile i={i} /><span className="mt-1.5 block truncate text-[13px]">{i.name}</span><span className="block truncate text-[13px] text-muted-foreground">{[i.colour, i.brand].filter(Boolean).join(', ')}</span></button>)}</div></div>; })}
    <div><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void go(0)}>None of these</Button></div></div>;
}
/** `isLast`: it belongs to the last message, so its buttons still answer something. */
export function Card({ p, isLast }: { p: Msg['parts'][number]; isLast: boolean }) {
  if (p.type === 'data-done') return <DoneCard d={p.data} />; if (p.type === 'data-ask') return <AskCard a={p.data} />; if (p.type !== 'data-card') return null; const c = p.data;
  if (c.kind === 'choices') return <ChoicesCard questions={c.questions} isOpen={isLast} />; if (c.kind === 'wash') return <WashCard ids={c.ids} />;
  return c.kind === 'trip' ? <TripCard id={c.id} /> : c.kind === 'plan' ? <PlanCard id={c.id} /> : c.kind === 'items' ? <ItemsCard ids={c.ids} /> : c.kind === 'looks' ? <LooksCard looks={c.looks} /> : <DraftCard id={c.id} />;
}
