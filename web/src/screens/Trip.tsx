// One trip: an outfit for each day, and beside them the packing list to tick off with what has to be washed first.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Item, Slot, Trip } from '../../../shared/types.ts';
import { DAY, SLOTS, SLOT_NAMES, after, availFor, ctxOf, pieces, skyOn, slot, tripWashes, type TripDay } from '../../../shared/logic.ts';
import { go, tryOn } from '../lib/route.ts';
import { useWide } from '../lib/wide.ts';
import { useApp } from '../lib/store.tsx';
import { able, date, daysTo, soon, wornNote } from '../lib/words.ts';
import { Empty, Icon, Pic, Sheet } from '../ui/kit.tsx';
import { TopBar } from '../ui/Bar.tsx';
import { COLUMNS, SIDE } from '../ui/Panel.tsx';
import { Page } from '../ui/Pieces.tsx';
import { PickSheet, PiecePicker } from '../ui/PiecePicker.tsx';
import { FOOT, ROW, Strip, TICK, availWords, basicId, called, copyText, dueSoon, skyText, span, suitcase, useLive, useNow, type Suitcase } from '../ui/PlanBits.tsx';
import { openAssistant } from '../ui/chat/index.tsx';
import { DaySky, dayName, tripSky } from '../ui/TripBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Checkbox } from '../ui/shadcn/checkbox.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';

export function TripScreen({ id }: { id: string }) {
  const { s } = useApp(), t = s.trips.find(x => x.id === id);
  return t ? <TripView t={t} /> : <Page><Empty title="Trip not found"><Button asChild variant="outline"><a href="#plan">Plan</a></Button></Empty></Page>;
}
/** Worn on the way instead of packed: it takes a third of a cabin bag by itself. */
const bulky = (i: Item) => ['coat', 'jacket', 'boot', 'hoodie'].includes(i.type) || ['knit', 'cardigan'].includes(i.type) && ['cable', 'waffle', 'fleece'].includes(i.texture);

