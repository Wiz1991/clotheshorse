// What to wash and by when, what is in the machine, what is worn. A load opens to show and change exactly what is in it.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Item, Settings } from '../../../shared/types.ts';
import { after, dryClean, dryText, dryWhen, loadOf, isWorn, upcoming, where } from '../../../shared/logic.ts';
import { dryOf, washes } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { useList } from '../lib/list.ts';
import { go } from '../lib/route.ts';
import { date, statusText, time } from '../lib/words.ts';
import { Empty, Icon, Sheet } from '../ui/kit.tsx';
import { Box, Boxes, Controls, Head, Page } from '../ui/Pieces.tsx';
import { dues, loadsOf, pileOf, runsOf, startLoad, type Run } from '../ui/suggest.ts';
import { AfterWash, Line, LoadSheet, Quiet } from '../ui/WashBits.tsx';
import { MachineSheet, NAMES, calledMachine, type Which } from '../ui/Machine.tsx';
import { PickSheet } from '../ui/PiecePicker.tsx';
import { FOOT, LOAD, LOAD_PICS, LoadRow, Strip, useLive, useNow } from '../ui/PlanBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Progress } from '../ui/shadcn/progress.tsx';
import { Switch } from '../ui/shadcn/switch.tsx';

/** What is open: the settings, or a machine that was opened from there or from the list. #laundry-settings, #laundry-machine and #laundry-dryer lead straight to them. */
type Setup = { k: 'settings' } | { k: 'machine'; of: Which; back: boolean } | null;
const asked = (id: string): Setup => id === 'settings' ? { k: 'settings' } : id === 'machine' || id === 'dryer' ? { k: 'machine', of: id, back: false } : null;

