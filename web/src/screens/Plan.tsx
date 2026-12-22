// What is coming up, in one list: events and trips, each with its outfit. A row opens to show and change the pieces. Making and changing them is a conversation (ui/chat), next to the list or over it.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Item, Occasion, Plan, Trip } from '../../../shared/types.ts';
import { DAY, HOUR, OCC, answer, asStyle, availFor, ctxOf, pieces, slot, upcoming, upper, weatherAt, type Outfit, type Planned, type Scored } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { date, daysTo, n, soon, statusText, time } from '../lib/words.ts';
import { Empty, Icon } from '../ui/kit.tsx';
import { Box, Swap } from '../ui/Pieces.tsx';
import { PiecePicker } from '../ui/PiecePicker.tsx';
import { DOTS, ROW, Strip, dueSoon, skyText, span, suitcase, tone, useLive, useNow, washBy } from '../ui/PlanBits.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/shadcn/accordion.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { openAssistant } from '../ui/chat/index.tsx';

const PLAIN = asStyle(null);
/** On a laptop the conversation stands next to the list. On anything narrower there is a box over it, which answers in its place. */
type Sheets = { title: string; o: Outfit; first?: Item; occ: Occasion; at: number; given?: Plan; save: (ids: string[]) => Promise<unknown> } | null;
interface Entry { key: string; at: number; title: string; quiet?: boolean; sub?: ReactNode; items: Item[]; href?: string; side?: ReactNode; body?: () => ReactNode }
const nine = (t: number, plus = 0) => { const d = new Date(t); d.setDate(d.getDate() + plus); return d.setHours(9, 0, 0, 0); };
const tripDay = (t: Trip, at: number) => Math.round((new Date(at).setHours(12, 0, 0, 0) - new Date(t.from).setHours(12, 0, 0, 0)) / DAY);

