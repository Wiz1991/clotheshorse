// Today: what is on, which is the clothes for at home unless somebody went out, and in the same place what to put on for going out. One load and one plan beside it: the rest is on Laundry and Plan.
// On a laptop the clothes stand on the left, and on the right what can be done with them. On a phone the buttons stay above the tabs.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Item, Outing, Slot } from '../../../shared/types.ts';
import { OCC, cap, dryText, dryWhen, forYou, outfitName, pieces, slot, styling, wday, type Outfit } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { tryOn } from '../lib/route.ts';
import { useWide } from '../lib/wide.ts';
import { able, date, n, statusText, time, wornNote } from '../lib/words.ts';
import { BackHome, toPutAway } from '../ui/BackHome.tsx';
import { Icon, InPlace } from '../ui/kit.tsx';
import { NoWeather, WeatherNow } from '../ui/WeatherBits.tsx';
import { Page, Thumbs, stateText } from '../ui/Pieces.tsx';
import { HomePick, HomeSheet, SwapSheet } from '../ui/OutfitPanel.tsx';
import { SaveOutfit } from '../ui/LookPanel.tsx';
import { DOTS, Deadline, LoadLines, startIcon, startWord } from '../ui/PlanBits.tsx';
import { Fit, More, Say, StyleTabs, Tile, onNow, picked, show, tabsOf } from '../ui/Stage.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { passOver, another, atHome, done, dues, loadsOf, runsOf, startLoad, swap, useSuggestion, whyNothing } from '../ui/suggest.ts';

