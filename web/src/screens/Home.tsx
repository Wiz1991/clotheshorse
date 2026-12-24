// Today: what is on, which is the clothes for at home unless somebody went out, and in the same place what to put on for going out. Below it one load and one plan: the rest is on Laundry and Plan.
import { useEffect, useMemo, useState } from 'react';
import type { Item, Outing, Slot } from '../../../shared/types.ts';
import { OCC, cap, dryText, pieces, slot, wday, type Outfit } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { date, n, time } from '../lib/words.ts';
import { BackHome, toPutAway } from '../ui/BackHome.tsx';
import { Icon } from '../ui/kit.tsx';
import { NoWeather, WeatherNow } from '../ui/WeatherBits.tsx';
import { Box, Head, Page, Swap, Thumbs, stateText } from '../ui/Pieces.tsx';
import { SwapSheet } from '../ui/OutfitPanel.tsx';
import { DOTS, Deadline, LoadLines, startIcon, startWord } from '../ui/PlanBits.tsx';
import { GRID, HomeStage, OutfitStage, StyleTabs, onNow, picked, show, tabsOf } from '../ui/Stage.tsx';
import { LoadSheet } from '../ui/WashBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { done, dues, loadsOf, runsOf, startLoad, useSuggestion } from '../ui/suggest.ts';

export function Home({ id }: { id: string }) {
  const { s, act } = useApp(), g = useSuggestion(s), [away, putAway] = useState<string | null>(null);
  // #today-home is the "I'm home" shortcut on the app's icon
  useEffect(() => { if (id === 'home') { act('POST', s.wearing ? '/api/return' : '/api/home', {}, 'At home'); location.replace('#today'); } }, [id]);
  // changed for another outfit outside: the first one waits for one tap, or for the night
  const day = useMemo(() => s.day.filter(o => wday(o.at) === wday(s.now)), [s]), on = day.findLast(o => !o.end && !o.home), left = day.filter(o => o.end && !o.home && toPutAway(o, s.day).length).reverse(), sheet = day.find(o => o.id === away);
  if (!s.items.length) return <Page><div className="grid justify-items-center gap-4 py-24"><h1 className="text-base font-medium">No clothes yet</h1><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button></div></Page>;
  return <Page>
    <div className="mb-2 flex min-h-11 items-center"><h1 className="text-2xl font-medium">Today</h1></div>
    {s.forecast ? <WeatherNow f={s.forecast} now={s.now} /> : !s.settings.place && <NoWeather />}
    <div className="grid gap-8">
      <Now g={g} on={on} back={() => putAway(on!.id)} />
      <ul className="divide-y border-y empty:hidden" aria-label="Next">
        {left.map(o => <Left key={o.id} o={o} open={() => putAway(o.id)} />)}
        <Wash g={g} /><Soon g={g} />
      </ul>
    </div>
    {sheet && <BackHome key={sheet.id} o={sheet} close={() => putAway(null)} done={() => done(g.c)} />}
  </Page>;
}

type G = ReturnType<typeof useSuggestion>;
/** What is on, and what could be: one place for all of it. */
function Now({ g, on, back }: { g: G; on?: Outing; back: () => void }) {
  const { s, act } = useApp(), c = g.c, l = tabsOf(s, g, on), at = picked(s, g, l, on), now = onNow(s, on);
  const wear = async (ids: string[]) => { if (await act('POST', '/api/wear', { ids, occ: g.ctx.occ, ...(g.planned && { planId: g.planned.plan.id }) }, 'Wearing')) done(c); };
  return <section aria-label="What to wear"><StyleTabs l={l} at={at.key} now={now} pick={t => show(s, t, on)} />
    <div key={at.key} className="mt-5 animate-in duration-200 fade-in">{at.key === now ? on ? <Outside o={on} g={g} back={back} /> : <HomeStage /> : at.key === 'home' ? <HomeStage out={on && back} /> : <OutfitStage g={g} wear={wear} />}</div></section>;
}
/** The outfit somebody went out in. Where its pieces go is asked once, with Back home. */
function Outside({ o, g, back }: { o: Outing; g: G; back: () => void }) {
  const { s, act, byId } = useApp(), [slotOpen, setSlot] = useState<Slot | null>(null), items = o.ids.map(byId).filter((i): i is Item => !!i), plan = o.planId ? s.plans.find(p => p.id === o.planId) : undefined, fit: Outfit = Object.fromEntries(items.map(i => [slot(i), i]));
  const change = (id: string | null) => { const ids = pieces({ ...fit, [slotOpen!]: id ? byId(id) : undefined }).map(i => i.id); act('POST', '/api/wear', { ids, occ: o.occ, change: true, ...(o.planId && { planId: o.planId }) }, 'Changed'); };
  return <section><Head title={plan?.title ?? OCC[o.occ].label} note={`since ${time(o.at)}`}><Button onClick={back}><Icon k="house" />Back home</Button>
    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={DOTS} aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={() => act('POST', '/api/wear/cancel', undefined, 'Cancelled')}>Not wearing this</DropdownMenuItem></DropdownMenuContent></DropdownMenu></Head>
    <div className={GRID}>{items.map(i => <Box key={i.id} i={i} faded={!!o.did[i.id]} line={o.did[i.id] ? stateText(i, s) : i.colour} corner={!o.did[i.id] && <Swap i={i} open={() => setSlot(slot(i))} />} />)}</div>
    {slotOpen && <SwapSheet k={slotOpen} o={fit} ctx={{ ...g.ctx, occ: o.occ, at: undefined }} items={g.items} close={() => setSlot(null)} set={change} />}
  </section>;
}