export function PlanScreen({ id }: { id: string }) {
  const { act } = useApp(), now = useNow(30000), s = useLive(now), st = s.settings, [sheet, setSheet] = useState<Sheets>(null), [open, setOpen] = useState(id), [turn, setTurn] = useState(0);
  const up = useMemo(() => upcoming(s, 14), [s]), trips = useMemo(() => s.trips.filter(t => t.state !== 'done' && (t.state === 'away' || t.from + t.days * DAY > now)), [s]), past = s.trips.filter(t => !trips.includes(t)).sort((a, b) => b.from - a.from), hidden = s.plans.filter(p => p.hidden && p.at > now - HOUR).sort((a, b) => a.at - b.at), later = s.plans.filter(p => !p.hidden && p.at >= s.now + 14 * DAY);
  // tomorrow always has something to wear, planned or not
  const morrow = nine(now, 1), bare = !up.some(p => daysTo(p.plan.at) === 1), awayT = trips.find(t => tripDay(t, morrow) >= 0 && tripDay(t, morrow) < t.days);
  const idle = useMemo(() => { if (!bare || awayT) return []; const taken = new Set(up.flatMap(p => p.pick && Math.abs(p.plan.at - morrow) < 6 * DAY ? [upper(p.pick.o)?.id] : [])), c = ctxOf(s, PLAIN, morrow), kept = new Set(up.flatMap(p => p.reserve)), avail = availFor(s, morrow), items = s.items.filter(i => !kept.has(i.id)); let a = answer(items, c, { n: 8, avail, ban: o => taken.has(upper(o)?.id) }); if (!a.ready.length) a = answer(s.items, c, { n: 8, avail }); return a.ready; }, [s, bare, morrow, awayT]);
  // #plan-<id> opens that row
  useEffect(() => { if (!id) return; setOpen(id); document.getElementById('plan-' + id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }, [id]);
  const url = (p: Plan) => '/api/plans/' + encodeURIComponent(p.id), patch = (p: Plan, b: Partial<Record<keyof Plan, unknown>>, text: string) => act('PATCH', url(p), b, text);
  const menu = (p: Plan) => { const cal = p.source === 'calendar'; return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={DOTS} aria-label={`More, ${p.title}`} title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className={ROW} onSelect={() => setTimeout(() => openAssistant({ about: p.id })) /* the menu gives the focus back first */}>Change</DropdownMenuItem><DropdownMenuItem className={ROW} variant="destructive" onSelect={() => act('DELETE', url(p), undefined, cal ? 'Hidden' : 'Deleted')}>{cal ? 'Hide' : 'Delete'}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>; };
  const better = new Set<string>(); // "better if washed" is said once, at the first plan it is for

  const rows: Entry[] = [...up.map(event), ...later.map((p): Entry => ({ key: p.id, at: p.at, title: p.title, items: [], side: menu(p) })), ...trips.map(tripRow), ...(bare && !(awayT && tripDay(awayT, morrow) === 0) ? tomorrow() : [])].sort((a, b) => a.at - b.at);
  return <div className="@container mx-auto max-w-[1440px] px-4 pt-5 pb-16 lg:px-8 lg:pt-8">
    <div className="mb-4 flex min-h-11 items-center justify-between gap-4"><h1 className="text-2xl font-medium">Plan</h1><Button onClick={() => openAssistant()}><Icon k="addplan" />Plan something</Button></div>
    <h2 className="sr-only">Upcoming</h2>
    {rows.length ? <ul className="divide-y border-y">{rows.map((r, j) => <Row key={r.key} r={r} same={j > 0 && new Date(rows[j - 1].at).toDateString() === new Date(r.at).toDateString()} open={open === r.key} toggle={() => setOpen(open === r.key ? '' : r.key)} />)}</ul> : <Empty title="No plans" />}
    {(hidden.length > 0 || past.length > 0) && <Accordion type="multiple" className="mt-12 border-t">
      {past.length > 0 && <More k="past" title="Past trips">{past.slice(0, 12).map(t => <li key={t.id}><a href={'#trip-' + t.id} className="flex min-h-11 items-center justify-between gap-4 py-2 no-underline"><span className="text-sm">{t.place}</span><span className="text-[13px] text-muted-foreground">{span(t.from, t.days)}</span></a></li>)}</More>}
      {hidden.length > 0 && <More k="hidden" title={<>Hidden<span className="mr-auto text-muted-foreground">{hidden.length}</span></>}>{hidden.map(p => <li key={p.id} className="flex items-center justify-between gap-4 py-2"><span className="text-sm">{p.title}<span className={tone(false)}>{date(p.at)} {time(p.at)}</span></span><Button variant="outline" size="sm" aria-label={`Show ${p.title}`} onClick={() => patch(p, { hidden: false }, 'Shown')}>Show</Button></li>)}</More>}
    </Accordion>}
    {sheet && <PiecePicker title={sheet.title} start={sheet.o} first={sheet.first && slot(sheet.first)} ctx={ctxOf(s, sheet.occ, Math.max(sheet.at, s.now), sheet.given)} avail={availFor(s, sheet.at, sheet.given?.id)} close={() => setSheet(null)} save={sheet.save} />}</div>;

  function event(p: Planned): Entry {
    const { plan, answer: a, pick, away } = p, mine = !!plan.ids?.length, must = !!a.wash && (mine || !a.ready.length), items = pick ? pieces(pick.o) : [], w = away && plan.temp === undefined && away.trip.temp !== undefined ? { temp: away.trip.temp, rain: !!away.trip.rain, known: true } : weatherAt(s, Math.max(plan.at, now), plan);
    const can = availFor(s, plan.at, plan.id), need = new Map(must ? a.wash!.need.map(i => [i.id, can(i).by ?? a.wash!.by]) : []), gone = new Set(mine ? items.filter(i => can(i).k === 'no').map(i => i.id) : []), first = must ? a.wash!.need.find(i => need.get(i.id) === a.wash!.by) ?? a.wash!.need[0] : null, red = must && dueSoon(a.wash!.by, now), miss = a.missing[0];
    const none = pick ? '' : miss ? { top: 'No tops', bottom: 'No trousers', shoes: 'No shoes' }[miss as 'top'] : a.soonest ? <span className={tone(true)}>Nothing clean</span> : 'No outfit';
    const sub = s.wearing?.planId === plan.id ? 'Wearing' : gone.size || p.clash ? <span className={tone(true)}>Not ready</span> : first ? <span className={tone(red)}>{washBy(first, a.wash!.by)}</span> : none;
    const offer = !must && !gone.size && !p.clash && !p.same && a.wash?.need.some(i => !better.has(i.id)) ? a.wash : null; offer?.need.forEach(i => better.add(i.id));
    const swap = (first?: Item) => setSheet({ title: plan.title, o: pick?.o ?? {}, first, occ: plan.occ, at: plan.at, given: plan, save: ids => patch(plan, { ids }, 'Saved') });
    const shuffle = !away && pick && (mine || !!p.same || a.ready.length > 1) ? () => patch(plan, mine ? { ids: null } : { skip: (plan.skip ?? 0) >= 50 ? 0 : (plan.skip ?? 0) + 1 }, 'Shuffled') : undefined;
    const packedFor = away && (away.trip.acts[away.day] ?? PLAIN);
    return { key: plan.id, at: plan.at, title: plan.title, sub, items, body: () => <>
      <Bar text={[!plan.title.toLowerCase().includes(OCC[plan.occ].label.toLowerCase()) && OCC[plan.occ].label, w.known && skyText(w), plan.place, away && `Packed for ${away.trip.place}`, p.same && `Same as ${p.same.title}`]} shuffle={shuffle} more={menu(plan)}>{must && a.wash!.need.every(i => i.status === 'basket') && <Button asChild variant="outline" size="sm"><a href="#laundry">Laundry</a></Button>}
        {away && packedFor !== plan.occ && <Button variant="outline" size="sm" onClick={() => dressFor(away, plan.occ)}>Pack for {OCC[plan.occ].label.toLowerCase()}</Button>}</Bar>
      {pick ? <Outfits items={items} swap={away ? undefined : swap} line={i => need.has(i.id) ? <span className={dueSoon(need.get(i.id)!, now) ? 'text-destructive' : ''}>{washBy(i, need.get(i.id)!)}</span> : p.clash?.item.id === i.id ? <span className="text-destructive">{p.clash.with.title ? `Worn for ${p.clash.with.title}` : 'Worn today'}</span> : gone.has(i.id) ? <span className="text-destructive">Not ready</span> : statusText(i, st)} />
        : <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => swap()}>Choose items</Button>{miss ? <Button asChild variant="outline" size="sm"><a href="#add"><Icon k="plus" />Add clothes</a></Button> : a.soonest && <Button asChild variant="outline" size="sm"><a href="#laundry">Laundry</a></Button>}</div>}
      {offer && <div className="mt-6 -mb-5 flex items-center gap-4 border-t pt-3"><Strip items={offer.need} max={3} /><p className="flex-1 text-sm">{offer.need.map(i => i.name).join(', ')}<span className={tone(false)}>Better match, wash by {soon(offer.by)}</span></p><Button variant="outline" size="sm" aria-label={`Use ${offer.need.map(i => i.name).join(', ')}`} onClick={() => patch(plan, { ids: offer.outfit.ids }, 'Saved')}>Use</Button></div>}
      {p.gave && !offer && !must && !gone.size && !p.clash && <p className="mt-4 text-[13px] text-muted-foreground">{p.gave.item.name} is for {p.gave.to.title}</p>}</> };
  }
  function dressFor({ trip, day }: { trip: Trip; day: number }, occ: Occasion) { const acts = Array.from({ length: trip.days }, (_, j) => trip.acts[j] ?? PLAIN), swaps = { ...trip.swaps }; acts[day] = occ; delete swaps[day]; return act('PATCH', '/api/trips/' + encodeURIComponent(trip.id), { acts, swaps: Object.keys(swaps).length ? swaps : null }, 'Saved'); }
  function tripRow(t: Trip): Entry {
    const c = suitcase(s, t), away = t.state === 'away', wash = c.loads[0];
    return { key: t.id, at: away ? now : t.from, title: t.place, items: c.items, href: '#trip-' + t.id, sub: away ? `Until ${date(t.from + (t.days - 1) * DAY)}` : wash ? <span className={tone(dueSoon(wash.by, now))}>{washBy(wash.w.items[0], wash.by)}</span> : c.done === c.total ? 'Packed' : c.done ? `${c.done} of ${c.total} packed` : n(t.days, 'day') };
  }
  function tomorrow(): Entry[] {
    if (awayT) { const d = suitcase(s, awayT).k.days[tripDay(awayT, morrow)]; return [{ key: 'tomorrow', at: morrow, title: awayT.place, sub: `Day ${d.d + 1}`, items: d.outfit ? pieces(d.outfit.o) : [], href: '#trip-' + awayT.id }]; }
    const x: Scored | undefined = idle[turn % Math.max(1, idle.length)]; if (!x) return [];
    const w = weatherAt(s, morrow), pin = (ids: string[]) => act('POST', '/api/plans', { title: OCC[PLAIN].label, occ: PLAIN, at: morrow, ids }, 'Planned'), items = pieces(x.o);
    return [{ key: 'tomorrow', at: morrow, title: 'No plans', quiet: true, items, body: () => <><Bar text={[OCC[PLAIN].label, w.known && skyText(w)]} shuffle={idle.length > 1 ? () => setTurn(turn + 1) : undefined}><Button size="sm" onClick={() => pin(x.ids)}><Icon k="plan" />Plan</Button></Bar><Outfits items={items} swap={first => setSheet({ title: 'Tomorrow', o: x.o, first, occ: PLAIN, at: morrow, save: pin })} line={i => statusText(i, st)} /></> }];
  }
}
const More = ({ k, title, children }: { k: string; title: ReactNode; children: ReactNode }) => <AccordionItem value={k} className="border-b!"><AccordionTrigger className="items-center py-4 font-normal hover:no-underline">{title}</AccordionTrigger><AccordionContent><ul className="divide-y border-t">{children}</ul></AccordionContent></AccordionItem>;

