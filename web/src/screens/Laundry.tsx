// What to wash and by when, what is in the machine and what is worn. The first load is open: beside the list, or in it on a phone.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Item } from '../../../shared/types.ts';
import { after, isWorn, upcoming, where } from '../../../shared/logic.ts';
import { selectOf, type Wash } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { useWide } from '../lib/wide.ts';
import { date, statusText } from '../lib/words.ts';
import { TopBar } from '../ui/Bar.tsx';
import { Empty, Icon, Pic } from '../ui/kit.tsx';
import { LoadBody, machineDone, RunBody, runText } from '../ui/LoadPanel.tsx';
import { COLUMNS, SIDE } from '../ui/Panel.tsx';
import { PickSheet } from '../ui/PiecePicker.tsx';
import { Page, ToLaundry } from '../ui/Pieces.tsx';
import { Deadline, tight, useLive, useNow } from '../ui/PlanBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { dues, loadsOf, pileOf, runsOf, type Load, type Run } from '../ui/suggest.ts';
import { MachinePage } from './Machine.tsx';

/** #laundry-settings, #laundry-machine and #laundry-dryer are the page of the machine. Anything else after #laundry- is a load. */
export function Laundry({ id }: { id: string }) {
  if (id === 'settings' || id === 'machine') return <MachinePage />;
  if (id === 'dryer') return <MachinePage of="dryer" />;
  return <Loads key={id} first={id} />;
}

type Entry = { id: string; name: string; items: Item[]; wash: Wash; run?: Run; load?: Load };
const asEntry = { run: (run: Run): Entry => ({ id: run.id, name: run.name, items: run.items, wash: run.w, run }), load: (load: Load): Entry => ({ id: load.w.id, name: load.w.name, items: load.w.items, wash: load.w, load }) };
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
/** "Dark Care, 30°, 1 h 45": enough to tell the loads apart. The spin speed is beside it. */
const shortSetting = (wash: Wash) => tight(selectOf(wash).filter(part => !/rpm|spin/i.test(part)).join(', '));
const Pictures = ({ items, max, className }: { items: Item[]; max: number; className: string }) => <span className="flex min-w-0 gap-1">{items.slice(0, max).map(item => <span key={item.id} title={item.name} className={'block shrink-0 bg-tile p-1 ' + className}><Pic item={item} w={240} alt="" className="size-full object-contain [&.photo]:object-cover" /></span>)}{items.length > max && <span className="grid w-7 shrink-0 place-items-center text-[13px] text-muted-foreground">+{items.length - max}</span>}</span>;

function Loads({ first }: { first: string }) {
  const { act } = useApp();
  const wide = useWide();
  const clock = useNow();
  const live = useLive(clock);
  // whichever is later: the clock here ticks every few seconds, the state is as new as the last change
  const now = Math.max(clock, live.now);
  const s = useMemo(() => ({ ...live, now }), [live, now]);
  const [chosen, choose] = useState<string | null>(first || null);
  const [isAdding, setAdding] = useState(false);
  const { due, kept } = useMemo(() => {
    const coming = upcoming(s, 10);
    // promised to a plan while this is their last clean wear: washing them now could make them late
    return { due: dues(s, coming), kept: new Map(coming.flatMap(planned => planned.reserve.map(id => [id, planned.plan.at] as const)).reverse()) };
  }, [s]);
  const loads = useMemo(() => loadsOf(s, due), [s, due]);
  const runs = useMemo(() => runsOf(s, now), [s, now]);
  const worn = useMemo(() => pileOf(s), [s]);
  const inMachine = runs.filter(run => run.k === 'washing' || run.full);
  const entries = [...inMachine.map(asEntry.run), ...loads.map(asEntry.load), ...runs.filter(run => !inMachine.includes(run)).map(asEntry.run)];
  const busy = runs.filter(run => run.k === 'washing' && !['clean', 'hand', 'wipe'].includes(run.w.k)).map(run => machineDone(run, s));
  const open = chosen === '' ? undefined : entries.find(entry => entry.id === chosen) ?? entries[0];
  const pieces = loads.reduce((count, load) => count + load.w.items.length, 0);
  const heading = loads.length ? `${plural(pieces, 'piece', 'pieces')}, ${plural(loads.length, 'wash', 'washes')}` : 'Laundry';
  const isWashDay = s.settings.washDays.includes(new Date(now).getDay());

  const body = (entry: Entry) => entry.run ? <RunBody key={entry.id} run={entry.run} s={s} emptied={() => choose(entry.id)} done={() => choose(null)} />
    : <LoadBody key={entry.id} load={entry.wash} due={entry.load?.due} worn={worn} freeAt={busy.length ? Math.max(...busy) : undefined} done={() => choose(null)} />;
  const status = (entry: Entry) => entry.run ? <span className="text-[13px]">{runText(entry.run, s)}</span> : <Deadline w={entry.wash} by={entry.load?.due?.by} />;
  const wornNote = (item: Item) => kept.has(item.id) ? `Needed ${date(kept.get(item.id)!)}` : item.wears > 0 ? `Worn ${item.wears}×` : statusText(item, s.settings);
  const isEmpty = !entries.length && !worn.length;

  return <Page><div className={wide && open ? COLUMNS : ''}>
    {wide ? <div className="mb-3 flex min-h-11 items-center gap-2"><h1 className="text-base font-medium">{heading}</h1>{isWashDay && <p className="text-sm text-muted-foreground">Wash day</p>}<Button asChild variant="outline" className="ml-auto"><a href="#laundry-settings"><Icon k="sliders" size={18} />Machine</a></Button><Button variant="outline" aria-label="Add clothes" disabled={!s.items.length} onClick={() => setAdding(true)}><Icon k="plus" size={18} />Add</Button></div>
      : <TopBar><h1 className="mr-auto truncate text-base font-medium">{heading}</h1><Button asChild variant="ghost" size="icon" className="shrink-0"><a href="#laundry-settings" aria-label="Machine" title="Machine"><Icon k="sliders" /></a></Button><Button variant="ghost" size="icon" className="shrink-0" aria-label="Add clothes" title="Add clothes" disabled={!s.items.length} onClick={() => setAdding(true)}><Icon k="plus" /></Button></TopBar>}
    <div className="grid min-w-0 gap-8">
      {isEmpty && <Empty title={s.items.length ? 'All clean' : 'No clothes yet'}>{!s.items.length && <Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button>}</Empty>}
      {entries.length > 0 && <ul className={'divide-y ' + (wide ? 'border-y' : 'border-b')} aria-label="Loads">
        {entries.map(entry => wide ? <WideRow key={entry.id} entry={entry} isOpen={entry === open} status={status(entry)} open={() => choose(entry.id)} />
          : <PhoneRow key={entry.id} entry={entry} isOpen={entry === open} status={status(entry)} toggle={() => choose(entry === open ? '' : entry.id)}>{entry === open && body(entry)}</PhoneRow>)}
        {!s.machine && <li className="flex min-h-15 items-center gap-3 py-2 text-sm"><Icon k="washing" /><span className="flex-1">Washing machine</span><Button asChild variant="outline"><a href="#laundry-machine" aria-label="Add washing machine">Add</a></Button></li>}
      </ul>}
      {worn.length > 0 && <Worn items={worn} note={wornNote} />}
    </div>
    {wide && open && <section className={SIDE + ' grid gap-3'} aria-label={open.name}><h2 className="flex min-h-11 items-center text-lg font-medium">{open.name}</h2>{body(open)}</section>}
  </div>
    {isAdding && <PickSheet title="Add to laundry" items={s.items.filter(item => where(item, now, s.settings).k === 'ready' && after(item) !== 'wardrobe').sort((a, b) => +isWorn(b, now, s.settings) - +isWorn(a, now, s.settings) || (b.last ?? 0) - (a.last ?? 0))} line={item => ({ t: kept.has(item.id) ? wornNote(item) : statusText(item, s.settings) })} close={() => setAdding(false)} save={ids => act('POST', '/api/laundry/basket', { ids, on: true }, 'In laundry')} />}
  </Page>;
}

