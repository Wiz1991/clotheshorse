// How to wash one load, step by step, as one does it: what goes in, what to prepare, detergent, what to select, drying, ironing. The same on Laundry, Today and the wall.
import { useState, type ReactNode } from 'react';
import type { Item, Machine } from '../../../shared/types.ts';
import { DAY, HOUR, dryText } from '../../../shared/logic.ts';
import { IRON, changed, degrees, dryOf, ironing, minutesText, settingOf, settingText, tumbleText, washes, type Wash } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { soon } from '../lib/words.ts';
import { Sign } from './CareLabel.tsx';
import { Icon, Pic, Sheet, type IconName } from './kit.tsx';
import { Deadline, FOOT, Strip, TICK, dueSoon, startIcon, startWord, tight, timeValue, tone } from './PlanBits.tsx';
import { startLoad, type Due } from './suggest.ts';
import { Button } from './shadcn/button.tsx';
import { Checkbox } from './shadcn/checkbox.tsx';
import { Input } from './shadcn/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './shadcn/select.tsx';

export const minutes = minutesText;
const kilo = (n: number) => String(Math.round(n * 10) / 10);
/** Where the manual says it: the file on this server, opened at that page. */
export const manualPage = (m?: Machine | null, page?: number, of: 'machine' | 'dryer' = 'machine') => m?.manual?.file ? `/api/machine/manual${of === 'dryer' ? '?of=dryer' : ''}` + (page ? `#page=${page}` : '') : m?.manual?.url && /^https?:/i.test(m.manual.url) ? m.manual.url + (page ? `#page=${page}` : '') : undefined;

/* ---------- one step ---------- */
const Step = ({ icon, title, note, big, children }: { icon: IconName | 'iron'; title: string; note?: ReactNode; big?: boolean; children: ReactNode }) => <section className="grid gap-3 border-t pt-4"><h3 className={'flex items-center gap-2 font-medium ' + (big ? 'text-lg' : 'text-sm')}>{icon === 'iron' ? <Sign k="iron" className={big ? 'h-5 w-6' : 'h-4 w-[18px]'} /> : <Icon k={icon} size={big ? 22 : 18} />}{title}{note && <span className={'ml-auto font-normal text-muted-foreground ' + (big ? 'text-base' : 'text-[13px]')}>{note}</span>}</h3>{children}</section>;
/** One thing to do with some of the pieces: which ones, by name and picture. */
const Part = ({ sign, title, sub, items, big, warn }: { sign?: Parameters<typeof Sign>[0]['k']; title: string; sub?: string; items: Item[]; big?: boolean; warn?: boolean }) => <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
  {sign && <Sign k={sign} className={big ? 'h-8 w-10' : 'h-6 w-7'} />}<p className={'min-w-32 flex-1 ' + (big ? 'text-lg' : 'text-sm')}><span className={sign ? 'font-medium' : ''}>{title}</span>{sub && <span className={big ? '' : 'whitespace-nowrap'}>{'\u00a0· '}{tight(sub)}</span>}{warn && <span className="text-warn"> · Check</span>}<span className={'block text-muted-foreground ' + (big ? 'text-base' : 'text-[13px]')}>{items.map(i => i.name).join(', ')}</span></p><Strip items={items} big={big} max={6} /></div>;