/** One line: when, what, what it needs, what to wear. */
function Row({ r, same, open, toggle }: { r: Entry; same: boolean; open: boolean; toggle: () => void }) {
  const c = 'grid min-h-14 flex-1 grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-3 text-left no-underline sm:grid-cols-[112px_minmax(0,1fr)_auto_20px]', now = r.at <= Date.now() && !!r.href;
  const inner = <><span className="self-center text-[13px] text-muted-foreground max-sm:self-start">{!same && <span className="block">{now ? 'Today' : date(r.at)}</span>}{!r.quiet && !now && <span className="block">{time(r.at)}</span>}</span><span className={'text-sm max-sm:self-start' + (r.quiet ? ' text-muted-foreground' : '')}>{r.title}{r.sub && (typeof r.sub === 'string' ? <span className={tone(false)}>{r.sub}</span> : r.sub)}</span>{!open && r.items.length > 0 && <Strip items={r.items} max={5} row className="max-sm:order-last max-sm:col-span-2 max-sm:col-start-2" />}{(r.body || r.href) && <span className="col-start-3 grid w-5 justify-items-end max-sm:row-start-1 max-sm:self-start sm:col-start-4"><span className={open ? 'rotate-180' : ''}><Icon k={r.href ? 'next' : 'chevron'} size={16} /></span></span>}</>;
  return <li id={'plan-' + r.key} className="scroll-mt-20">{r.href ? <a href={r.href} className={c}>{inner}</a> : r.body ? <button type="button" aria-expanded={open} onClick={toggle} className={c + ' w-full'}>{inner}</button> : <div className="flex items-center"><div className={c}>{inner}</div>{r.side}</div>}{open && r.body && <div className="pb-8">{r.body()}</div>}</li>;
}
const Bar = ({ text, shuffle, more, children }: { text: (string | false | null | undefined)[]; shuffle?: () => void; more?: ReactNode; children?: ReactNode }) => <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2"><p className="text-[13px] text-muted-foreground">{text.filter(Boolean).join(' · ')}</p><div className="ml-auto flex items-center gap-2">{children}{shuffle && <Button variant="outline" size="icon" aria-label="Shuffle" title="Shuffle" onClick={shuffle}><Icon k="shuffle" size={18} /></Button>}{more}</div></div>;
const Outfits = ({ items, line, swap }: { items: Item[]; line: (i: Item) => ReactNode; swap?: (i: Item) => void }) => <div className="grid grid-cols-2 gap-x-2 gap-y-7 @lg:grid-cols-3 @3xl:grid-cols-4 @5xl:grid-cols-5">{items.map(i => <Box key={i.id} i={i} line={line(i)} corner={swap && <Swap i={i} open={() => swap(i)} />} />)}</div>;