function TripView({ t: saved }: { t: Trip }) {
  // Ticks show at once and are sent one after the other, so quick fingers on a slow phone never undo each other.
  const [draft, setDraft] = useState<string[] | null>(null), sent = useRef({ last: Promise.resolve() as Promise<unknown>, open: 0, packed: saved.packed }), t = useMemo(() => draft ? { ...saved, packed: draft } : saved, [saved, draft]);
  if (!sent.current.open) sent.current.packed = saved.packed;
  const { act, say } = useApp(), wide = useWide(), now = useNow(30000), s = useLive(now), c = useMemo(() => suitcase(s, t), [s, t]), can = useMemo(() => availFor(s, t.from, t.id), [s, t]), { k } = c;
  const [swap, setSwap] = useState<{ d: number; first?: Slot } | null>(null), [leave, setLeave] = useState(false), [more, setMore] = useState(false);
  const state = t.state ?? 'planned', planned = state === 'planned', away = state === 'away', done = state === 'done', here = away ? Math.max(0, Math.min(t.days - 1, -daysTo(t.from))) : -1, url = '/api/trips/' + encodeURIComponent(t.id);
  const patch = (b: Record<string, unknown>, text?: string) => act('PATCH', url, b, text);
  // Once something is in the case or chosen by hand, the other days stop moving: the list must not change under the person's hands.
  const fixed = () => Object.fromEntries(k.days.flatMap(d => d.outfit ? [[d.d, d.outfit.ids]] : []));
  const tick = (ids: string[], on: boolean, text?: string) => {
    const q = sent.current, packed = q.packed = on ? [...new Set([...q.packed, ...ids])] : q.packed.filter(x => !ids.includes(x)), swaps = !t.swaps && on ? fixed() : null; setDraft(packed); q.open++;
    const r = q.last.then(() => patch({ packed, ...(swaps && { swaps }) }, text)).then(x => { if (!--q.open) setDraft(null); return x; }); q.last = r; return r;
  };
  const everything = [...c.items.map(i => i.id), ...c.basics.map(b => basicId(b.what))], togo = c.items.filter(i => !c.ticked.has(i.id)), took = c.items.filter(i => c.ticked.has(i.id)), basicsLeft = c.basics.filter(b => !c.ticked.has(basicId(b.what)));
  // what stays at home cannot be worn there: those days are dressed again from the suitcase
  const out = async (all: boolean) => { await sent.current.last; if (await patch({ state: 'away', packed: all ? [...new Set([...t.packed, ...everything])] : t.packed, swaps: Object.fromEntries(Object.entries(fixed()).filter(([, ids]) => all || ids.every(x => c.ticked.has(x)))) }, 'Packed')) setLeave(false); };
  const leaving = () => togo.length || basicsLeft.length ? setLeave(true) : out(true), back = () => patch({ state: 'done' }, c.items.some(i => i.status === 'packed' && after(i) === 'laundry') ? 'In laundry' : 'Trip finished');
  const wx = t.temp === undefined ? null : { temp: t.temp, rain: !!t.rain }, sky = tripSky(t), washing = tripWashes(t).map(d => date(t.from + d * DAY).split(' ')[0]).join(', '), day1 = new Set(k.days[0]?.outfit?.ids);
  const copy = async () => (await copyText(plainList(t, c, wx ? skyText(wx) : ''))) ? say('Copied') : say('Copying blocked, use Print', { bad: true });
  const remove = async () => { if (await act('DELETE', url, undefined, 'Deleted')) go('plan'); };
  const day = k.days.map(d => <Day key={d.d} t={t} d={d} today={d.d === here} edit={!done} stale={k.stale.filter(x => x.d === d.d).map(x => x.item)} swap={first => setSwap({ d: d.d, first })} />);
  const menu = <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="shrink-0" aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    {planned && !!t.swaps && !t.packed.length && <DropdownMenuItem className={ROW} onSelect={() => patch({ swaps: null }, 'Shuffled')}>Reset outfits</DropdownMenuItem>}
    <DropdownMenuItem className={ROW} onSelect={copy}>Copy list</DropdownMenuItem><DropdownMenuItem className={ROW} onSelect={() => setTimeout(() => print(), 50)}>Print</DropdownMenuItem>
    <DropdownMenuItem className={ROW} variant="destructive" onSelect={remove}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>;
  const change = () => openAssistant({ about: t.id });
  const next = planned ? <Button className="shrink-0" onClick={leaving}><Icon k="luggage" size={18} />Done packing</Button> : away && <Button className="shrink-0" onClick={back}><Icon k="house" size={18} />Finish trip</Button>;
  const noteFor = (i: Item) => {
    const a = can(i), words = planned && !c.ticked.has(i.id) ? availWords(a, i) : '';
    if (words) return { text: words, isUrgent: a.k === 'no' || (a.k === 'wash' && dueSoon(a.by!, now)) };
    return { text: bulky(i) && day1.has(i.id) ? 'Wear to travel' : c.extra.has(i.id) ? 'Added' : wornNote(i, s) };
  };

  return <Page><div className={wide ? COLUMNS : ''}>
    {wide ? <div className="flex min-h-11 items-center gap-2"><Button asChild variant="ghost" size="icon" className="-ml-3"><a href="#plan" aria-label="Plan" title="Plan"><Icon k="back" /></a></Button><h1 className="mr-auto truncate text-lg font-medium">{t.place}</h1>{!done && <Button variant="outline" onClick={change}><Icon k="edit" size={18} />Change</Button>}{next}{menu}</div>
      : <TopBar alone><Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0"><a href="#plan" aria-label="Plan" title="Plan"><Icon k="back" /></a></Button><h1 className="mr-auto truncate text-base font-medium">{t.place}</h1>{!done && <Button variant="ghost" size="icon" className="shrink-0" aria-label="Change" title="Change" onClick={change}><Icon k="edit" /></Button>}{menu}</TopBar>}
    <div className="min-w-0">
      <p className="mb-3 text-sm text-muted-foreground">{[span(t.from, t.days), sky, t.how?.bag === 'hand' && 'Hand luggage', washing && `Washing on ${washing}`].filter(Boolean).join('. ')}</p>
      <h2 className="sr-only">Days</h2><ul className="divide-y border-t">{day}</ul>
    </div>
    <section aria-label={planned ? 'Packing list' : 'Packed'} className={wide ? SIDE : 'mt-4'}>
      <div className="flex min-h-11 items-center justify-between gap-3"><h2 className="font-medium">Packed <span className="font-normal text-muted-foreground">{planned ? `${c.done} of ${c.total}` : took.length}</span></h2>{planned && c.done < c.total && c.items.length > 0 && <Button variant="ghost" className="-mr-3 font-normal text-muted-foreground" onClick={() => tick(everything, true, 'Packed')}>Pack all</Button>}</div>
      <ul className="divide-y border-t">
        {c.loads.map((l, index) => <li key={l.w.id} className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0"><span className="block">{index ? l.w.name : 'Wash first'}</span><span className={'block text-[13px] ' + (dueSoon(l.by, now) ? 'text-destructive' : 'text-muted-foreground')}>{l.w.items.map(i => i.name).join(', ')}, by {soon(l.by)}</span></span>{!index && <Button asChild variant="outline"><a href="#laundry"><Icon k="washing" size={18} />Laundry</a></Button>}</li>)}
        {c.late.map(i => <li key={i.id} className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm"><span>{i.name}<span className="block text-[13px] text-destructive">Not ready</span></span><Button variant="outline" size="sm" aria-label={`Swap ${i.name}`} onClick={() => { const d = k.days.find(x => x.outfit?.ids.includes(i.id)); if (d) setSwap({ d: d.d, first: slot(i) }); }}>Swap</Button></li>)}
        {(planned ? c.items : took).map(i => <Packed key={i.id} i={i} note={noteFor(i)} on={c.ticked.has(i.id)} tick={planned ? on => tick([i.id], on) : undefined} />)}
      </ul>
      {planned && !c.items.length && <Empty title="Nothing to pack">{!s.items.length && <Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button>}</Empty>}
      {planned && <><Button variant="outline" className="mt-2 w-full" onClick={() => setMore(true)}><Icon k="plus" size={18} />Add</Button>
        <h3 className="mt-5 mb-1 text-sm font-medium">Basics</h3><ul className="divide-y border-t">{c.basics.map(b => <li key={b.what}><label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-normal"><Checkbox className={TICK} checked={c.ticked.has(basicId(b.what))} onCheckedChange={v => tick([basicId(b.what)], !!v)} />{b.name}</label></li>)}</ul></>}
    </section>
    </div>
    {!wide && next && <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-6 grid border-t bg-background px-4 py-3">{next}</div>}
    {swap && <PiecePicker title={date(k.days[swap.d].at)} start={k.days[swap.d].outfit?.o ?? {}} first={swap.first} ctx={ctxOf(s, k.days[swap.d].occ, k.days[swap.d].at, skyOn(t, swap.d) ?? wx ?? { temp: 15 })} avail={i => away ? i.status === 'packed' ? { k: 'yes' } : { k: 'no' } : can(i)} close={() => setSwap(null)} save={ids => patch({ swaps: { ...fixed(), [swap.d]: ids } }, 'Saved')} />}
    {leave && <Sheet title={`${togo.length + basicsLeft.length} not packed`} close={() => setLeave(false)}>{togo.length > 0 && <Strip items={togo} big />}{basicsLeft.length > 0 && <p className="text-sm">{basicsLeft.map(b => b.name).join(', ')}</p>}<div className={FOOT}>{c.done > 0 && <Button variant="outline" onClick={() => out(false)}>Leave out</Button>}<Button onClick={() => out(true)}><Icon k="all" />Pack all</Button></div></Sheet>}
    {more && <PickSheet title="Add to packing list" items={s.items.filter(i => !c.items.some(x => x.id === i.id) && can(i).k !== 'no').sort((a, b) => SLOTS.indexOf(slot(a)) - SLOTS.indexOf(slot(b)))} line={i => { const a = can(i); return { t: availWords(a, i), red: a.k === 'wash' && dueSoon(a.by!, now) }; }} close={() => setMore(false)} save={ids => tick(ids, true)} />}
    <Paper><Printed t={t} c={c} wx={sky} /></Paper>
  </Page>;
}

/** One piece of the list, ticked once it is in the suitcase. */
function Packed({ i, on, tick, note }: { i: Item; on: boolean; tick?: (on: boolean) => void; note: { text: string; isUrgent?: boolean } }) {
  const isDone = !!tick && on;
  return <li><label className={'flex min-h-14 items-center gap-3 py-1 text-sm font-normal' + (tick ? ' cursor-pointer' : '')}>
    {tick && <Checkbox className={TICK} aria-label={i.name} checked={on} onCheckedChange={v => tick(!!v)} />}
    <span className={'block h-[46px] w-[38px] shrink-0 bg-tile p-0.5' + (isDone ? ' opacity-40' : '')}><Pic item={i} w={160} alt="" className="size-full object-contain [&.photo]:object-cover" /></span>
    <span className={'min-w-0 flex-1 truncate' + (isDone ? ' text-muted-foreground' : '')}>{i.name}</span>
    <span className={'shrink-0 text-[13px] ' + (note.isUrgent ? 'text-destructive' : 'text-muted-foreground')}>{note.text}</span></label></li>;
}
/** What a day is for and what to wear on it. Each picture opens the choice for that piece. */
function Day({ t, d, today, edit, stale, swap }: { t: Trip; d: TripDay; today: boolean; edit: boolean; stale: Item[]; swap: (first?: Slot) => void }) {
  const { s } = useApp(), name = date(d.at), items = d.outfit ? pieces(d.outfit.o) : [];
  const box = 'block h-18 min-w-0 max-w-15 flex-1 bg-tile p-1 sm:h-[102px] sm:max-w-21';
  const picture = (i: Item) => <Pic item={i} w={240} alt="" className="size-full object-contain [&.photo]:object-cover" />;
  return <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[172px_minmax(0,1fr)_auto]">
    <div className="col-span-2 flex items-baseline justify-between gap-3 sm:col-span-1 sm:block"><h3 className="text-[15px] font-medium">{today ? 'Today' : name}</h3><p className="flex items-center gap-2 text-sm text-muted-foreground"><DaySky t={t} d={d.d} /><span className="truncate">{dayName(t, d)}</span></p></div>
    {items.length ? <div role="group" aria-label={`Outfit, ${name}`} className="flex gap-1">{items.map(i => edit ? <button type="button" key={i.id} className={box + ' hover:opacity-70'} aria-label={`Swap ${i.name}`} title={i.name} onClick={() => swap(slot(i))}>{picture(i)}</button> : <span key={i.id} className={box} title={i.name}>{picture(i)}</span>)}</div>
      : <p className="text-sm text-muted-foreground">No outfit</p>}
    {items.length > 0 && able(s, 'tryon') && <Button asChild variant="outline" className="max-sm:size-11 max-sm:border-0 max-sm:bg-transparent max-sm:p-0"><a href={tryOn(items)} aria-label={`Try on, ${name}`}><Icon k="person" size={18} /><span className="max-sm:hidden">Try on</span></a></Button>}
    {stale.length > 0 && <p className="col-span-full text-[13px] text-warn sm:col-start-2">Not fresh: {stale.map(called).join(', ')}</p>}
    {edit && !items.length && <Button variant="outline" size="sm" aria-label={`Choose items, ${name}`} onClick={() => swap()}>Choose items</Button>}</li>;
}

const line = (i: Item) => [i.name, i.colour && !i.name.toLowerCase().includes(i.colour.toLowerCase()) ? i.colour.toLowerCase() : '', i.brand].filter(Boolean).join(', ');
const grouped = (c: Suitcase) => [...[...Map.groupBy(c.items, slot)].map(([k, a]) => [SLOT_NAMES[k], a.map(i => [i.id, line(i)])] as const), ['Basics', c.basics.map(b => [basicId(b.what), b.name])] as const];
const wearing = (d: TripDay) => d.outfit ? pieces(d.outfit.o).map(called).join(', ') : 'No outfit';
const plainList = (t: Trip, c: Suitcase, wx: string) => [`${t.place}, ${span(t.from, t.days)}${wx && `, ${wx}`}`, '', ...grouped(c).flatMap(([g, a]) => [g, ...a.map(([id, x]) => `[${c.ticked.has(id) ? 'x' : ' '}] ${x}`), '']), 'Days', ...c.k.days.map(d => `${date(d.at)}, ${dayName(t, d).toLowerCase()}: ${wearing(d)}`)].join('\n');

/** Shown on paper instead of the app. */
function Paper({ children }: { children: ReactNode }) {
  useEffect(() => { const c = 'print:[&>*:not([data-paper])]:hidden!'; document.body.classList.add(c); return () => document.body.classList.remove(c); }, []);
  return createPortal(<div data-paper aria-hidden="true" className="hidden bg-white text-[11pt] leading-snug text-black print:block">{children}</div>, document.body);
}
/** Boxes to tick with a pen. */
function Printed({ t, c, wx }: { t: Trip; c: Suitcase; wx: string }) {
  return <><h1 className="text-[20pt] font-medium">{t.place}</h1><p>{span(t.from, t.days)}{wx && `, ${wx}`}</p>
    <div className="mt-5 columns-2 gap-10">{grouped(c).map(([g, a]) => <section key={g} className="mb-4 break-inside-avoid"><h2 className="mb-1 font-medium">{g}</h2><ul>{a.map(([id, x]) => <li key={id} className="flex gap-2 py-0.5"><span className="mt-[2pt] grid size-[10pt] shrink-0 place-items-center border border-black text-[8pt] leading-none">{c.ticked.has(id) ? '✓' : ''}</span>{x}</li>)}</ul></section>)}</div>
    <h2 className="mt-4 mb-1 font-medium">Days</h2><table className="w-full"><tbody>{c.k.days.map(d => <tr key={d.d} className="break-inside-avoid border-t border-neutral-300 align-top"><th className="py-1 pr-4 text-left font-normal whitespace-nowrap">{date(d.at)}</th><td className="py-1 pr-4 whitespace-nowrap">{dayName(t, d)}</td><td className="py-1">{wearing(d)}</td></tr>)}</tbody></table></>;
}
