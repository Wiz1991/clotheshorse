// The tablet on the wall: what is on, at home or outside, where each piece goes, and what to put on. One wet finger, no scrolling on an iPad.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Item, Outing, Slot, State } from '../../../shared/types.ts';
import { DAY, OCC, dryText, dryWhen, pieces, slot, weatherAt, where, type Outfit } from '../../../shared/logic.ts';
import { dryOf, settingText } from '../../../shared/washing.ts';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.tsx';
import { date, statusText, time } from '../lib/words.ts';
import { Icon, Pic, Sheet } from '../ui/kit.tsx';
import { Controls, Thumbs, stateText } from '../ui/Pieces.tsx';
import { Deadline, LoadLines, startIcon, startWord, tight } from '../ui/PlanBits.tsx';
import { HomePick, HomeSheet, SwapSheet } from '../ui/OutfitPanel.tsx';
import { StyleTabs, onNow, picked, show, tabsOf } from '../ui/Stage.tsx';
import { AddToWall, WallPeople } from '../ui/WallPeople.tsx';
import { WeatherGlance } from '../ui/WeatherBits.tsx';
import { AfterWash, LoadSheet } from '../ui/WashBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { another, atHome, awayNow, done, dues, loadsOf, restart, runsOf, startLoad, swap, useSuggestion, washJobs, wday, whyNothing } from '../ui/suggest.ts';

