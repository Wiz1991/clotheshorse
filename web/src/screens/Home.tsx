// Today: what is on, which is the clothes for at home unless somebody went out, and in the same place what to put on for going out.
import { useEffect, useMemo, useState } from 'react';
import type { Item, Outing, Slot } from '../../../shared/types.ts';
import { DAY, OCC, cap, dryText, pieces, slot, wday, type Outfit } from '../../../shared/logic.ts';
import { dryOf } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { date, n, time } from '../lib/words.ts';
import { Icon } from '../ui/kit.tsx';
import { NoWeather, WeatherNow } from '../ui/WeatherBits.tsx';
import { Box, Boxes, Controls, Head, Page, Swap, Thumbs } from '../ui/Pieces.tsx';
import { SwapSheet } from '../ui/OutfitPanel.tsx';
import { DOTS, Deadline, LoadLines, startIcon, startWord } from '../ui/PlanBits.tsx';
import { HomeStage, OutfitStage, StyleTabs, onNow, picked, show, tabsOf } from '../ui/Stage.tsx';
import { LoadSheet } from '../ui/WashBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { done, dues, loadsOf, pileOf, runsOf, startLoad, useSuggestion } from '../ui/suggest.ts';

export function Home({ id }: { id: string }) {
  const { s, act } = useApp(), g = useSuggestion(s), [all, setAll] = useState(false);
  // #today-home is the "I'm home" shortcut on the app's icon
  useEffect(() => { if (id === 'home') { act('POST', s.wearing ? '/api/return' : '/api/home', {}, 'At home'); location.replace('#today'); } }, [id]);
  const day = useMemo(() => s.day.filter(o => wday(o.at) === wday(s.now)), [s]), on = day.findLast(o => !o.end && !o.home), left = day.filter(o => o.end && !o.home && o.ids.some(x => !o.did[x])).reverse(), done = day.filter(o => o.end && !o.home && !left.includes(o));
  // a piece that went straight into the next outfit is handled there
  const later = (o: Outing) => new Set(day.filter(x => x.at > o.at).flatMap(x => x.ids)), rest = (o: Outing) => o.ids.filter(x => !later(o).has(x)), worn = useMemo(() => pileOf(s), [s]);
  if (!s.items.length) return <Page><div className="grid justify-items-center gap-4 py-24"><h1 className="text-base font-medium">No clothes yet</h1><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button></div></Page>;
  return <Page>
    <div className="mb-2 flex min-h-11 items-center"><h1 className="text-2xl font-medium">Today</h1></div>
    {s.forecast ? <WeatherNow f={s.forecast} now={s.now} /> : !s.settings.place && <NoWeather />}
    <div className="grid gap-12">
      <Now g={g} on={on} ids={on ? rest(on) : []} />
      {left.map(o => <Worn key={o.id} o={o} ids={rest(o)} g={g} />)}
      {done.length > 0 && <Earlier l={done} g={g} />}
      <Wash g={g} />
      {worn.length > 0 && <section><Head title="Worn" note={worn.length} /><Boxes row five first={!all}>{worn.slice(0, all ? 99 : 6).map(i => <Box key={i.id} i={i} row line={i.colour}><Controls i={i} only={['basket', 'washing']} /></Box>)}</Boxes>{worn.length > 5 && !all && <Button variant="outline" size="sm" className={'mt-5' + (worn.length === 6 ? ' sm:max-lg:hidden' : '')} onClick={() => setAll(true)}>Show all</Button>}</section>}
      <Soon g={g} />
    </div>
  </Page>;
}

