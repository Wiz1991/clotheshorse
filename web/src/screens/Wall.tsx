// The tablet on the wall: what is on, at home or outside, what to put on, and where each piece goes on the way home. One wet finger, no scrolling on an iPad.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Item, Occasion, Outing, Slot, State } from '../../../shared/types.ts';
import { DAY, OCC, SLOT_NAMES, after, dryText, dryWhen, pieces, slot, where, type Outfit } from '../../../shared/logic.ts';
import { dryOf, selectOf, settingText, tumbleText, type Wash } from '../../../shared/washing.ts';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.tsx';
import { toPutAway, useSorting } from '../ui/BackHome.tsx';
import { date, soon, statusText, time, wornNote } from '../lib/words.ts';
import { Icon, Pic, Seg, Sheet } from '../ui/kit.tsx';
import { stateText } from '../ui/Pieces.tsx';
import { startIcon, startWord, tight } from '../ui/PlanBits.tsx';
import { HomeSheet, OPTIONAL, useChoices, useHomeChoices } from '../ui/OutfitPanel.tsx';
import { StyleTabs, onNow, picked, show, tabsOf } from '../ui/Stage.tsx';
import { AddToWall, WallPeople } from '../ui/WallPeople.tsx';
import { SkyIcon, glance } from '../ui/WeatherBits.tsx';
import { AfterWash, LoadSheet } from '../ui/WashBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { another, atHome, awayNow, done, dues, loadsOf, restart, runsOf, startLoad, swap, useSuggestion, wday, whyNothing, type Run } from '../ui/suggest.ts';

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
/** What stands in the place of the outfit, and the two dialogs. */
type Open = { k: 'swap'; slot: Slot } | { k: 'pick'; i?: Item } | { k: 'back'; id: string } | { k: 'all' | 'home' | 'bye' } | null;
/** The main buttons, for a wet finger. */
const MAIN = 'h-14 flex-1 text-base sm:h-20 sm:gap-3 sm:text-2xl sm:pointer-fine:h-20 sm:[&_svg]:size-6.5!', MID = 'max-sm:px-3 sm:h-14 sm:px-6 sm:text-base sm:pointer-fine:h-14 [&_svg]:size-5!', MENU = 'min-h-12 text-base', SUB = 'text-muted-foreground';