const Fact = ({ t, big, children }: { t: string; big?: boolean; children: ReactNode }) => <div className="min-w-0"><dt className={'text-muted-foreground ' + (big ? 'text-base' : 'text-[13px]')}>{t}</dt><dd className={'font-medium [overflow-wrap:anywhere] ' + (big ? 'text-3xl leading-tight' : 'text-xl leading-snug')}>{children}</dd></div>;
/** What to select, large enough to read from where the machine stands. */
export function Settings({ w, big }: { w: Wash; big?: boolean }) {
  const s = w.set, hand = w.none || w.k === 'hand'; if (w.k === 'clean' || w.k === 'wipe') return <p className={big ? 'text-xl' : 'text-sm'}>{settingText(w)}</p>;
  return <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
    {s ? <><Fact t="Programme" big={big}>{s.programme.name}</Fact><Fact t="Temperature" big={big}>{degrees(s.temp)}</Fact>{s.spin !== undefined && <Fact t="Spin" big={big}>{s.spin ? `${s.spin} rpm` : 'Off'}</Fact>}{s.programme.minutes && <Fact t="Time" big={big}>{minutes(s.programme.minutes)}</Fact>}</>
      : <><Fact t="Wash" big={big}>{hand ? 'By hand' : settingText(w).split(' · ')[0]}</Fact><Fact t="Temperature" big={big}>{hand ? 'Up to ' : ''}{degrees(w.temp ?? 30)}</Fact>{!hand && w.spin && <Fact t="Spin" big={big}>Up to {w.spin} rpm</Fact>}</>}</dl>;
}
/** After the wash: what goes in the dryer on which programme, what hangs, what lies flat, and what to iron how hot. */
export function AfterWash({ w, big }: { w: Wash; big?: boolean }) {
  const press = ironing(w.items), turns = w.tumble.length; if (w.k === 'clean' || w.k === 'wipe' || !w.items.length) return null;
  return <><Step icon="dry" title="Dry" big={big}>
    {w.tumble.map((t, n) => <Part key={n} big={big} sign={t.heat > 1 ? 'normal' : 'low'} title={t.programme?.name ?? tumbleText(t)} sub={t.programme && [t.programme.minutes && minutes(t.programme.minutes), turns > 1 && `${n + 1} of ${turns}`].filter(Boolean).join(' · ')} warn={!!t.programme?.unsure.some(u => u !== 'name')} items={t.items} />)}
    {w.hang.length > 0 && <Part big={big} sign="hang" title="Hang" items={w.hang} />}{w.flat.length > 0 && <Part big={big} sign="flat" title="Lay flat" items={w.flat} />}</Step>
    {press.length > 0 && <Step icon="iron" title="Iron" big={big}>{press.map(g => <Part key={g.heat} big={big} sign={g.heat ? g.heat > 1 ? 'medium' : 'cool' : 'noiron'} title={IRON[g.heat]} items={g.items} />)}</Step>}</>;
}
const Warn = ({ children, more, button }: { children: ReactNode; more?: ReactNode; button?: ReactNode }) => <div className="flex items-center gap-3 text-sm"><Icon k="warn" size={18} stroke="var(--warn)" /><p className="flex-1">{children}{more && <span className="block text-[13px] text-muted-foreground">{more}</span>}</p>{button}</div>;

export const Line = ({ i, note, red, children }: { i: Item; note?: ReactNode; red?: boolean; children?: ReactNode }) => <li className="flex items-center gap-2 py-2"><span className="flex min-w-0 flex-1 items-center gap-3 text-sm"><span className="h-14 w-11 shrink-0 bg-tile p-0.5"><Pic item={i} w={160} alt="" className="size-full object-contain [&.photo]:object-cover" /></span><span className="min-w-0"><span className="block truncate">{i.name}</span>{note && <span className={tone(!!red).replace('block', 'line-clamp-2')}>{note}</span>}</span></span>{children}</li>;
export const Quiet = ({ children, onClick, label }: { children: ReactNode; onClick: () => void; label: string }) => <Button variant="ghost" size="sm" className="-mr-4 font-normal text-muted-foreground" aria-label={label} onClick={onClick}>{children}</Button>;
/** A piece that goes in, with a tick. Without the tick it stays in the laundry for another time, or is taken out of it. */
const In = ({ i, on, set, note, red, remove, big }: { i: Item; on: boolean; set: (v: boolean) => void; note?: string; red?: boolean; remove?: () => void; big?: boolean }) => <li className="min-w-0">
  <label className="block cursor-pointer"><span className="relative block aspect-[4/5] bg-tile"><Pic item={i} w={240} alt="" className={'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0' + (on ? '' : ' opacity-40')} /><Checkbox className={TICK + ' absolute! top-1.5 left-1.5 border-neutral-500! bg-white! data-[state=checked]:border-neutral-900! data-[state=checked]:bg-neutral-900! data-[state=checked]:text-white!'} checked={on} onCheckedChange={v => set(!!v)} /></span><span className={'mt-1 block truncate font-normal ' + (big ? 'text-base' : 'text-[13px]')}>{i.name}</span></label>
  {!on && remove ? <Button variant="ghost" size="sm" className="-ml-3 font-normal text-muted-foreground" aria-label={`Remove ${i.name}`} onClick={remove}>Remove</Button> : <span className={'block truncate ' + (big ? 'text-sm ' : 'text-xs ') + (red ? 'text-destructive' : 'text-muted-foreground')}>{on ? note : 'Stays'}</span>}</li>;