function WideRow({ entry, isOpen, status, open }: { entry: Entry; isOpen: boolean; status: ReactNode; open: () => void }) {
  return <li><button type="button" aria-pressed={isOpen} onClick={open} className={'grid min-h-[103px] w-full grid-cols-[minmax(150px,240px)_minmax(0,1fr)_auto] items-center gap-x-4 px-3 py-3 text-left hover:bg-card ' + (isOpen ? 'bg-card' : '')}>
    <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{entry.name}</span><span className="block text-sm text-muted-foreground">{shortSetting(entry.wash)}</span></span>
    <Pictures items={entry.items} max={4} className="h-[78px] w-16" /><span className="max-w-32 text-right">{status}</span></button></li>;
}
function PhoneRow({ entry, isOpen, status, toggle, children }: { entry: Entry; isOpen: boolean; status: ReactNode; toggle: () => void; children: ReactNode }) {
  const row = useRef<HTMLLIElement>(null);
  const wasOpen = useRef(isOpen);
  // the one that was open above it closes, which would push this one out of sight
  useEffect(() => { if (isOpen && !wasOpen.current) row.current?.scrollIntoView({ block: 'start' }); wasOpen.current = isOpen; }, [isOpen]);
  return <li ref={row} className={'scroll-mt-16' + (isOpen ? ' pb-5' : '')}>
    <button type="button" aria-expanded={isOpen} onClick={toggle} className="flex min-h-[72px] w-full items-center justify-between gap-3 py-2 text-left"><span className="min-w-0 flex-1"><span className="block truncate text-base font-medium">{entry.name}</span>{!(isOpen && entry.load) && status}</span>{!isOpen && <Pictures items={entry.items} max={3} className="h-14 w-11 p-0.5!" />}</button>
    {children}</li>;
}
const FEW = 6;
function Worn({ items, note }: { items: Item[]; note: (item: Item) => string }) {
  const [showsAll, setShowsAll] = useState(false);
  return <section aria-label="Worn, not in the laundry"><h2 className="mb-3 text-base font-medium">Worn, not in the laundry</h2>
    <ul className="grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(140px,1fr))]">{(showsAll ? items : items.slice(0, FEW)).map(item => <li key={item.id} className="min-w-0 text-[13px] leading-[18px]">
      <a href={'#item-' + encodeURIComponent(item.id)} className="block no-underline"><span className="mb-2 block h-32 bg-tile p-2.5 lg:h-[150px]"><Pic item={item} w={480} alt="" className="size-full object-contain [&.photo]:object-cover" /></span><span className="block truncate lg:text-sm">{item.name}</span></a>
      <span className="mb-2 block truncate text-muted-foreground">{note(item)}</span><ToLaundry i={item} size="default" className="w-full px-0!" /></li>)}</ul>
    {items.length > FEW && !showsAll && <Button variant="outline" className="mt-5" onClick={() => setShowsAll(true)}>Show all</Button>}</section>;
}
