// One load on the wall, in letters that can be read from beside the machine: what goes in, what to prepare, detergent, what to select, drying, ironing.
import { useState, type ReactNode } from 'react';
import { dryText } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { changed, IRON, ironing, minutesText, settingOf, tumbleText, type Wash } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { soon } from '../lib/words.ts';
import { Sign } from './CareLabel.tsx';
import { Icon, Pic, Sheet, type IconName } from './kit.tsx';
import { Deadline, dueSoon, FOOT, startIcon, startWord, Strip, TICK, tight } from './PlanBits.tsx';
import { Button } from './shadcn/button.tsx';
import { Checkbox } from './shadcn/checkbox.tsx';
import { startLoad, type Due } from './suggest.ts';
import { Settings } from './WashBits.tsx';

const kilos = (kg: number) => String(Math.round(kg * 10) / 10);
const namesOf = (items: Item[]) => items.map(item => item.name).join(', ');

const Step = ({ icon, title, note, children }: { icon: IconName | 'iron'; title: string; note?: ReactNode; children: ReactNode }) => <section className="grid gap-3 border-t pt-4">
  <h3 className="flex items-center gap-2 text-lg font-medium">{icon === 'iron' ? <Sign k="iron" className="h-5 w-6" /> : <Icon k={icon} size={22} />}{title}{note && <span className="ml-auto text-base font-normal text-muted-foreground">{note}</span>}</h3>{children}</section>;
/** One thing to do with some of the pieces: which ones, by name and picture. */
const Part = ({ sign, title, sub, items, isUnsure }: { sign?: Parameters<typeof Sign>[0]['k']; title: string; sub?: string; items: Item[]; isUnsure?: boolean }) => <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
  {sign && <Sign k={sign} className="h-8 w-10" />}
  <p className="min-w-32 flex-1 text-lg"><span className={sign ? 'font-medium' : ''}>{title}</span>{sub && `, ${tight(sub)}`}{isUnsure && <span className="text-warn">, check</span>}<span className="block text-base text-muted-foreground">{namesOf(items)}</span></p>
  <Strip items={items} big max={6} /></div>;
const Warning = ({ items, button, children }: { items?: Item[]; button?: ReactNode; children: ReactNode }) => <div className="flex items-center gap-3 text-base"><Icon k="warn" size={22} stroke="var(--warn)" /><p className="flex-1">{children}{items && <span className="block text-muted-foreground">{namesOf(items)}</span>}</p>{button}</div>;

/** What goes in the dryer on which programme, what hangs, what lies flat, and what to iron how hot. */
export function AfterWash({ wash }: { wash: Wash }) {
  const press = ironing(wash.items);
  if (wash.k === 'clean' || wash.k === 'wipe' || !wash.items.length) return null;
  const turns = wash.tumble.length;
  return <><Step icon="dry" title="Dry">
    {wash.tumble.map((turn, index) => <Part key={index} sign={turn.heat > 1 ? 'normal' : 'low'} title={turn.programme?.name ?? tumbleText(turn)} sub={turn.programme && [turn.programme.minutes && minutesText(turn.programme.minutes), turns > 1 && `${index + 1} of ${turns}`].filter(Boolean).join(', ')} isUnsure={!!turn.programme?.unsure.some(what => what !== 'name')} items={turn.items} />)}
    {wash.hang.length > 0 && <Part sign="hang" title="Hang" items={wash.hang} />}{wash.flat.length > 0 && <Part sign="flat" title="Lay flat" items={wash.flat} />}</Step>
    {press.length > 0 && <Step icon="iron" title="Iron">{press.map(group => <Part key={group.heat} sign={group.heat ? group.heat > 1 ? 'medium' : 'cool' : 'noiron'} title={IRON[group.heat]} items={group.items} />)}</Step>}</>;
}
/** A piece with a tick. Without it the piece stays in the laundry for another time. */
const Tick = ({ item, isIn, set, note, isUrgent }: { item: Item; isIn: boolean; set: (isIn: boolean) => void; note?: string; isUrgent: boolean }) => <li className="min-w-0">
  <label className="block cursor-pointer"><span className="relative block aspect-[4/5] bg-tile"><Pic item={item} w={240} alt="" className={'size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0' + (isIn ? '' : ' opacity-40')} /><Checkbox className={TICK + ' absolute! top-1.5 left-1.5 border-neutral-500! bg-white! data-[state=checked]:border-neutral-900! data-[state=checked]:bg-neutral-900! data-[state=checked]:text-white!'} checked={isIn} onCheckedChange={value => set(!!value)} /></span><span className="mt-1 block truncate text-base font-normal">{item.name}</span></label>
  <span className={'block truncate text-sm ' + (isUrgent ? 'text-destructive' : 'text-muted-foreground')}>{isIn ? note : 'Stays'}</span></li>;