/** What stands in the second column instead of the wash and the plan, or over the page on a phone. */
type Open = { k: 'swap'; slot: Slot } | { k: 'pick'; i?: Item } | { k: 'back'; id: string } | { k: 'home' } | null;
export function Home({ id }: { id: string }) {
  const { s, act, say, byId } = useApp(), g = useSuggestion(s), wide = useWide(), [open, setOpen] = useState<Open>(null), close = () => setOpen(null);
  // #today-home is the "I'm home" shortcut on the app's icon
  useEffect(() => { if (id === 'home') { act('POST', s.wearing ? '/api/return' : '/api/home', {}, 'At home'); location.replace('#today'); } }, [id]);
  // changed for another outfit outside: the first one waits for one tap, or for the night
  const day = useMemo(() => s.day.filter(o => wday(o.at) === wday(s.now)), [s]), on = day.findLast(o => !o.end && !o.home), left = day.filter(o => o.end && !o.home && toPutAway(o, s.day).length).reverse(), sheet = open?.k === 'back' ? day.find(o => o.id === open.id) : undefined;
  const l = tabsOf(s, g, on), at = picked(s, g, l, on), now = onNow(s, on), inside = atHome(s);
  // one of three: what somebody went out in, the clothes for at home, or an outfit to put on
  const worn = !!on && at.key === now, home = !worn && at.key === 'home', o = worn || home ? null : g.o, out = worn ? on!.ids.map(byId).filter((i): i is Item => !!i) : [], fit: Outfit = Object.fromEntries(out.map(i => [slot(i), i]));
  if (!s.items.length) return <NoClothes />;
  const wear = async () => { const c = g.c; if (await act('POST', '/api/wear', { ids: pieces(o!).map(i => i.id), occ: g.ctx.occ, ...(g.planned && { planId: g.planned.plan.id }) }, 'Wearing')) { close(); done(c); } };
  const change = (id: string | null) => act('POST', '/api/wear', { ids: pieces({ ...fit, [(open as { slot: Slot }).slot]: id ? byId(id) : undefined }).map(i => i.id), occ: on!.occ, change: true, ...(on!.planId && { planId: on!.planId }) }, 'Changed');
  const swapping = (i: Item) => open?.k === 'swap' ? open.slot === slot(i) : open?.k === 'pick' && open.i?.id === i.id, toSwap = (i: Item) => () => setOpen({ k: 'swap', slot: slot(i) });

  const clothes = worn ? <Fit>{out.map((i, k) => <Tile key={i.id} i={i} n={out.length} k={k} faded={!!on!.did[i.id]} note={on!.did[i.id] ? stateText(i, s) : wornNote(i, s)} on={swapping(i)} open={on!.did[i.id] ? undefined : toSwap(i)} />)}</Fit>
    : home ? inside.items.length ? <Fit>{inside.items.map((i, k) => { const off = !on && (!inside.on?.ids.includes(i.id) || !!inside.on.did[i.id]); return <Tile key={i.id} i={i} n={inside.items.length} k={k} faded={off} note={off ? stateText(i, s) : wornNote(i, s)} on={swapping(i)} open={() => setOpen({ k: 'pick', i })} />; })}<More open={() => setOpen({ k: 'pick' })} /></Fit>
      : <Say text="What do you wear at home?"><Button size="sm" onClick={() => setOpen({ k: 'home' })}><Icon k="wardrobe" />Choose</Button></Say>
    : o ? <div role="region" aria-label={outfitName(o)}><Fit>{pieces(o).map((i, k, l) => <Tile key={i.id} i={i} n={l.length} k={k} faded={g.needs.includes(i)} note={g.needs.includes(i) ? statusText(i, s.settings) : wornNote(i, s)} on={swapping(i)} open={toSwap(i)} />)}</Fit><Tips l={[forYou(o, g.ctx), styling(o, g.ctx)[0]]} /></div> : <None g={g} />;
  const buttons = on && (worn || home) ? <><Button className="flex-1" onClick={() => setOpen({ k: 'back', id: on.id })}><Icon k="house" />Back home</Button>{worn && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={DOTS} aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => { close(); act('POST', '/api/wear/cancel', undefined, 'Cancelled'); }}>Not wearing this</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}</>
    : o ? <><Button variant="outline" className="flex-1" onClick={() => { close(); passOver(o); const none = another(g); if (none) say(none); }}><Icon k="refresh" />Different outfit</Button><Button className="flex-1" onClick={wear}><Icon k="ok" />Wear this</Button></> : null;
  const shown = worn ? out : o ? pieces(o) : [], trying = shown.length > 0 && <div className="flex gap-2 *:flex-1">{able(s, 'tryon') && <Button asChild variant="outline"><a href={tryOn(shown)}><Icon k="person" size={18} />Try on</a></Button>}<SaveOutfit key={shown.map(i => i.id).join()} items={shown} /></div>;
  const panel = sheet ? <BackHome key={sheet.id} o={sheet} close={close} done={() => done(g.c)} />
    : open?.k === 'swap' && (worn || o) ? <SwapSheet key={open.slot} k={open.slot} o={worn ? fit : o!} ctx={worn ? { ...g.ctx, occ: on!.occ, at: undefined } : g.ctx} items={g.items} kept={worn ? undefined : g.kept} close={close} set={worn ? change : x => swap(g, open.slot, x)} />
    : open?.k === 'pick' && home ? <HomePick key={open.i?.id} now={open.i} close={close} /> : null;
  const next = <ul className={'divide-y border-b empty:hidden' + (wide ? '' : ' border-t')} aria-label="Next">{left.map(o => <Left key={o.id} o={o} open={() => setOpen({ k: 'back', id: o.id })} />)}<Wash g={g} /><Soon g={g} /></ul>, weather = s.forecast ? wide && <WeatherNow f={s.forecast} now={s.now} /> /* else it is in the bar at the top */ : !s.settings.place && <NoWeather />;
  const stage = <section aria-label="What to wear" className="min-w-0"><StyleTabs l={l} at={at.key} now={now} pick={t => { close(); show(s, t, on); }} /><div key={at.key} className="mt-3 animate-in duration-200 fade-in lg:mt-4">{clothes}</div></section>;
  return <div className="mx-auto max-w-[1440px] px-4 pt-3 pb-3 lg:px-8 lg:pt-5 lg:pb-16"><h1 className="sr-only">Today</h1>
    {wide ? <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-10">{stage}<div className="grid gap-4">{panel ? <InPlace value={true}>{panel}</InPlace> : <>{buttons && <div className="flex gap-2">{buttons}</div>}{trying}<div>{weather}{next}</div></>}</div></div>
      : <><div className="mb-4 empty:hidden">{weather}</div>{stage}{trying && <div className="mt-4 grid">{trying}</div>}<div className="mt-6">{next}</div>{buttons && <div id="dock" className="sticky bottom-[calc(54px+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-6 flex gap-2 border-t bg-background px-4 py-2.5 lg:bottom-0">{buttons}</div>}{panel}</>}
    {open?.k === 'home' && <HomeSheet close={close} />}
  </div>;
}
function NoClothes() {
  const { s, act } = useApp();
  const wide = useWide();
  return <Page><div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
    <div className="grid justify-items-center gap-4 pt-[18vh]"><h1 className="text-base font-medium">No clothes yet</h1><div className="flex flex-wrap justify-center gap-2"><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button><Button variant="outline" onClick={() => act('POST', '/api/sample', undefined, 'Sample added')}><Icon k="wardrobe" size={18} />Sample wardrobe</Button></div></div>
    {wide && s.forecast && <div><WeatherNow f={s.forecast} now={s.now} /></div>}</div></Page>;
}
type G = ReturnType<typeof useSuggestion>;
const Tips = ({ l }: { l: (string | undefined)[] }) => { const t = l.filter(x => !!x); return t.length ? <div className="mt-3 grid gap-1 text-sm text-muted-foreground">{t.map(x => <p key={x}>{x}</p>)}</div> : null; };
function None({ g }: { g: G }) { const { s } = useApp(), none = whyNothing(s, g, t => dryWhen(t, s.now)); return <Say text={none.title}>{none.start?.length ? <Button asChild size="sm"><a href="#laundry"><Icon k="basket" />Laundry</a></Button> : none.link && <Button asChild variant="outline" size="sm"><a href={none.link[0]}>{none.link[1]}</a></Button>}</Say>; }