export function Laundry({ id }: { id: string }) {
  const { act } = useApp(), now = useNow(), s = useLive(now), st = s.settings, [open, setOpen] = useState<{ load: string } | { run: string } | null>(null), [adding, setAdding] = useState(false), [all, setAll] = useState(false), [setup, setSetup] = useState<Setup>(() => asked(id)), at = (i: Item) => where(i, now, st).k;
  useEffect(() => setSetup(asked(id)), [id]); const done = () => { setSetup(null); if (id) go('laundry'); };
  // promised to a plan while this is their last clean wear: washing them now could make them late
  const { due, kept } = useMemo(() => { const up = upcoming(s, 10); return { due: dues(s, up), kept: new Map(up.flatMap(p => p.reserve.map(id => [id, p.plan.at] as const)).reverse()) }; }, [s]);
  const basket = s.items.filter(i => at(i) === 'basket'), loads = useMemo(() => loadsOf(s, due), [s, due]);
  const runs = useMemo(() => runsOf(s, now), [s, now]), washDay = st.washDays.includes(new Date(now).getDay());
  const worn = useMemo(() => pileOf(s), [s]);
  const needed = (i: Item) => kept.has(i.id) ? `Needed ${date(kept.get(i.id)!)}` : statusText(i, st);
  const load = open && 'load' in open ? loads.find(l => l.w.id === open.load)?.w : undefined, run = open && 'run' in open ? runs.find(r => r.id === open.run) : undefined;
  const boxes = (l: Item[]) => <Boxes row five first={!all}>{l.map(i => <Box key={i.id} i={i} row line={kept.has(i.id) ? needed(i) : i.colour}><Controls i={i} only={dryClean(i) ? ['basket'] : ['basket', 'washing']} /></Box>)}</Boxes>;

  if (!s.items.length) return <Page><div className="flex min-h-11 items-center"><h1 className="text-2xl font-medium">Laundry</h1></div><Empty title="No clothes yet"><Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button></Empty></Page>;
  return <Page>
    <div className="mb-4 flex min-h-11 items-center justify-between gap-3"><div className="flex min-w-0 flex-wrap items-baseline gap-x-3"><h1 className="text-2xl font-medium">Laundry</h1>{(basket.length > 0 || washDay) && <p className="text-sm text-muted-foreground">{[basket.length || '', washDay && 'Wash day'].filter(Boolean).join(' · ')}</p>}</div>
      <div className="flex shrink-0 items-center gap-1"><Button variant="outline" size="sm" aria-label="Add clothes" onClick={() => setAdding(true)}><Icon k="plus" size={16} />Add</Button><Button variant="ghost" size="icon" className="-mr-2.5" aria-label="Laundry settings" title="Laundry settings" onClick={() => setSetup({ k: 'settings' })}><Icon k="sliders" /></Button></div></div>
    {!loads.length && !runs.length && !worn.length ? <Empty title="All clean" /> : <div className="grid gap-12">
      {loads.length > 0 && <ul className="divide-y border-y" aria-label="Loads">{loads.map(l => <LoadRow key={l.w.id} w={l.w} by={l.due?.by} why={l.due?.for} open={() => setOpen({ load: l.w.id })} start={() => startLoad(act, l.w)} />)}
        {!s.machine && <li className="flex min-h-15 items-center gap-3 py-2 text-sm"><Icon k="washing" /><span className="flex-1">Washing machine</span><Button variant="outline" size="sm" aria-label="Add washing machine" onClick={() => setSetup({ k: 'machine', of: 'machine', back: false })}>Add</Button></li>}</ul>}
      {(['washing', 'drying'] as const).map(k => { const l = runs.filter(r => r.k === k); return l.length > 0 && <section key={k}><Head title={k === 'washing' ? 'Washing' : 'Drying'} /><ul className="divide-y border-y">{l.map(r => <Running key={r.id} run={r} now={now} open={() => setOpen({ run: r.id })} />)}</ul></section>; })}
      {worn.length > 0 && <section><Head title="Worn" note={worn.length} />{boxes(all ? worn : worn.slice(0, 6))}{worn.length > 5 && !all && <Button variant="outline" size="sm" className={'mt-5' + (worn.length === 6 ? ' sm:max-lg:hidden' : '')} onClick={() => setAll(true)}>Show all</Button>}</section>}
    </div>}
    {load && <LoadSheet key={load.id} load={load} due={due} more={load.cls ? worn.filter(i => loadOf(i) === load.k && washes([...load.items, i], s.machine, st).length === 1) : []} line={needed} close={() => setOpen(null)} />}
    {setup?.k === 'settings' && <LaundrySettings edit={of => setSetup({ k: 'machine', of, back: true })} close={done} />}
    {setup?.k === 'machine' && <MachineSheet key={setup.of} of={setup.of} close={() => setup.back ? setSetup({ k: 'settings' }) : done()} />}
    {run && <RunSheet run={run} now={now} close={() => setOpen(null)} />}
    {adding && <PickSheet title="Add to laundry" items={s.items.filter(i => at(i) === 'ready' && after(i) !== 'wardrobe').sort((a, b) => +isWorn(b, now, st) - +isWorn(a, now, st) || (b.last ?? 0) - (a.last ?? 0))} line={i => ({ t: needed(i) })} close={() => setAdding(false)} save={ids => act('POST', '/api/laundry/basket', { ids, on: true }, 'In laundry')} />}
  </Page>;
}
/** When it is out of the machine, when it is dry. */
function times(items: Item[], now: number, st: Parameters<typeof where>[2], cleaner: boolean) {
  const w = items.map(i => where(i, now, st)), out = w.find(x => x.k === 'washing')?.until, last = Math.max(...w.map(x => x.ready ?? now)), text = dryText(items, now, st);
  return { out, last, text: out && !cleaner ? `Until ${time(out)}, ${text[0].toLowerCase()}${text.slice(1)}` : text };
}
const clean = (act: ReturnType<typeof useApp>['act'], items: Item[]) => act('POST', '/api/laundry/dry', { ids: items.map(i => i.id) }, 'Clean');
function Running({ run: { items, w, name, k }, now, open }: { run: Run; now: number; open: () => void }) {
  const { s, act } = useApp(), dry = dryOf(w, k === 'drying');
  return <li className={LOAD}><button type="button" className="group flex min-h-11 flex-col justify-center text-left max-sm:col-span-2" onClick={open}><span className="flex items-center gap-1 text-sm font-medium underline-offset-4 group-hover:underline">{name}<Icon k="next" size={16} /></span><span className="block text-sm">{times(items, now, s.settings, w.k === 'clean').text}</span>{dry.length > 0 && <span className="flex flex-wrap gap-x-3 text-[13px] text-muted-foreground">{dry.map(t => <span key={t}>{t}</span>)}</span>}</button>
    <Strip items={items} big className={LOAD_PICS} /><Button variant="outline" size="sm" aria-label={`Clean, ${name}`} onClick={() => clean(act, items)}><Icon k="clean" />Clean</Button></li>;
}
function RunSheet({ run: { items, w, name }, now, close }: { run: Run; now: number; close: () => void }) {
  const { s, act } = useApp(), st = s.settings, cleaner = w.k === 'clean', { out, last, text } = times(items, now, st, cleaner), t0 = items[0].washAt!;
  const end = async (p: Promise<unknown>) => { if (await p) close(); };
  return <Sheet title={name} close={close}><p className="-mt-4 text-sm text-muted-foreground">{text}</p>
    <Progress className="h-0.5" aria-label={out ? 'Washing' : 'Drying'} value={Math.min(100, Math.max(0, (now - t0) / Math.max(1, last - t0) * 100))} />
    <AfterWash w={w} />
    <ul className="divide-y border-y" aria-label="Pieces">{items.map(i => { const by = dryWhen(where(i, now, st).ready ?? now, now); return <Line key={i.id} i={i} note={!cleaner && by !== dryWhen(last, now) ? dryText([i], now, st) : i.colour}>{!out && <Quiet label={`${i.name} clean`} onClick={() => clean(act, [i])}>Clean</Quiet>}</Line>; })}</ul>
    <div className={FOOT}><Button variant="outline" onClick={() => end(act('POST', '/api/laundry/basket', { ids: items.map(i => i.id), on: true }, 'In laundry'))}>Back to laundry</Button><Button onClick={() => end(clean(act, items))}><Icon k="clean" />Clean</Button></div></Sheet>;
}
/** Everything about washing that is set once: the machine, the dryer, the days. Adding a machine happens in the same place and comes back here. */
function LaundrySettings({ edit, close }: { edit: (of: Which) => void; close: () => void }) {
  const { s, act } = useApp(), st = s.settings, dries = s.machine?.programmes.some(p => p.use === 'dry'), save = (p: Partial<Settings>) => act('PATCH', '/api/settings', p, 'Saved'), [days, setDays] = useList(st.washDays, l => save({ washDays: l }));
  const row = (title: string, note: string | undefined, children: ReactNode) => <div className="flex min-h-15 items-center gap-3 py-2"><p className="min-w-0 flex-1 text-sm">{title}{note && <span className="block text-[13px] text-muted-foreground">{note}</span>}</p>{children}</div>;
  const model = (of: Which) => { const m = s[of]; return row(of === 'dryer' ? 'Dryer model' : NAMES[of], m && calledMachine(m) + (m.sample ? ', example' : ''), <Button variant="outline" size="sm" aria-label={`${m ? 'Edit' : 'Add'} ${NAMES[of].toLowerCase()}`} onClick={() => edit(of)}>{m ? 'Edit' : 'Add'}</Button>); };
  return <Sheet title="Laundry settings" close={close}><div className="divide-y border-y">
    {model('machine')}
    {row('Tumble dryer', dries ? 'In the washing machine' : undefined, <label className="-my-1 flex h-11 cursor-pointer items-center pl-4"><span className="sr-only">Tumble dryer</span><Switch checked={st.dryer} onCheckedChange={v => save({ dryer: v })} /></label>)}
    {st.dryer && (!dries || s.dryer) && model('dryer')}
    <div className="grid gap-3 py-4"><p className="flex justify-between text-sm">Wash days<span className="text-muted-foreground">{days.length ? '' : 'Any day'}</span></p>
      <div className="grid grid-cols-7 rounded-md border max-[360px]:-mx-4" role="group" aria-label="Wash days">{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} type="button" aria-pressed={days.includes(d)} aria-label={dayOf(d, 'long')} onClick={() => setDays(l => l.includes(d) ? l.filter(x => x !== d) : [...l, d])} className="h-11 text-[13px] not-first:border-l first:rounded-l-[3px] last:rounded-r-[3px] aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-fine:h-10">{dayOf(d, 'short')}</button>)}</div></div>
  </div></Sheet>;
}
const dayOf = (d: number, weekday: 'short' | 'long') => new Date(2026, 0, 4 + d).toLocaleDateString('en-GB', { weekday }); // the 4th was a Sunday