/** What is on, and what could be: one place for all of it. */
function Now({ g, on, ids }: { g: G; on?: Outing; ids: string[] }) {
  const { s, act } = useApp(), c = g.c, l = tabsOf(s, g, on), at = picked(s, g, l, on), now = onNow(s, on), back = async () => { if (await act('POST', on ? '/api/return' : '/api/home', {}, 'At home')) done(c); };
  const wear = async (ids: string[]) => { if (await act('POST', '/api/wear', { ids, occ: g.ctx.occ, ...(g.planned && { planId: g.planned.plan.id }) }, 'Wearing')) done(c); };
  return <section aria-label="What to wear"><StyleTabs l={l} at={at.key} now={now} pick={t => show(s, t, on)} />
    <div key={at.key} className="mt-5 animate-in duration-200 fade-in">{at.key === now ? on ? <Worn o={on} ids={ids} g={g} back={back} /> : <HomeStage /> : at.key === 'home' ? <HomeStage out={back} /> : <OutfitStage g={g} wear={wear} />}</div></section>;
}

/** One outfit of today with its pieces. */
type G = ReturnType<typeof useSuggestion>;
function Worn({ o, ids, g, back }: { o: Outing; ids: string[]; g: G; /** it is on now */ back?: () => void }) {
  const { s, act, byId } = useApp(), [slotOpen, setSlot] = useState<Slot | null>(null), items = o.ids.map(byId).filter((i): i is Item => !!i), on = !o.end, shown = items.filter(i => ids.includes(i.id));
  const plan = o.planId ? s.plans.find(p => p.id === o.planId) : undefined, fit: Outfit = Object.fromEntries(items.map(i => [slot(i), i]));
  const change = (id: string | null) => { const ids = pieces({ ...fit, [slotOpen!]: id ? byId(id) : undefined }).map(i => i.id); act('POST', '/api/wear', { ids, occ: o.occ, change: true, ...(o.planId && { planId: o.planId }) }, 'Changed'); };
  return <section><Head title={back ? 'Wearing' : plan?.title ?? OCC[o.occ].label} note={o.end ? `${time(o.at)} – ${time(o.end)}` : `since ${time(o.at)}`}>
    {back ? <Button onClick={back}><Icon k="house" />Back home</Button> : shown.some(i => !o.did[i.id]) && <Button variant="outline" size="sm" onClick={() => act('POST', '/api/return', { outing: o.id }, 'Put away')}><Icon k="ok" />Put away</Button>}
    {on && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={DOTS} aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={() => act('POST', '/api/wear/cancel', undefined, 'Cancelled')}>Not wearing this</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}</Head>
    <Boxes row>{shown.map(i => <Box key={i.id} i={i} row faded={!!o.did[i.id]} line={o.did[i.id] ? undefined : i.colour} corner={on && !o.did[i.id] && <Swap i={i} open={() => setSlot(slot(i))} />}><Controls i={i} did={o.did[i.id]} outing={o.id} /></Box>)}</Boxes>
    {slotOpen && <SwapSheet k={slotOpen} o={fit} ctx={{ ...g.ctx, occ: o.occ, at: undefined }} items={g.items} close={() => setSlot(null)} set={change} />}
  </section>;
}