const SHIFT = [[0, 0], [3, 1], [5, 4], [2, 5], [-2, 4], [-5, 2], [-4, -2], [-1, -5], [3, -4], [5, -1]];
/** The minute, on the minute. */
function useMinute() { const [t, set] = useState(Date.now); useEffect(() => { let h = 0; const go = () => { set(Date.now()); h = window.setTimeout(go, 6e4 - Date.now() % 6e4 + 20); }; h = window.setTimeout(go, 6e4 - Date.now() % 6e4 + 20); const wake = () => { if (!document.hidden) set(Date.now()); }; document.addEventListener('visibilitychange', wake); return () => { clearTimeout(h); document.removeEventListener('visibilitychange', wake); }; }, []); return t; }
/** Keep the screen on. The lock is lost whenever the page is hidden, and Safari may want a tap first. */
function useAwake() {
  useEffect(() => {
    let lock: { released: boolean; release: () => Promise<void> } | null = null, off = false;
    const get = async () => { if (off || document.hidden || lock && !lock.released) return; try { const l = await (navigator as any).wakeLock?.request('screen'); if (off) l?.release(); else lock = l ?? null; } catch { /* not allowed or not supported: the tablet's own setting decides */ } };
    get(); document.addEventListener('visibilitychange', get); document.addEventListener('pointerdown', get);
    return () => { off = true; document.removeEventListener('visibilitychange', get); document.removeEventListener('pointerdown', get); lock?.release().catch(() => {}); };
  }, []);
}
/** Full screen on the first tap, once. Someone who leaves it on purpose is left alone. */
function useFull() {
  useEffect(() => {
    const d = document as any, el = document.documentElement as any; if (matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as any).standalone) return;
    const go = (e: Event) => { if ((e.target as Element).closest?.('a')) return; document.removeEventListener('click', go); if (d.fullscreenElement || d.webkitFullscreenElement) return; try { Promise.resolve((el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el, { navigationUI: 'hide' })).catch(() => {}); } catch { /* not supported */ } };
    document.addEventListener('click', go);
    return () => { document.removeEventListener('click', go); if (d.fullscreenElement) d.exitFullscreen?.().catch(() => {}); };
  }, []);
}
/** After an update on the server the wall loads the new version by itself, when nobody is using it. */
function useNewVersion(quiet: () => boolean) {
  useEffect(() => {
    const src = (h: Document) => [...h.querySelectorAll('script[type=module][src]')].map(x => x.getAttribute('src')).find(x => /\/assets\//.test(x!)), mine = src(document); if (!mine) return;
    const t = setInterval(async () => { if (!quiet() || document.hidden) return; try { const r = await fetch('/', { cache: 'no-store' }), theirs = r.ok && src(new DOMParser().parseFromString(await r.text(), 'text/html')); if (theirs && theirs !== mine) location.reload(); } catch { /* offline */ } }, 15 * 6e4);
    return () => clearInterval(t);
  }, []);
}
/** Dark from 22:00 to 06:00, whatever the tablet is set to: a white screen lights up a bedroom. */
function useDark(late: boolean) { useEffect(() => { const d = document.documentElement.dataset; if (!late || d.theme) return; d.theme = 'dark'; return () => { delete d.theme; }; }, [late]); }
/** On an iPad everything fits on the screen, phones scroll. */
function useScreen() {
  const get = () => ({ fit: innerWidth >= 640 && innerHeight >= 600, wide: innerWidth > innerHeight }), [v, set] = useState(get);
  useEffect(() => { const f = () => set(o => { const n = get(); return n.fit === o.fit && n.wide === o.wide ? o : n; }); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return v;
}

type G = ReturnType<typeof useSuggestion>;
type Open = { k: 'swap'; slot: Slot } | { k: 'pick'; i?: Item } | { k: 'wash' | 'earlier' | 'home' | 'bye' } | null;
const BIG = 'max-sm:px-2.5 sm:h-14 sm:px-6 sm:text-base sm:has-[>svg]:px-5 sm:pointer-fine:h-14 [&_svg]:size-5!', ICON = 'sm:size-14 sm:pointer-fine:size-14 [&_svg]:size-6!', ROW = 'min-h-12 text-base';

/** Opening the wall counts as a touch, so it is not dark at once. A reload by itself at night must not light up the room. */
const opened = () => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload' ? 0 : Date.now();
export function Wall(_: { id: string }) {
  const { s: raw, act, say, byId } = useApp(), t = useMinute(), s = useMemo(() => ({ ...raw, now: Math.max(raw.now, t) }), [raw, t]), g = useSuggestion(s), tablet = s.role === 'tablet', { fit, wide } = useScreen();
  const [open, setOpen] = useState<Open>(null), close = () => setOpen(null), [touched, touch] = useState(opened), last = useRef(0);
  const root = useRef<HTMLDivElement>(null), [top, setTop] = useState(0); useLayoutEffect(() => { if (root.current) setTop(root.current.getBoundingClientRect().top + scrollY); }); // the offline bar and the notch sit above
  useAwake(); useFull(); useNewVersion(() => Date.now() - last.current > 10 * 6e4);
  const h = new Date(s.now).getHours(), late = h >= 22 || h < 6, night = late && Date.now() - touched > 2 * 6e4 /* the tablet's own clock on both sides, it may differ from the server's */; useDark(late);
  const day = useMemo(() => s.day.filter(o => wday(o.at) === wday(s.now)), [s]), reset = () => { setOpen(null); restart({ occ: null, planId: null, home: false }); };
  useEffect(() => { const f = () => { last.current = Date.now(); if (late) touch(Date.now()); }; if (!night) { document.addEventListener('pointerdown', f); document.addEventListener('keydown', f); return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', f); }; } }, [late, night]);
  // dims again two minutes after the last touch, also when the minute tick is still far away
  const [, tick] = useState(0); useEffect(() => { if (late && !night) { const x = setTimeout(() => tick(v => v + 1), 2 * 6e4 + 500); return () => clearTimeout(x); } }, [touched, late, night]);
  useEffect(() => { if (night) { reset(); scrollTo(0, 0); } }, [night]);
  useEffect(() => { if (Date.now() - last.current > 5 * 6e4) reset(); }, [t]); // whoever comes next finds the normal screen
  useEffect(reset, [wday(s.now)]);
  const [x, y] = SHIFT[Math.floor(s.now / (3 * 6e4)) % SHIFT.length], shift = { transform: `translate(${x}px, ${y}px)` };

  const on = day.findLast(o => !o.end && !o.home), past = day.filter(o => o.end && !o.home && o.ids.length), away = on ? null : awayNow(s), inside = atHome(s), l = tabsOf(s, g, on), at = picked(s, g, l, on), now = onNow(s, on);
  const later = (o: Outing) => new Set(day.filter(x => x.at > o.at).flatMap(x => x.ids)), waiting = past.flatMap(o => { const l = later(o); return o.ids.filter(x => !o.did[x] && !l.has(x)); }).length;
  // one of four: away, wearing something, an outfit to put on, or the clothes for at home
  const worn = !!on && at.key === now, home = !away && !worn && at.key === 'home', o = away || worn || home ? null : g.o, items = (worn ? on!.ids.map(byId) : o ? pieces(o) : home ? inside.items : []).filter((i): i is Item => !!i);
  const none = !away && !worn && !home && !o ? whyNothing(s, g, t => dryWhen(t, s.now)) : null, wash = o ? g.needs.filter(i => i.status === 'basket') : none?.start ?? [], outfit: Outfit = Object.fromEntries(items.map(i => [slot(i), i])), off = (i: Item) => !on && (!inside.on?.ids.includes(i.id) || !!inside.on.did[i.id]);

  const wear = async () => { const c = g.c; if (await act('POST', '/api/wear', { ids: items.map(i => i.id), occ: g.ctx.occ, ...(g.planned && { planId: g.planned.plan.id }) }, 'Wearing')) { setOpen(null); done(c); } };
  const change = (id: string | null) => act('POST', '/api/wear', { ids: pieces({ ...outfit, [(open as { slot: Slot }).slot]: id ? byId(id) : undefined }).map(i => i.id), occ: on!.occ, change: true, ...(on!.planId && { planId: on!.planId }) }, 'Changed');
  const more = () => { const none = another(g); if (none) say(none); };

  if (night) return <button type="button" aria-label={`${time(s.now)}. Wake the screen`} onClick={() => { last.current = Date.now(); touch(Date.now()); }} className="fixed inset-0 z-[70] grid size-full cursor-default place-items-center bg-black text-7xl font-light text-neutral-500 tabular-nums"><span style={shift}>{time(s.now)}</span></button>;
  const side = (worn || home) && (!fit || wide && items.length > 4), n = items.length, cols = !fit ? (side ? 1 : 2) : side ? 2 : wide ? (n > 4 ? Math.ceil(n / 2) : Math.max(n, 3)) : n > 4 ? 3 : 2;
  return <div ref={root} className={fit ? 'overflow-hidden' : ''} style={fit ? { height: `calc(100dvh - ${top}px)` } : { minHeight: '100dvh' }}><div className={'flex flex-col px-4 sm:px-6 ' + (fit ? 'h-full' : 'min-h-dvh')} style={fit ? shift : undefined}>
    <header className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="flex items-center gap-3 whitespace-nowrap sm:gap-4"><Clock at={s.now} bye={tablet ? () => setOpen({ k: 'bye' }) : undefined} /><p className="text-lg text-muted-foreground max-sm:hidden">{weekday(s.now)}</p>{s.forecast && <WeatherGlance f={s.forecast} now={s.now} />}</div>
      <WallPeople />
      <div className={'ml-auto flex items-center gap-2' + (tablet && !worn ? '' : ' -mr-3 sm:-mr-4') /* the last icon, not its box, stands at the edge */}>
        {worn ? <><h1 className="truncate text-base font-medium sm:text-lg">{(on!.planId && s.plans.find(p => p.id === on!.planId)?.title) || OCC[on!.occ].label}</h1><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={ICON} aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className={ROW} onSelect={() => act('POST', '/api/wear/cancel', undefined, 'Cancelled')}>Not wearing this</DropdownMenuItem></DropdownMenuContent></DropdownMenu></>
          : !away && s.items.length > 0 && <h1 className="sr-only">{at.label}</h1>}
        {!tablet && <Button asChild variant="ghost" size="icon" className={ICON} title="Close"><a href="#today" aria-label="Close"><Icon k="close" /></a></Button>}
      </div>
    </header>

    {!away && s.items.length > 0 && <div className="mb-4 shrink-0"><StyleTabs big l={l} at={at.key} now={now} pick={t => { setOpen(null); show(s, t, on); }} /></div>}
    <div className={'flex min-h-0 flex-1 flex-col' + (late ? ' [&_img]:brightness-75 [&_.bg-tile]:bg-neutral-400 [&_article_.bg-white]:bg-neutral-400' : '')}>
      {away ? <Middle title={away.place}><p className="text-lg text-muted-foreground">Back {date(away.from + away.days * DAY)}</p></Middle>
        : n ? <div className={'grid gap-x-2 ' + (side ? 'gap-y-4' : 'gap-y-7') + (!fit ? ' pb-6' : ' min-h-0 flex-1 ' + (side ? 'auto-rows-fr gap-x-8' : 'auto-rows-[minmax(0,max-content)] content-start'))} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, ${fit && !side ? '26rem' : '1fr'}))` }}>
          {items.map(i => home ? <Piece key={i.id} i={i} fit={fit} side={side} faded={off(i)} line={off(i) ? stateText(i, s) : i.colour} swap={() => setOpen({ k: 'pick', i })}>{!off(i) && !on && <Button variant="outline" className={BIG + ' w-full'} aria-label={`${i.name}: laundry`} onClick={() => act('POST', '/api/piece', { id: i.id, to: 'basket', outing: inside.on!.id }, 'In laundry')}><Icon k="basket" />Laundry</Button>}</Piece> : worn ? <Piece key={i.id} i={i} fit={fit} side={side} faded={!!on!.did[i.id]} line={on!.did[i.id] ? stateText(i, s) : i.colour} swap={on!.did[i.id] ? undefined : () => setOpen({ k: 'swap', slot: slot(i) })}><Controls i={i} did={on!.did[i.id]} outing={on!.id} big /></Piece>
            : <Piece key={i.id} i={i} fit={fit} faded={g.needs.includes(i)} line={statusText(i, s.settings)} swap={() => setOpen({ k: 'swap', slot: slot(i) })} />)}</div>
        : !s.items.length ? <Middle title="No clothes yet">{!tablet && <Button asChild variant="outline" className={BIG}><a href="#add"><Icon k="plus" />Add clothes</a></Button>}</Middle> : home ? <Middle title="What do you wear at home?"><Button className={BIG} onClick={() => setOpen({ k: 'home' })}><Icon k="wardrobe" />Choose</Button></Middle> : none && <Middle title={none.title}>{none.link && !tablet && <Button asChild variant="outline" className={BIG}><a href={none.link[0]}>{none.link[1]}</a></Button>}</Middle>}
    </div>

    <footer className={'mt-4 flex flex-wrap items-center gap-2 border-t bg-background py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))]' + (fit ? '' : ' sticky bottom-0')}><div className="flex flex-wrap gap-2 max-sm:[&_svg]:hidden">
      <>
        {past.length > 0 && <Button variant="outline" className={BIG} onClick={() => setOpen({ k: 'earlier' })}>Earlier{waiting > 0 && ` ${waiting}`}</Button>}
        {!wash.length && <WashButton s={s} g={g} open={() => setOpen({ k: 'wash' })} />}</>
      </div><div className="ml-auto flex gap-2 max-sm:[&_svg]:hidden">
      {on && (worn || home) && <Button className={BIG} onClick={() => { const c = g.c; act('POST', '/api/return', {}, 'At home').then(r => { if (r) { setOpen(null); done(c); } }); }}><Icon k="house" />Back home</Button>}
      {o && <Button variant="outline" className={BIG} onClick={more}><Icon k="refresh" />Different outfit</Button>}
      {o && <Button variant={wash.length ? 'outline' : 'default'} className={BIG} onClick={wear}><Icon k="wardrobe" />Wear this</Button>}
      {wash.length > 0 && <Button className={BIG} aria-haspopup="dialog" onClick={() => setOpen({ k: 'wash' })}>Laundry</Button>}
    </div></footer>

    {open?.k === 'swap' && n > 0 && <SwapSheet k={open.slot} o={worn ? outfit : o!} ctx={worn ? { ...g.ctx, occ: on!.occ, at: undefined } : g.ctx} items={g.items} kept={worn ? undefined : g.kept} close={close} set={worn ? change : v => swap(g, open.slot, v)} />}
    {open?.k === 'wash' && <WashSheet s={s} g={g} close={close} />}
    {open?.k === 'earlier' && past.length > 0 && <Sheet title="Earlier" close={close} wide>{[...past].reverse().map(o => { const l = later(o); return <section key={o.id}><h3 className="mb-3 flex items-baseline gap-2 text-base font-medium">{OCC[o.occ].label}<span className="text-sm font-normal text-muted-foreground">{time(o.at)} – {time(o.end!)}</span>{o.ids.some(x => !o.did[x] && !l.has(x)) && <Button variant="outline" className={BIG + ' ml-auto'} onClick={() => act('POST', '/api/return', { outing: o.id }, 'Put away')}><Icon k="ok" />Put away</Button>}</h3><Rows items={o.ids.filter(x => !l.has(x)).map(byId)} o={o} s={s} /></section>; })}</Sheet>}
    {open?.k === 'home' && <HomeSheet close={close} />}{open?.k === 'pick' && <HomePick now={open.i} close={close} />}
    {open?.k === 'bye' && <Sheet title={s.wall ? 'Tablet' : 'Leave tablet view'} close={close}>{s.wall && <AddToWall big={BIG} />}<div className="flex justify-end gap-2"><Button variant="outline" className={BIG} onClick={close}>Cancel</Button><Button variant="destructive" className={BIG} onClick={async () => { try { await api('POST', '/api/logout'); dispatchEvent(new Event('clotheshorse:signed-out')); } catch (e) { say((e as Error).message, { bad: true }); } }}>Disconnect</Button></div></Sheet>}
  </div></div>;
}
const weekday = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
const Middle = ({ title, children }: { title: string; children?: ReactNode }) => <div className="grid flex-1 content-center justify-items-center gap-4 py-16 text-center"><h2 className="text-2xl font-medium">{title}</h2>{children}</div>;

/** On a paired tablet a long press on the clock disconnects it; Enter does the same from a keyboard. */
function Clock({ at, bye }: { at: number; bye?: () => void }) {
  const h = useRef(0), stop = () => clearTimeout(h.current), face = time(at), c = 'text-xl font-medium tabular-nums sm:text-3xl'; useEffect(() => stop, []);
  return bye ? <button type="button" className={c + ' min-h-14 cursor-default select-none [-webkit-touch-callout:none]'} aria-label={`${face}. Hold to disconnect`} onPointerDown={() => { stop(); h.current = window.setTimeout(bye, 1200); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()} onKeyDown={e => { if (e.key === 'Enter') bye(); }}>{face}</button> : <p className={c}>{face}</p>;
}

/** A product box that takes the height it gets: the picture gives way, the name and the controls do not. No link: a wet finger must not leave the wall. */
function Piece({ i, line, swap, faded, side, fit, children }: { i: Item; line: string; swap?: () => void; faded?: boolean; side?: boolean; fit?: boolean; children?: ReactNode }) {
  // a photo fills an upright box and is shown whole in a wide one
  const pic = <Pic item={i} w={fit ? 900 : 480} alt="" eager className={'absolute inset-0 size-full object-contain transition-opacity [&.photo]:object-cover [&.photo]:p-0 [@container_box_(min-aspect-ratio:9/10)]:[&.photo]:object-contain! [@container_box_(min-aspect-ratio:9/10)]:[&.photo]:mix-blend-multiply ' + (fit ? 'p-2' : 'p-[5%]') + (faded ? ' opacity-40' : '')} />, box = 'relative block overflow-hidden bg-tile ' + (fit ? '[container:box/size] ' : '') + (side ? fit ? 'w-[30%] shrink-0' : 'aspect-[4/5] w-22 shrink-0 self-start' : fit ? 'h-[125cqw] min-h-0 shrink w-full' : 'aspect-[4/5] w-full');
  return <article className={'flex min-h-0 [container-type:inline-size] ' + (side ? 'gap-4' : 'flex-col')}>
    {swap ? <button type="button" className={box} aria-label={`Swap ${i.name}`} onClick={swap}>{pic}<span className={'absolute grid place-items-center bg-white text-neutral-900 ' + (fit ? 'right-2 bottom-2 size-10' : 'right-1.5 bottom-1.5 size-7')}><Icon k="swap" size={fit ? 24 : 18} /></span></button> : <div className={box}>{pic}</div>}
    <div className={side ? 'flex flex-1 flex-col justify-center' : 'shrink-0 pt-2.5'}><h2 className={'truncate ' + (fit ? 'text-lg leading-6' : 'text-sm')}>{i.name}</h2><p className={'truncate text-muted-foreground ' + (fit ? 'min-h-6 text-base leading-6' : 'min-h-5 text-[13px]')}>{line}</p>{children && <div className="mt-2">{children}</div>}</div>
  </article>;
}
const Rows = ({ items, o, s }: { items: (Item | undefined)[]; o: Outing; s: State }) => <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">{items.map(i => i && <Piece key={i.id} i={i} side faded={!!o.did[i.id]} line={o.did[i.id] ? stateText(i, s) : i.colour}><Controls i={i} did={o.did[i.id]} outing={o.id} big /></Piece>)}</div>;

const inWash = (s: State) => { const k = (i: Item) => where(i, s.now, s.settings).k; return { basket: s.items.filter(i => k(i) === 'basket'), run: s.items.filter(i => k(i) === 'washing' || k(i) === 'drying') }; };
function WashButton({ s, g, open }: { s: State; g: G; open: () => void }) {
  const { basket, run } = useMemo(() => inWash(s), [s]), due = useMemo(() => washJobs(s, g.up, DAY).length > 0, [s, g.up]);
  return basket.length || run.length ? <Button variant="outline" className={BIG} aria-haspopup="dialog" onClick={open}><Icon k="basket" />Laundry{basket.length > 0 && ` ${basket.length}`}{due && <span className="size-2 rounded-full bg-destructive"><span className="sr-only">due</span></span>}</Button> : null;
}
/** The basket sorted into washes, with what to select on the machine for each. A load opens to show every step. */
function WashSheet({ s, g, close }: { s: State; g: G; close: () => void }) {
  const { act } = useApp(), runs = useMemo(() => runsOf(s), [s]), due = useMemo(() => dues(s, g.up, 3 * DAY), [s, g.up]), loads = useMemo(() => loadsOf(s, due), [s, due]), [open, setOpen] = useState<string | null>(null), row = 'flex flex-wrap items-center gap-x-5 gap-y-3 py-4', line = 'flex min-w-0 flex-1 basis-80 items-center gap-x-5 gap-y-3 text-left max-sm:flex-wrap max-sm:[&>span]:basis-full', sub = 'text-base text-muted-foreground ', load = loads.find(l => l.w.id === open)?.w, run = runs.find(r => r.id === open);
  if (load) return <LoadSheet key={load.id} load={load} due={due} big close={() => setOpen(null)} />;
  if (run) return <Sheet key={run.id} title={run.name} close={() => setOpen(null)} wide><p className="-mt-4 text-base text-muted-foreground">{dryText(run.items, s.now, s.settings)}</p><AfterWash w={run.w} big /></Sheet>;
  return <Sheet title="Laundry" close={close} wide><ul className="divide-y border-y">
    {loads.map(({ w, due }) => <li key={w.id} className={row}><button type="button" className={line} aria-label={`${w.name}, ${[settingText(w), ...dryOf(w)].join(', ')}`} onClick={() => setOpen(w.id)}><span className="min-w-0 flex-1"><span className="flex items-center gap-1 text-base">{w.name}<Icon k="next" size={18} /></span><LoadLines w={w} big /><Deadline w={w} by={due?.by} why={due?.for} big /></span><Thumbs items={w.items} /></button><Button variant="outline" className={BIG} aria-label={`${startWord(w.k)}, ${w.name}`} onClick={() => startLoad(act, w)}><Icon k={startIcon(w.k)} />{startWord(w.k)}</Button></li>)}
    {runs.map(r => { const next = dryOf(r.w, r.k === 'drying'); return <li key={r.id} className={row}><button type="button" className={line} onClick={() => setOpen(r.id)}><span className="min-w-0 flex-1"><span className="flex items-center gap-1 text-base">{r.name}<Icon k="next" size={18} /></span><span className="block text-xl font-medium">{r.k === 'washing' ? 'Washing' : 'Drying'}</span>{next.length > 0 && <span className={sub + 'flex flex-wrap gap-x-3'}>{next.map(t => <span key={t}>{tight(t)}</span>)}</span>}<span className={sub + 'block'}>{dryText(r.items, s.now, s.settings)}</span></span><Thumbs items={r.items} /></button><Button variant="outline" className={BIG} aria-label={`Clean, ${r.name}`} onClick={() => act('POST', '/api/laundry/dry', { ids: r.items.map(i => i.id) }, 'Clean')}><Icon k="clean" />Clean</Button></li>; })}
    {!loads.length && !runs.length && <li className="py-4 text-base">All clean</li>}
  </ul></Sheet>;
}