/** Words, small pictures, one button. On a phone the words get the whole width and the button stands beside the pictures. */
const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-3 max-sm:items-end sm:flex', WORDS = 'min-w-0 flex-1 text-sm max-sm:col-span-2';
function Left({ o, open }: { o: Outing; open: () => void }) { const { s, byId } = useApp(); return <li className={ROW}><p className={WORDS}><span className="font-medium">{OCC[o.occ].label}</span><span className="block text-[13px] text-muted-foreground">{time(o.at)} – {time(o.end!)}</span></p><Thumbs items={toPutAway(o, s.day).map(byId).filter((i): i is Item => !!i)} /><Button variant="outline" size="sm" onClick={open}><Icon k="ok" />Put away</Button></li>; }

const low = (t: string) => t[0].toLowerCase() + t.slice(1);
/** The load that something needs soonest. Without one, what is in the machine or drying. Everything else is on Laundry. */
function Wash({ g }: { g: G }) {
  const { s, act } = useApp(), due = useMemo(() => dues(s, g.up), [s, g.up]), first = useMemo(() => loadsOf(s, due).find(l => l.due), [s, due]), run = useMemo(() => runsOf(s)[0], [s]), [open, setOpen] = useState(false);
  if (first) { const { w, due: d } = first; return <li className={ROW}><button type="button" className={WORDS + ' group min-h-11 text-left'} onClick={() => setOpen(true)}><span className="flex items-center gap-1 font-medium underline-offset-4 group-hover:underline">{w.name}<Icon k="next" size={16} /></span><LoadLines w={w} /><Deadline w={w} by={d!.by} why={d!.for} /></button><Thumbs items={w.items} /><Button variant="outline" size="sm" aria-label={`${startWord(w.k)}, ${w.name}`} onClick={() => startLoad(act, w)}><Icon k={startIcon(w.k)} />{startWord(w.k)}</Button>{open && <LoadSheet key={w.id} load={w} due={due} close={() => setOpen(false)} />}</li>; }
  if (!run) return null;
  return <li className={ROW}><a href="#laundry" className={WORDS + ' group no-underline'}><span className="font-medium underline-offset-4 group-hover:underline">{run.name}</span><span className="block">{run.k === 'washing' ? 'Washing' : 'Drying'}, {low(dryText(run.items, s.now, s.settings))}</span></a><Thumbs items={run.items} /><Button variant="outline" size="sm" aria-label={`Clean, ${run.name}`} onClick={() => act('POST', '/api/laundry/dry', { ids: run.items.map(i => i.id) }, 'Clean')}><Icon k="clean" />Clean</Button></li>;
}
/** The next plan or trip, whichever comes first. */
function Soon({ g }: { g: G }) {
  const { s } = useApp(), next = g.up.filter(p => p.plan.at > s.now).sort((a, b) => a.plan.at - b.plan.at)[0], trip = s.trips.filter(t => (t.state ?? 'planned') === 'planned' && t.from > s.now).sort((a, b) => a.from - b.from)[0];
  if (!next && !trip) return null; const plan = next && (!trip || next.plan.at <= trip.from);
  return <li><a href={plan ? '#plan' : '#trip-' + trip.id} className={ROW + ' no-underline'}><span className={WORDS}><span className="block font-medium [overflow-wrap:anywhere]">{plan ? cap(next.plan.title) : trip.place}</span><span className="block text-[13px] text-muted-foreground">{plan ? `${date(next.plan.at)}, ${time(next.plan.at)}` : `${date(trip.from)}, ${n(trip.days, 'day')}`}</span></span>{plan && next.pick && <Thumbs items={pieces(next.pick.o)} />}<Icon k="next" size={18} /></a></li>;
}