/** Words over the whole width, and below them small pictures with the button at the end. */
const Row = ({ words, items, children }: { words: ReactNode; items: Item[]; children?: ReactNode }) => <><div className="mb-3 text-[15px] leading-[22px]">{words}</div><div className="flex items-end justify-between gap-3"><Thumbs items={items} />{children}</div></>, NAME = 'flex items-center gap-1 text-base font-medium';
function Left({ o, open }: { o: Outing; open: () => void }) { const { s, byId } = useApp(); return <li className="py-4"><Row words={<><span className={NAME}>{OCC[o.occ].label}</span><span className="text-muted-foreground">{time(o.at)} – {time(o.end!)}</span></>} items={toPutAway(o, s.day).map(byId).filter((i): i is Item => !!i)}><Button variant="outline" onClick={open}><Icon k="ok" />Put away</Button></Row></li>; }

const low = (t: string) => t[0].toLowerCase() + t.slice(1);
/** The load that something needs soonest. Without one, what is in the machine or drying. Everything else is on Laundry. */
function Wash({ g }: { g: G }) {
  const { s, act } = useApp(), due = useMemo(() => dues(s, g.up), [s, g.up]), first = useMemo(() => loadsOf(s, due).find(l => l.due), [s, due]), run = useMemo(() => runsOf(s)[0], [s]);
  if (first) { const { w, due: d } = first; return <li className="py-4"><Row words={<a href={'#laundry-' + w.id} className="group block no-underline"><span className={NAME + ' underline-offset-4 group-hover:underline'}>{w.name}<Icon k="next" size={16} /></span><LoadLines w={w} /><Deadline w={w} by={d!.by} why={d!.for} /></a>} items={w.items}><Button variant="outline" aria-label={`${startWord(w.k)}, ${w.name}`} onClick={() => startLoad(act, w)}><Icon k={startIcon(w.k)} />{startWord(w.k)}</Button></Row></li>; }
  if (!run) return null;
  return <li className="py-4"><Row words={<a href={'#laundry-' + run.id} className="group block no-underline"><span className={NAME + ' underline-offset-4 group-hover:underline'}>{run.name}<Icon k="next" size={16} /></span>{run.k === 'washing' ? 'Washing' : 'Drying'}, {low(dryText(run.items, s.now, s.settings))}</a>} items={run.items}><Button variant="outline" aria-label={`Clean, ${run.name}`} onClick={() => act('POST', '/api/laundry/dry', { ids: run.items.map(i => i.id) }, 'Clean')}><Icon k="clean" />Clean</Button></Row></li>;
}
/** The next plan or trip, whichever comes first. */
function Soon({ g }: { g: G }) {
  const { s } = useApp(), [next, then] = g.up.filter(p => p.plan.at > s.now).sort((a, b) => a.plan.at - b.plan.at), trip = s.trips.filter(t => (t.state ?? 'planned') === 'planned' && t.from > s.now).sort((a, b) => a.from - b.from)[0];
  if (!next && !trip) return null; const plan = next && (!trip || next.plan.at <= trip.from);
  return <li><a href={plan ? '#plan' : '#trip-' + trip.id} className="group block py-4 no-underline"><Row words={<><span className={NAME + ' underline-offset-4 [overflow-wrap:anywhere] group-hover:underline'}>{plan ? cap(next.plan.title) : trip.place}<Icon k="next" size={16} /></span><span className="text-muted-foreground">{plan ? `${date(next.plan.at)} ${time(next.plan.at)}${then && date(then.plan.at) === date(next.plan.at) ? `, then ${cap(then.plan.title)} ${time(then.plan.at)}` : ''}` : `${date(trip.from)}, ${n(trip.days, 'day')}`}</span></>} items={plan && next.pick ? pieces(next.pick.o) : []} /></a></li>;
}