/** Opening the wall counts as a touch, so it is not dark at once. A reload by itself at night must not light up the room. */
const opened = () => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload' ? 0 : Date.now();
export function Wall(_: { id: string }) {
  const { s: raw, act, say, byId } = useApp(), t = useMinute(), s = useMemo(() => ({ ...raw, now: Math.max(raw.now, t) }), [raw, t]), g = useSuggestion(s), tablet = s.role === 'tablet', { fit, wide } = useScreen();
  const [open, setOpen] = useState<Open>(null), close = () => setOpen(null), [touched, touch] = useState(opened), last = useRef(0);
  const root = useRef<HTMLDivElement>(null), [top0, setTop] = useState(0); useLayoutEffect(() => { if (root.current) setTop(root.current.getBoundingClientRect().top + scrollY); }); // the offline bar and the notch sit above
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

  const on = day.findLast(o => !o.end && !o.home), left = day.findLast(o => o.end && !o.home && toPutAway(o, s.day).length), away = on ? null : awayNow(s), inside = atHome(s), back = open?.k === 'back' ? day.find(o => o.id === open.id) : undefined, l = tabsOf(s, g, on), at = picked(s, g, l, on), now = onNow(s, on);
  // one of four: away, wearing something, an outfit to put on, or the clothes for at home
  const worn = !!on && at.key === now, home = !away && !worn && at.key === 'home', o = away || worn || home ? null : g.o, items = (worn ? on!.ids.map(byId) : o ? pieces(o) : home ? inside.items : []).filter((i): i is Item => !!i);
  const none = !away && !worn && !home && !o ? whyNothing(s, g, t => dryWhen(t, s.now)) : null, wash = o ? g.needs.some(i => i.status === 'basket') : !!none?.start?.length, outfit: Outfit = Object.fromEntries(items.map(i => [slot(i), i])), off = (i: Item) => !on && (!inside.on?.ids.includes(i.id) || !!inside.on.did[i.id]);

  const wear = async () => { const c = g.c; if (await act('POST', '/api/wear', { ids: items.map(i => i.id), occ: g.ctx.occ, ...(g.planned && { planId: g.planned.plan.id }) }, 'Wearing')) { setOpen(null); done(c); } };
  const change = (id: string | null) => act('POST', '/api/wear', { ids: pieces({ ...outfit, [(open as { slot: Slot }).slot]: id ? byId(id) : undefined }).map(i => i.id), occ: on!.occ, change: true, ...(on!.planId && { planId: on!.planId }) }, 'Changed');
  const more = () => { if (g.o) act('POST', '/api/skip', { ids: pieces(g.o).map(i => i.id) }); const none = another(g); if (none) say(none); };

  if (night) return <button type="button" aria-label={`${time(s.now)}. Wake the screen`} onClick={() => { last.current = Date.now(); touch(Date.now()); }} className="fixed inset-0 z-[70] grid size-full cursor-default place-items-center bg-black text-7xl font-light text-neutral-500 tabular-nums"><span style={shift}>{time(s.now)}</span></button>;
  const n = items.length, shut = <Button variant="outline" className="h-14 w-18 shrink-0 [&_svg]:size-7!" aria-label="Close" title="Close" onClick={close}><Icon k="close" /></Button>;
  const main = back ? <Coming key={back.id} o={back} fit={fit} shut={shut} close={close} done={() => done(g.c)} />
    : open?.k === 'all' ? <Place t="Laundry" tools={shut}><Loads s={s} g={g} /></Place>
    : open?.k === 'swap' && n > 0 && !home ? <Swapping key={open.slot} g={g} k={open.slot} o={worn ? outfit : o!} at={worn ? on!.occ : undefined} fit={fit} shut={shut} set={id => { close(); if (id !== (outfit[open.slot]?.id ?? null)) worn ? change(id) : swap(g, open.slot, id); }} />
    : open?.k === 'pick' && home ? <HomePicking key={open.i?.id} now={open.i} fit={fit} shut={shut} close={close} />
    : <><h1 className="sr-only">{away ? away.place : at.label}</h1>
      <div className={'flex min-h-0 flex-1 flex-col'}>{away ? <Middle title={away.place}><p className="text-lg text-muted-foreground">Back {date(away.from + away.days * DAY)}</p></Middle>
        : n ? <Tiles fit={fit}>{items.map((i, k) => home ? <Piece key={i.id} i={i} fit={fit} span={span(n, k)} faded={off(i)} note={off(i) ? stateText(i, s) : wornNote(i, s)} label={`Change ${i.name}`} tap={() => setOpen({ k: 'pick', i })}>{!off(i) && !on && <Button variant="outline" className={MAIN.replace('flex-1 ', '') + ' mt-2.5 w-full shrink-0'} aria-label={`${i.name}: laundry`} onClick={() => act('POST', '/api/piece', { id: i.id, to: 'basket', outing: inside.on!.id }, 'In laundry')}><Icon k="basket" />Laundry</Button>}</Piece>
          : <Piece key={i.id} i={i} fit={fit} span={span(n, k)} faded={worn ? !!on!.did[i.id] : g.needs.includes(i)} note={worn && on!.did[i.id] ? stateText(i, s) : g.needs.includes(i) ? statusText(i, s.settings) : wornNote(i, s)} label={`Change ${i.name}`} tap={worn && on!.did[i.id] ? undefined : () => setOpen({ k: 'swap', slot: slot(i) })} />)}</Tiles>
        : !s.items.length ? <Middle title="No clothes yet">{!tablet && <Button asChild variant="outline" className={MID}><a href="#add"><Icon k="plus" />Add clothes</a></Button>}</Middle> : home ? <Middle title="What do you wear at home?"><Button className={MID} onClick={() => setOpen({ k: 'home' })}><Icon k="wardrobe" />Choose</Button></Middle> : none && <Middle title={none.title}>{none.link && !tablet && <Button asChild variant="outline" className={MID}><a href={none.link[0]}>{none.link[1]}</a></Button>}</Middle>}</div>
      {!away && s.items.length > 0 && <StyleTabs big l={l} at={at.key} now={now} pick={t => { setOpen(null); show(s, t, on); }} />}
      <div className={'flex shrink-0 items-center gap-2 bg-background empty:hidden' + (fit ? '' : ' sticky bottom-0 py-2 pb-[max(.5rem,env(safe-area-inset-bottom,0px))]')}>
        {left && !o && <Button variant="outline" className={MAIN} onClick={() => setOpen({ k: 'back', id: left.id })}><Icon k="ok" />Put away</Button>}
        {on && (worn || home) && <Button className={MAIN} onClick={() => setOpen({ k: 'back', id: on.id })}><Icon k="house" />Back home</Button>}
        {worn && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" className="h-14 w-14 shrink-0 sm:h-20 sm:w-20 sm:pointer-fine:h-20 [&_svg]:size-6.5!" aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className={MENU} onSelect={() => act('POST', '/api/wear/cancel', undefined, 'Cancelled')}>Not wearing this</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}
        {o && <Button variant="outline" className={MAIN} onClick={more}><Icon k="refresh" />Different outfit</Button>}
        {o && <Button variant={wash ? 'outline' : 'default'} className={MAIN} onClick={wear}><Icon k="ok" />Wear this</Button>}
        {wash && <Button className={MAIN} onClick={() => setOpen({ k: 'all' })}><Icon k="basket" />Laundry</Button>}
        {home && !on && n > 0 && <Button variant="outline" className={MAIN} onClick={() => setOpen({ k: 'pick' })}><Icon k="plus" />Add</Button>}</div></>;
  const beside = fit && wide, rain = s.forecast && glance(s.forecast, s.now), top = <header className={'flex shrink-0 justify-between gap-4 ' + (beside ? 'flex-col gap-y-4' : 'items-start')}>
      <div><div className="flex items-start justify-between gap-2"><Clock at={s.now} bye={tablet ? () => setOpen({ k: 'bye' }) : undefined} />{beside && leave(tablet)}</div><p className={'mt-1 text-base sm:text-2xl ' + SUB}>{weekday(s.now)}</p></div>
      {(s.wall?.length ?? 0) > 1 && <div className={beside ? '' : 'mx-auto self-center'}><WallPeople /></div>}
      <div className="flex gap-3">{rain && <div className={beside ? 'w-full' : 'text-right'}><p className={'flex items-center gap-3 text-2xl leading-tight font-medium tabular-nums sm:text-4xl ' + (beside ? '' : 'justify-end')}><SkyIcon w={rain.sky} size={fit ? 40 : 26} />{rain.temp}{beside && <span className="ml-auto text-2xl font-normal">{rain.range}</span>}</p>{!beside && <p className="text-2xl max-sm:hidden">{rain.range}</p>}<p className={'text-sm sm:text-2xl ' + SUB}>{rain.word}</p></div>}{!beside && leave(tablet)}</div></header>;
  const washing = s.items.length > 0 && !away && <Block s={s} g={g} beside={beside} open={open?.k === 'all'} toggle={() => setOpen(open?.k === 'all' ? null : { k: 'all' })} />;
  return <div ref={root} className={fit ? 'overflow-hidden' : ''} style={fit ? { height: `calc(100dvh - ${top0}px)` } : { minHeight: '100dvh' }}><div className={'flex p-4 sm:p-6 ' + (beside ? 'h-full gap-8' : 'flex-col gap-5 ' + (fit ? 'h-full' : 'min-h-dvh')) + (late ? ' [&_img]:brightness-75 [&_.bg-tile]:bg-neutral-400' : '')} style={fit ? shift : undefined}>
    {!beside && top}
    <section aria-label="What to wear" className={'flex min-w-0 flex-1 flex-col gap-4' + (fit ? ' min-h-0' : '')}>{main}</section>
    {beside ? <aside className="flex w-[316px] shrink-0 flex-col justify-between gap-4">{top}{washing}</aside> : washing}

    {open?.k === 'home' && <HomeSheet close={close} />}
    {open?.k === 'bye' && <Sheet title={s.wall ? 'Tablet' : 'Leave tablet view'} close={close}>{s.wall && <AddToWall big={MID} />}<div className="flex justify-end gap-2"><Button variant="outline" className={MID} onClick={close}>Cancel</Button><Button variant="destructive" className={MID} onClick={async () => { try { await api('POST', '/api/logout'); dispatchEvent(new Event('dresser:signed-out')); } catch (e) { say((e as Error).message, { bad: true }); } }}>Disconnect</Button></div></Sheet>}
  </div></div>;
}
const weekday = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
const leave = (tablet: boolean) => !tablet && <Button asChild variant="ghost" size="icon" className="-mr-2 sm:size-14 sm:pointer-fine:size-14 [&_svg]:size-6!" title="Close"><a href="#today" aria-label="Close"><Icon k="close" /></a></Button>;
const Middle = ({ title, children }: { title: string; children?: ReactNode }) => <div className="grid flex-1 content-center justify-items-center gap-4 py-16 text-center"><h2 className="text-2xl font-medium">{title}</h2>{children}</div>;
/** What stands in the place of the outfit until it is closed. */
const Place = ({ t, tools, children }: { t: string; tools: ReactNode; children: ReactNode }) => <div role="dialog" aria-label={t} className="flex min-h-0 flex-1 flex-col gap-4"><div className="flex min-h-14 shrink-0 items-center justify-between gap-3 max-sm:flex-wrap"><h1 className="text-xl font-medium sm:text-[28px]">{t}</h1><div className="flex gap-2">{tools}</div></div>{children}</div>;

/** On a paired tablet a long press on the clock disconnects it; Enter does the same from a keyboard. */
function Clock({ at, bye }: { at: number; bye?: () => void }) {
  const h = useRef(0), stop = () => clearTimeout(h.current), face = time(at), c = 'text-5xl leading-none font-medium tracking-tight tabular-nums sm:text-[88px] sm:leading-20'; useEffect(() => stop, []);
  return bye ? <button type="button" className={c + ' min-h-11 cursor-default select-none [-webkit-touch-callout:none]'} aria-label={`${face}. Hold to disconnect`} onPointerDown={() => { stop(); h.current = window.setTimeout(bye, 1200); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()} onKeyDown={e => { if (e.key === 'Enter') bye(); }}>{face}</button> : <p className={c}>{face}</p>;
}

/* ---------- the pieces ---------- */
/** Two rows from four pieces up: two and two, three and two. A phone always has two beside each other. */
const span = (n: number, k: number) => 'max-sm:col-span-3! ' + (n < 4 ? ['', 'col-span-6', 'col-span-3', 'col-span-2'][n] : n === 4 || n === 5 && k > 2 ? 'col-span-3' : 'col-span-2');
/** On a tablet the pictures share the height there is, and a long list to choose from scrolls. */
const Tiles = ({ fit, many, children }: { fit: boolean; many?: boolean; children: ReactNode }) => <div className={'grid grid-cols-6 gap-x-2 gap-y-3 ' + (fit ? 'min-h-0 flex-1 ' + (many ? 'auto-rows-[minmax(14rem,1fr)] overflow-y-auto [scrollbar-width:thin]' : 'auto-rows-[minmax(0,1fr)]') : '')}>{children}</div>;
/** A picture that takes the room it gets, over a name that can be read from the door. No link: a wet finger must not leave the wall. */
function Piece({ i, note, tap, label, pressed, faded, span, fit, children, foot }: { i: Item; note?: string; tap?: () => void; label?: string; pressed?: boolean; faded?: boolean; span: string; fit: boolean; children?: ReactNode; /** part of the button */ foot?: ReactNode }) {
  const body = <><span className={'relative block w-full bg-tile ' + (fit ? 'min-h-0 flex-1' : 'aspect-[4/5]')}><Pic item={i} w={fit ? 900 : 480} alt="" eager className={'absolute inset-0 size-full object-contain p-2.5 transition-opacity' + (faded ? ' opacity-40' : '')} /></span><span className="block w-full shrink-0 truncate pt-1.5 text-sm sm:text-xl sm:leading-[26px]">{i.name}{note && <span className={SUB}> {note}</span>}</span>{foot}</>, box = 'flex min-h-0 min-w-0 flex-col text-left';
  return <div className={box + ' ' + span}>{tap ? <button type="button" className={box + (fit ? ' flex-1' : '')} aria-label={label} aria-pressed={pressed} onClick={tap}>{body}</button> : <div className={box + (fit ? ' flex-1' : '')}>{body}</div>}{children}</div>;
}
/** Another piece for one part of the outfit. */
function Swapping({ g, k, o, at, fit, shut, set }: { g: G; k: Slot; o: Outfit; at?: Occasion; fit: boolean; shut: ReactNode; set: (id: string | null) => void }) {
  const { s } = useApp(), ctx = useMemo(() => at ? { ...g.ctx, occ: at, at: undefined } : g.ctx, [g.ctx, at]), { ready } = useChoices(k, o, ctx, g.items), l = ready.filter(i => i.id !== o[k]?.id);
  return <Place t={SLOT_NAMES[k]} tools={<>{o[k] && OPTIONAL.includes(k) && <Button variant="outline" className={MID} onClick={() => set(null)}>Take off</Button>}{shut}</>}>{l.length ? <Tiles fit={fit} many={l.length > 6}>{l.map((i, n) => <Piece key={i.id} i={i} fit={fit} span={span(Math.min(l.length, 6), n)} note={!at && g.kept.has(i.id) ? `Planned ${date(g.kept.get(i.id)!.at)}` : wornNote(i, s)} label={`Wear ${i.name}`} tap={() => set(i.id)} />)}</Tiles> : <Middle title="Nothing here" />}</Place>;
}
/** Another piece for at home, or one more. */
function HomePicking({ now, fit, shut, close }: { now?: Item; fit: boolean; shut: ReactNode; close: () => void }) {
  const { s } = useApp(), { clean, pick, off } = useHomeChoices(now, close), l = clean.filter(i => i.id !== now?.id);
  return <Place t={now ? SLOT_NAMES[slot(now)] : 'Add'} tools={<>{off && <Button variant="outline" className={MID} onClick={off}>Take off</Button>}{shut}</>}>{l.length ? <Tiles fit={fit} many={l.length > 6}>{l.map((i, n) => <Piece key={i.id} i={i} fit={fit} span={span(Math.min(l.length, 6), n)} note={wornNote(i, s)} label={`Wear ${i.name}`} tap={() => pick(i)} />)}</Tiles> : <Middle title="Nothing here" />}</Place>;
}
/** Coming home: every piece is one target that changes between Keep and Laundry. Coats and shoes go back on the hanger. */
function Coming({ o, fit, shut, close, done }: { o: Outing; fit: boolean; shut: ReactNode; close: () => void; done: () => void }) {
  const { items, to, choose, feel, setFeel, save, busy } = useSorting(o, () => { close(); done(); });
  return <Place t={o.end ? OCC[o.occ].label : 'Back home'} tools={<><Seg big label="Weather" value={feel} set={setFeel} options={[['cold', 'Too cold'], ['warm', 'Too warm']]} />{shut}</>}>
    <Tiles fit={fit}>{items.map((i, k) => { const wash = to(i) === 'basket', fixed = after(i) === 'wardrobe'; return <Piece key={i.id} i={i} fit={fit} span={span(items.length, k)} label={`${i.name}: laundry`} pressed={wash} tap={fixed ? undefined : () => choose(i, wash ? 'worn' : 'basket')} foot={<span className={'mt-1.5 flex h-13 w-full shrink-0 items-center justify-center gap-2.5 rounded-md text-base font-medium sm:text-xl ' + (wash ? 'bg-foreground text-background' : fixed ? SUB : 'border')}><Icon k={wash ? 'basket' : 'wardrobe'} size={22} />{wash ? 'Laundry' : 'Keep'}</span>} />; })}</Tiles>
    <Button disabled={busy} className={MAIN.replace('flex-1 ', '') + ' shrink-0'} onClick={save}><Icon k="ok" />Done</Button></Place>;
}

/* ---------- the laundry ---------- */
const undo = (act: ReturnType<typeof useApp>['act'], r: Run) => act('POST', '/api/laundry/basket', { ids: r.items.map(i => i.id), on: true }, 'In laundry'), empty = (act: ReturnType<typeof useApp>['act'], r: Run) => act('POST', '/api/laundry/empty', { load: r.id }, 'Emptied');
/** When the machine is done, or the day the cleaner is. */
const readyAt = (r: Run, s: State) => r.w.k === 'clean' ? dryText(r.items, s.now, s.settings) : time(Math.max(...r.items.map(i => where(i, s.now, s.settings).until ?? s.now)));
const useLaundry = (s: State, g: G) => { const runs = useMemo(() => runsOf(s), [s]), due = useMemo(() => dues(s, g.up), [s, g.up]), loads = useMemo(() => loadsOf(s, due), [s, due]); return { runs, due, loads }; };
const Pics = ({ items, className = 'h-28 w-[102px]' }: { items: Item[]; className?: string }) => <span className="flex min-w-0 gap-1 overflow-hidden">{items.slice(0, 3).map(i => <span key={i.id} className={'block min-w-0 bg-tile p-1 ' + className} title={i.name}><Pic item={i} w={240} className="size-full object-contain" /></span>)}{items.length > 3 && <span className="grid w-9 shrink-0 place-items-center text-lg">+{items.length - 3}</span>}</span>;
/** One wash, always in sight: a machine that waits to be emptied, then one that runs, then the load that is needed soonest. */
function Block({ s, g, beside, open, toggle }: { s: State; g: G; beside: boolean; open: boolean; toggle: () => void }) {
  const { act } = useApp(), { runs, loads } = useLaundry(s, g), run = runs.find(r => r.full) ?? runs.find(r => r.k === 'washing'), next = loads[0], n = loads.reduce((a, l) => a + l.w.items.length, 0), row = beside ? 'grid gap-3.5' : 'flex items-center gap-x-5 gap-y-3 max-sm:flex-wrap', words = 'min-w-0 text-lg leading-snug sm:text-[26px] sm:leading-[34px] ' + (beside ? '' : 'flex-1 max-sm:basis-full'), name = 'text-base sm:text-[22px] sm:leading-[30px] ', large = 'text-2xl font-medium sm:text-4xl sm:leading-[42px] ', go = MAIN.replace('flex-1 ', '') + (beside ? ' w-full' : ' ml-auto shrink-0');
  return <section aria-label="Laundry" className="shrink-0"><button type="button" aria-expanded={open} onClick={toggle} className="flex h-14 w-full items-center justify-between border-t text-lg sm:h-16 sm:text-2xl"><span>Laundry{n > 0 && <span className={SUB}> {n}</span>}</span><Icon k="next" size={26} /></button>
    {run?.full ? <div className={'rounded-md bg-foreground p-4 text-background ' + row}><p className={large + (beside ? '' : 'flex-1')}>{run.name} finished</p>{run.w.tumble.map((t, k) => <After key={k} t={tumbleText(t)} items={t.items} />)}{run.w.hang.length > 0 && <After t="Hang" items={run.w.hang} />}{run.w.flat.length > 0 && <After t="Lay flat" items={run.w.flat} />}<Button variant="secondary" className={go + ' bg-background text-foreground hover:bg-background/90'} onClick={() => empty(act, run)}><Icon k="ok" />Emptied</Button></div>
      : run ? <div className={row}><p className={words}><span className={name + SUB}>{run.name}, {run.w.k === 'clean' ? 'at the cleaner' : 'ready'}</span><span className={'block font-medium tabular-nums ' + (run.w.k === 'clean' ? large : 'text-5xl sm:text-7xl sm:leading-20')}>{readyAt(run, s)}</span></p><Pics items={run.items} /><Button variant="outline" className={go} onClick={() => undo(act, run)}><Icon k="undo" />Undo</Button></div>
      : next ? <div className={row}><p className={words}><span className={name + SUB}>{next.w.name}{next.due && ` by ${soon(next.due.by)}`}</span><Lines w={next.w} large={large} /></p><Pics items={next.w.items} /><Button variant="outline" className={go} aria-label={`${startWord(next.w.k)}, ${next.w.name}`} onClick={() => startLoad(act, next.w)}><Icon k={startIcon(next.w.k)} />{startWord(next.w.k)}</Button></div>
      : <p className={large + 'pt-2 pb-5'}>All clean</p>}</section>;
}
const After = ({ t, items }: { t: string; items: Item[] }) => <div className="min-w-0 text-base sm:text-[22px] sm:leading-7"><p className="mb-1.5">{tight(t)}</p><Pics items={items} className="h-[88px] w-[72px]" /></div>;
/** What to select on the machine: the programme largest, then the rest of it. */
const Lines = ({ w, large }: { w: Wash; large: string }) => { const [a, ...b] = selectOf(w), last = b.length > 2 ? b.pop() : undefined; return <><span className={'block ' + large}>{a}</span>{b.length > 0 && <span className="block">{b.join(', ')}</span>}{last && <span className="block">{last}</span>}{w.none && <span className="block text-base text-warn sm:text-xl">{w.none}</span>}</>; };
/** Every load and every run, in the place of the outfit. The name opens all the steps. */
function Loads({ s, g }: { s: State; g: G }) {
  const { act } = useApp(), { runs, due, loads } = useLaundry(s, g), [open, setOpen] = useState<string | null>(null), load = loads.find(l => l.w.id === open)?.w, run = runs.find(r => r.id === open), row = 'flex items-center gap-4 py-3.5 max-sm:flex-wrap', name = 'flex items-center gap-1 text-base sm:text-xl ' + SUB, go = MID.replace('sm:h-14', 'sm:h-20').replace('pointer-fine:h-14', 'pointer-fine:h-20') + ' w-36 shrink-0 text-base sm:w-44 sm:text-2xl!';
  return <ul className="min-h-0 flex-1 divide-y overflow-y-auto border-t [scrollbar-width:thin]">
    {runs.map(r => <li key={r.id} className={row}><button type="button" className="min-w-0 flex-1 text-left max-sm:basis-full" onClick={() => setOpen(r.id)}><span className={name}>{r.name}<Icon k="next" size={18} /></span><span className="block text-2xl font-medium sm:text-3xl">{r.full ? 'Finished' : r.k === 'washing' ? r.w.k === 'clean' ? 'At the cleaner' : `Ready ${readyAt(r, s)}` : 'Drying'}</span><span className="block text-base sm:text-[22px] sm:leading-[30px]">{dryText(r.items, s.now, s.settings)}</span></button><Pics items={r.items} className="h-22 w-18" />
      {r.full ? <Button className={go} aria-label={`Emptied, ${r.name}`} onClick={() => empty(act, r)}><Icon k="ok" />Emptied</Button> : <Button variant="outline" className={go} aria-label={`Clean, ${r.name}`} onClick={() => act('POST', '/api/laundry/dry', { ids: r.items.map(i => i.id) }, 'Clean')}><Icon k="clean" />Clean</Button>}</li>)}
    {loads.map(({ w, due: d }) => <li key={w.id} className={row}><button type="button" className="min-w-0 flex-1 text-left max-sm:basis-full" aria-label={`${w.name}, ${[settingText(w), ...dryOf(w)].join(', ')}`} onClick={() => setOpen(w.id)}><span className={name}>{w.name}{d && ` by ${soon(d.by)}`}<Icon k="next" size={18} /></span><span className="block text-base sm:text-[22px] sm:leading-[30px]"><Lines w={w} large="text-2xl font-medium sm:text-3xl" /></span></button><Pics items={w.items} className="h-22 w-18" /><Button variant="outline" className={go} aria-label={`${startWord(w.k)}, ${w.name}`} onClick={() => startLoad(act, w)}><Icon k={startIcon(w.k)} />{startWord(w.k)}</Button></li>)}
    {!loads.length && !runs.length && <li className="py-4 text-2xl font-medium">All clean</li>}
    {load && <LoadSheet key={load.id} load={load} due={due} big close={() => setOpen(null)} />}
    {run && <Sheet key={run.id} title={run.name} close={() => setOpen(null)} wide><p className="-mt-4 text-base text-muted-foreground">{dryText(run.items, s.now, s.settings)}</p><AfterWash w={run.w} big /></Sheet>}
  </ul>;
}
