// One trip: what to wash first, the packing list to tick off, and an outfit for each day.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Item, Slot, Trip } from '../../../shared/types.ts';
import { DAY, SLOTS, SLOT_NAMES, after, availFor, ctxOf, pieces, skyOn, slot, tripWashes, type TripDay } from '../../../shared/logic.ts';
import { go } from '../lib/route.ts';
import { useApp } from '../lib/store.tsx';
import { date, daysTo, n } from '../lib/words.ts';
import { Empty, Icon, Sheet } from '../ui/kit.tsx';
import { Head, Page } from '../ui/Pieces.tsx';
import { PickBox, PickSheet, PiecePicker } from '../ui/PiecePicker.tsx';
import { DOTS, FOOT, LoadRow, ROW, Strip, TICK, availWords, basicId, called, copyText, dueSoon, skyText, span, suitcase, useLive, useNow, type Suitcase } from '../ui/PlanBits.tsx';
import { startLoad } from '../ui/suggest.ts';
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

const GRID = 'grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7';

function TripView({ t: saved }: { t: Trip }) {
  // Ticks show at once and are sent one after the other, so quick fingers on a slow phone never undo each other.
  const [draft, setDraft] = useState<string[] | null>(null), sent = useRef({ last: Promise.resolve() as Promise<unknown>, open: 0, packed: saved.packed }), t = useMemo(() => draft ? { ...saved, packed: draft } : saved, [saved, draft]);
  if (!sent.current.open) sent.current.packed = saved.packed;
  const { act, say } = useApp(), now = useNow(30000), s = useLive(now), c = useMemo(() => suitcase(s, t), [s, t]), can = useMemo(() => availFor(s, t.from, t.id), [s, t]), { k } = c;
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
  const days = <section><Head title={away ? 'Outfits' : 'Days'} note={washing && `Washing on ${washing}`} /><ul className="divide-y border-y">{k.days.map(d => <Day key={d.d} t={t} d={d} today={d.d === here} edit={!done} stale={k.stale.filter(x => x.d === d.d).map(x => x.item)} swap={first => setSwap({ d: d.d, first })} />)}</ul></section>;

  return <Page>
    <a href="#plan" className="-ml-1 mb-1 inline-flex h-11 items-center gap-1 text-[13px] text-muted-foreground no-underline hover:text-foreground pointer-fine:h-9"><Icon k="back" size={16} />Plan</a>
    <div className="mb-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4"><h1 className="text-2xl font-medium max-sm:col-span-2">{t.place}</h1><p className="col-span-2 row-start-2 text-sm text-muted-foreground">{[span(t.from, t.days), sky, t.how?.bag === 'hand' && 'Hand luggage'].filter(Boolean).join(' · ')}</p>
      <div className="col-start-2 row-start-1 flex items-center gap-2 max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-3">{!done && <Button variant="outline" size="sm" onClick={() => openAssistant({ about: t.id })}><Icon k="edit" />Change</Button>}{planned && <Button size="sm" onClick={leaving}><Icon k="luggage" />Done packing</Button>}{away && <Button size="sm" onClick={back}><Icon k="house" />Finish trip</Button>}
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className={DOTS} aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{planned && !!t.swaps && !t.packed.length && <DropdownMenuItem className={ROW} onSelect={() => patch({ swaps: null }, 'Shuffled')}>Reset outfits</DropdownMenuItem>}<DropdownMenuItem className={ROW} onSelect={copy}>Copy list</DropdownMenuItem><DropdownMenuItem className={ROW} onSelect={() => setTimeout(() => print(), 50)}>Print</DropdownMenuItem><DropdownMenuItem className={ROW} variant="destructive" onSelect={remove}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></div>
    <div className="grid gap-12">
      {(c.loads.length > 0 || c.late.length > 0) && <section><Head title="Laundry" /><ul className="divide-y border-y">{c.loads.map(l => { const now = l.w.items.filter(i => i.status === 'basket'); return <LoadRow key={l.w.id} w={l.w} by={l.by} start={now.length ? () => startLoad(act, { ...l.w, items: now }) : undefined} />; })}
        {c.late.map(i => <li key={i.id} className="flex items-center gap-4 py-4"><Strip items={[i]} big /><p className="flex-1 text-sm">{i.name}<span className="block text-[13px] text-destructive">Not ready</span></p><Button variant="outline" size="sm" aria-label={`Swap ${i.name}`} onClick={() => { const d = k.days.find(x => x.outfit?.ids.includes(i.id)); if (d) setSwap({ d: d.d, first: slot(i) }); }}>Swap</Button></li>)}</ul></section>}
      {away && days}
      <section><Head title={planned ? 'Packing list' : 'Packed'} note={planned ? `${c.done} of ${c.total}` : took.length}>{planned && <>{c.done < c.total && c.items.length > 0 && <Button variant="outline" size="sm" onClick={() => tick(everything, true, 'Packed')}><Icon k="all" />Pack all</Button>}<Button variant="outline" size="sm" onClick={() => setMore(true)}><Icon k="plus" size={16} />Add</Button></>}</Head>
        {!planned ? <div className={GRID}>{took.map(i => <PickBox key={i.id} i={i} />)}</div>
          : c.items.length ? <div className={GRID}>{c.items.map(i => { const on = c.ticked.has(i.id), a = can(i), w = on ? '' : availWords(a, i); return <PickBox key={i.id} i={i} on={on} fade tap={() => tick([i.id], !on)} red={!!w && (a.k === 'no' || a.k === 'wash' && dueSoon(a.by!, now))} line={w || (bulky(i) && day1.has(i.id) ? 'Wear to travel' : c.extra.has(i.id) ? 'Added' : n(k.worn[i.id] ?? 0, 'day'))} />; })}</div>
            : <Empty title="Nothing to pack">{!s.items.length && <Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button>}</Empty>}
        {planned && <div className="mt-10"><h3 className="mb-1 text-sm font-medium">Basics</h3><ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">{c.basics.map(b => <li key={b.what}><label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-normal"><Checkbox className={TICK} checked={c.ticked.has(basicId(b.what))} onCheckedChange={v => tick([basicId(b.what)], !!v)} />{b.name}</label></li>)}</ul></div>}</section>
      {!away && days}
    </div>
    {swap && <PiecePicker title={date(k.days[swap.d].at)} start={k.days[swap.d].outfit?.o ?? {}} first={swap.first} ctx={ctxOf(s, k.days[swap.d].occ, k.days[swap.d].at, skyOn(t, swap.d) ?? wx ?? { temp: 15 })} avail={i => away ? i.status === 'packed' ? { k: 'yes' } : { k: 'no' } : can(i)} close={() => setSwap(null)} save={ids => patch({ swaps: { ...fixed(), [swap.d]: ids } }, 'Saved')} />}
    {leave && <Sheet title={`${togo.length + basicsLeft.length} not packed`} close={() => setLeave(false)}>{togo.length > 0 && <Strip items={togo} big />}{basicsLeft.length > 0 && <p className="text-sm">{basicsLeft.map(b => b.name).join(', ')}</p>}<div className={FOOT}>{c.done > 0 && <Button variant="outline" onClick={() => out(false)}>Leave out</Button>}<Button onClick={() => out(true)}><Icon k="all" />Pack all</Button></div></Sheet>}
    {more && <PickSheet title="Add to packing list" items={s.items.filter(i => !c.items.some(x => x.id === i.id) && can(i).k !== 'no').sort((a, b) => SLOTS.indexOf(slot(a)) - SLOTS.indexOf(slot(b)))} line={i => { const a = can(i); return { t: availWords(a, i), red: a.k === 'wash' && dueSoon(a.by!, now) }; }} close={() => setMore(false)} save={ids => tick(ids, true)} />}
    <Paper><Printed t={t} c={c} wx={sky} /></Paper>
  </Page>;
}

/** What a day is for and what to wear on it. Each picture opens the choice for that piece. */
function Day({ t, d, today, edit, stale, swap }: { t: Trip; d: TripDay; today: boolean; edit: boolean; stale: Item[]; swap: (first?: Slot) => void }) {
  const name = date(d.at), items = d.outfit ? pieces(d.outfit.o) : [];
  return <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-4 sm:grid-cols-[13rem_minmax(0,1fr)_auto]"><div className="max-sm:col-span-2 flex items-baseline justify-between gap-4 sm:block"><h3 className={'text-sm ' + (today ? 'font-medium' : 'font-normal')}>{today ? 'Today' : name} <span className="block text-[13px] font-normal text-muted-foreground">{dayName(t, d)}</span></h3><div className="sm:mt-1"><DaySky t={t} d={d.d} /></div></div>
    {items.length ? <Strip items={items} fit big pick={edit ? i => swap(slot(i)) : undefined} className="max-sm:col-span-2" /> : <p className="text-sm text-muted-foreground max-sm:col-span-1">No outfit</p>}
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