/** Everything about one load before it starts. `big`: for the tablet beside the machine. */
export function LoadSheet({ load, due, more = [], line, big, close }: { load: Wash; due: Map<string, Due>; more?: Item[]; line?: (i: Item) => string; big?: boolean; close: () => void }) {
  const { s, act } = useApp(), st = s.settings, m = s.machine, [out, setOut] = useState<string[]>([]), [ago, setAgo] = useState('0'), [clock, setClock] = useState(() => timeValue(Date.now() - HOUR)), [busy, setBusy] = useState(false), [worn, setWorn] = useState(false), now = Date.now();
  const into = load.items.filter(i => !out.includes(i.id)), w = out.length ? changed(load, into, m, st) : load, p = w.set?.programme, drum = !!w.cls, first = into.map(i => due.get(i.id)).filter(d => !!d).sort((a, b) => a.by - b.by)[0];
  const [h, min] = clock.split(':').map(Number), t = new Date(now).setHours(h || 0, min || 0, 0, 0), t0 = ago === 'at' ? t > now ? t - DAY : t : now - +ago * 6e4, dry = dryText(into.map((i): Item => ({ ...i, status: 'washing', washAt: t0, washMin: p?.minutes })), now, st);
  const basket = (id: string, on: boolean) => act('POST', '/api/laundry/basket', { ids: [id], on }, on ? 'Added' : 'Removed'), leave = (x: Item[]) => x.length < into.length && <Button variant="outline" size={big ? 'lg' : 'sm'} onClick={() => setOut([...out, ...x.map(i => i.id)])}>Leave out</Button>;
  const page = manualPage(m, p?.page), item = (ids?: string[]) => into.filter(i => ids?.includes(i.id)), prepare = w.tips.filter(t => t.ids), options = w.tips.filter(t => !t.ids);
  const go = async () => { setBusy(true); if (await startLoad(act, w, Math.min(1440, Math.round((now - t0) / 6e4)))) close(); else setBusy(false); };
  return <Sheet title={load.name} close={close} wide={big}>
    {first && <p className="-mt-4"><Deadline w={w} by={first.by} why={first.for} big={big} /></p>}
    <div className={'grid content-start gap-5 ' + (big ? 'md:grid-cols-2 md:gap-x-10' : '')}>
      <div className="grid content-start gap-5">
        <Step icon="basket" title={w.k === 'clean' ? 'Drop off' : 'Put in'} big={big} note={w.set?.max && into.length > 0 ? `${kilo(w.kg)} of ${kilo(w.set.max)} kg${w.kg > w.set.max + .01 ? ', too full' : ''}` : undefined}>
          <ul className={'grid grid-cols-3 gap-x-2 gap-y-3 ' + (big ? 'sm:grid-cols-4 md:grid-cols-3' : 'sm:grid-cols-4')}>{load.items.map(i => { const d = due.get(i.id); return <In key={i.id} i={i} big={big} on={!out.includes(i.id)} set={v => setOut(v ? out.filter(x => x !== i.id) : [...out, i.id])} note={w.because?.id === i.id ? `Max ${w.temp}°` : d ? `By ${soon(d.by)}` : i.colour} red={!!d && dueSoon(d.by, now)} remove={big ? undefined : () => basket(i.id, false)} />; })}</ul>
          {w.dye.length > 0 && <Warn more={w.dye.map(i => i.name).join(', ')} button={leave(w.dye)}>Colours may run</Warn>}
          {drum && w.blind.length > 0 && <Warn more={w.blind.map(i => i.name).join(', ')} button={leave(w.blind)}>No care label</Warn>}
          {more.length > 0 && <div><button type="button" aria-expanded={worn} onClick={() => setWorn(!worn)} className="flex min-h-12 w-full items-center gap-2 border-t text-left text-sm">Worn<span className="mr-auto text-muted-foreground">{more.length}</span><Icon k={worn ? 'minus' : 'plus'} size={16} /></button>{worn && <ul className="divide-y border-t">{more.map(i => <Line key={i.id} i={i} note={line?.(i)}><Quiet label={`Add ${i.name}`} onClick={() => basket(i.id, true)}>Add</Quiet></Line>)}</ul>}</div>}
        </Step>
        {prepare.length > 0 && into.length > 0 && <Step icon="hand" title="Prepare" big={big}>{prepare.map(t => <Part key={t.text} title={t.text} items={item(t.ids)} big={big} />)}</Step>}
        {w.detergent && <Step icon="soap" title="Detergent" big={big} note={w.set && m?.drawer.main ? `Drawer ${m.drawer.main}` : undefined}><p className={big ? 'text-lg' : 'text-sm'}>{[w.detergent, ...options.map(t => t.text)].map(x => <span key={x} className="block">{x}</span>)}</p></Step>}
      </div>
      <div className="grid content-start gap-5">
        {w.k !== 'clean' && <Step icon="washing" title="Select" big={big}><Settings w={w} big={big} />
          {w.none && <Warn>{w.none}</Warn>}{(w.also ?? w.both) && <p className={'text-muted-foreground ' + (big ? 'text-base' : 'text-sm')}>Or {settingOf((w.also ?? w.both)!).join(' · ')}</p>}
          {w.check && <Warn button={page && s.role === 'owner' && <Button asChild variant="outline" size="sm"><a href={page} target="_blank" rel="noreferrer">{p?.page ? `Page ${p.page}` : 'Manual'}</a></Button>}>Check in the manual</Warn>}</Step>}
        <AfterWash w={w} big={big} />
      </div>
    </div>
    <div className={FOOT + ' flex-wrap'}>{!big && <div className="flex items-center gap-2"><Select value={ago} onValueChange={setAgo}><SelectTrigger aria-label="Started" className="h-11! pointer-fine:h-10!"><SelectValue /></SelectTrigger><SelectContent>{[['0', 'Now'], ['30', '30 min ago'], ['60', '1 h ago'], ['120', '2 h ago'], ['240', '4 h ago'], ['at', 'Set time']].map(([v, t]) => <SelectItem key={v} value={v}>{t}</SelectItem>)}</SelectContent></Select>
      {ago === 'at' && <Input type="time" aria-label="Start time" className="h-11! w-28 pointer-fine:h-10!" value={clock} onChange={e => setClock(e.target.value)} />}</div>}
      <p className={(big ? 'text-base' : 'text-right text-[13px]') + ' min-w-20 flex-1 text-muted-foreground'}>{into.length > 0 && w.k !== 'wipe' && dry}</p><Button size={big ? 'lg' : 'default'} className={big ? 'h-14! px-6 text-base' : ''} disabled={!into.length || busy} onClick={go}><Icon k={startIcon(w.k)} />{startWord(w.k)}</Button></div></Sheet>;
}
/** How a single piece is washed on this machine, for its own page. */
export function OwnWash({ i }: { i: Item }) { const { s } = useApp(), w = s.machine?.programmes.length ? washes([i], s.machine, s.settings)[0] : null, dry = w ? dryOf(w).join(' · ') : ''; return w && (w.set || w.none) ? <p className="flex items-center gap-3 text-sm"><span className="grid w-7 place-items-center"><Icon k="washing" size={20} /></span><span>{w.none ? w.none : settingText(w)}{w.set && w.tumble.length > 0 && <span className="block text-muted-foreground">{dry}</span>}</span></p> : null; }