export function WallLoad({ load, due, close }: { load: Wash; due: Map<string, Due>; close: () => void }) {
  const { s, act } = useApp();
  const [left, setLeft] = useState<string[]>([]);
  const [isBusy, setBusy] = useState(false);
  const now = Date.now();
  const into = load.items.filter(item => !left.includes(item.id));
  const wash = left.length ? changed(load, into, s.machine, s.settings) : load;
  const first = into.flatMap(item => due.get(item.id) ?? []).sort((a, b) => a.by - b.by)[0];
  const alternative = wash.also ?? wash.both;
  const drawer = wash.set && s.machine?.drawer.main;
  const options = wash.tips.filter(tip => !tip.ids).map(tip => tip.text);
  const prepare = wash.tips.filter(tip => tip.ids);
  const ready = dryText(into.map((item): Item => ({ ...item, status: 'washing', washAt: now, washMin: wash.set?.programme.minutes })), now, s.settings);
  const leaveOut = (items: Item[]) => items.length < into.length && <Button variant="outline" size="lg" onClick={() => setLeft([...left, ...items.map(item => item.id)])}>Leave out</Button>;
  const noteOf = (item: Item) => { const until = due.get(item.id); return wash.because?.id === item.id ? `Max ${wash.temp}°` : until ? `By ${soon(until.by)}` : item.colour; };
  const start = async () => { setBusy(true); if (await startLoad(act, wash)) close(); else setBusy(false); };
  return <Sheet title={load.name} close={close} wide>
    {first && <p className="-mt-4"><Deadline w={wash} by={first.by} why={first.for} big /></p>}
    <div className="grid content-start gap-5 md:grid-cols-2 md:gap-x-10">
      <div className="grid content-start gap-5">
        <Step icon="basket" title={wash.k === 'clean' ? 'Drop off' : 'Put in'} note={wash.set?.max && into.length > 0 ? `${kilos(wash.kg)} of ${kilos(wash.set.max)} kg${wash.kg > wash.set.max + .01 ? ', too full' : ''}` : undefined}>
          <ul className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 md:grid-cols-3">{load.items.map(item => { const until = due.get(item.id); return <Tick key={item.id} item={item} isIn={!left.includes(item.id)} set={isIn => setLeft(isIn ? left.filter(id => id !== item.id) : [...left, item.id])} note={noteOf(item)} isUrgent={!!until && dueSoon(until.by, now)} />; })}</ul>
          {wash.dye.length > 0 && <Warning items={wash.dye} button={leaveOut(wash.dye)}>Colours may run</Warning>}
          {!!wash.cls && wash.blind.length > 0 && <Warning items={wash.blind} button={leaveOut(wash.blind)}>No care label</Warning>}
        </Step>
        {prepare.length > 0 && into.length > 0 && <Step icon="hand" title="Prepare">{prepare.map(tip => <Part key={tip.text} title={tip.text} items={into.filter(item => tip.ids?.includes(item.id))} />)}</Step>}
        {wash.detergent && <Step icon="soap" title="Detergent" note={drawer && `Drawer ${drawer}`}><p className="text-lg">{[wash.detergent, ...options].map(line => <span key={line} className="block">{line}</span>)}</p></Step>}
      </div>
      <div className="grid content-start gap-5">
        {wash.k !== 'clean' && <Step icon="washing" title="Select"><Settings w={wash} big />
          {wash.none && <Warning>{wash.none}</Warning>}{alternative && <p className="text-base text-muted-foreground">Or {settingOf(alternative).join(', ')}</p>}{wash.check && <Warning>Check in the manual</Warning>}</Step>}
        <AfterWash wash={wash} />
      </div>
    </div>
    <div className={FOOT + ' flex-wrap'}><p className="min-w-20 flex-1 text-base text-muted-foreground">{into.length > 0 && wash.k !== 'wipe' && ready}</p><Button size="lg" className="h-14! px-6 text-base" disabled={!into.length || isBusy} onClick={start}><Icon k={startIcon(wash.k)} />{startWord(wash.k)}</Button></div>
  </Sheet>;
}