/** Outfits that are dealt with: one line each, open to change something. */
function Earlier({ l, g }: { l: Outing[]; g: G }) {
  const { byId } = useApp(), [open, set] = useState('');
  return <section><Head title="Earlier" /><ul className="divide-y border-y">{l.map(o => <li key={o.id}><button type="button" aria-expanded={open === o.id} onClick={() => set(open === o.id ? '' : o.id)} className="flex w-full items-center gap-4 py-3 text-left"><span className="w-20 shrink-0 text-[13px] sm:w-28 text-muted-foreground">{time(o.at)}</span><span className={BESIDE}><span className="flex-1 text-sm">{OCC[o.occ].label}</span><Thumbs items={o.ids.map(byId).filter((i): i is Item => !!i)} /></span><Icon k={open === o.id ? 'minus' : 'plus'} size={16} /></button>{open === o.id && <div className="pb-6"><Worn o={o} ids={o.ids} g={g} /></div>}</li>)}</ul></section>;
}
/** Words with small pictures at the end of the row. A phone has no room for both, so there the pictures go below the words. */
const BESIDE = 'flex min-w-0 flex-1 gap-x-4 gap-y-2 max-sm:flex-col sm:items-center';
const low = (t: string) => t[0].toLowerCase() + t.slice(1);
/** The basket by load, soonest deadline first, each with what to select and one button. */
function Wash({ g }: { g: G }) {
  const { s, act } = useApp(), due = useMemo(() => dues(s, g.up, 3 * DAY), [s, g.up]), loads = useMemo(() => loadsOf(s, due), [s, due]), runs = useMemo(() => runsOf(s), [s]), n = loads.reduce((a, l) => a + l.w.items.length, 0), [open, setOpen] = useState<string | null>(null), load = loads.find(l => l.w.id === open)?.w;
  if (!loads.length && !runs.length) return null;
  // on a phone the words get the whole width and the button stands beside the pictures
  const row = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-3 max-sm:items-end sm:flex', words = 'min-w-0 flex-1 text-sm max-sm:col-span-2';
  return <section><Head title={<a href="#laundry" className="hit no-underline hover:underline">Laundry</a>} note={n || undefined} /><ul className="divide-y border-y">
    {loads.map(({ w, due }) => <li key={w.id} className={row}><button type="button" className={words + ' group min-h-11 text-left'} onClick={() => setOpen(w.id)}><span className="flex items-center gap-1 font-medium underline-offset-4 group-hover:underline">{w.name}<Icon k="next" size={16} /></span><LoadLines w={w} /><Deadline w={w} by={due?.by} why={due?.for} /></button><Thumbs items={w.items} /><Button variant="outline" size="sm" aria-label={`${startWord(w.k)}, ${w.name}`} onClick={() => startLoad(act, w)}><Icon k={startIcon(w.k)} />{startWord(w.k)}</Button></li>)}
    {runs.map(r => <li key={r.id} className={row}><p className={words}><span className="font-medium">{r.name}</span><span className="block">{r.k === 'washing' ? 'Washing' : 'Drying'}, {low(dryText(r.items, s.now, s.settings))}</span><span className="flex flex-wrap gap-x-3 text-[13px] text-muted-foreground">{dryOf(r.w, r.k === 'drying').map(t => <span key={t}>{t}</span>)}</span></p><Thumbs items={r.items} /><Button variant="outline" size="sm" aria-label={`Clean, ${r.name}`} onClick={() => act('POST', '/api/laundry/dry', { ids: r.items.map(i => i.id) }, 'Clean')}><Icon k="clean" />Clean</Button></li>)}
  </ul>{load && <LoadSheet key={load.id} load={load} due={due} close={() => setOpen(null)} />}</section>;
}


function Soon({ g }: { g: G }) {
  const { s } = useApp(), next = g.up.filter(p => p.plan.at > s.now && p.plan.at < s.now + 8 * DAY).slice(0, 4), trip = s.trips.filter(t => (t.state ?? 'planned') === 'planned' && t.from > s.now && t.from < s.now + 10 * DAY).sort((a, b) => a.from - b.from)[0];
  if (!next.length && !trip) return null;
  return <section><Head title="Plans"><Button asChild variant="link" size="sm" className="hit-x px-0"><a href="#plan">All</a></Button></Head><ul className="divide-y border-y">
    {next.map(p => <li key={p.plan.id}><a href="#plan" className="flex items-center gap-4 py-3 no-underline"><span className="w-20 shrink-0 text-[13px] sm:w-28 text-muted-foreground">{date(p.plan.at)}<br />{time(p.plan.at)}</span><span className={BESIDE}><span className="flex-1 text-sm [overflow-wrap:anywhere]">{cap(p.plan.title)}</span>{p.pick && <Thumbs items={pieces(p.pick.o).slice(0, 4)} />}</span></a></li>)}
    {trip && <li><a href={'#trip-' + trip.id} className="flex items-center gap-4 py-3 no-underline"><span className="w-20 shrink-0 text-[13px] sm:w-28 text-muted-foreground">{date(trip.from)}<br />{n(trip.days, 'day')}</span><span className="flex-1 text-sm">{trip.place}</span><Icon k="next" size={18} /></a></li>}
  </ul></section>;
}
