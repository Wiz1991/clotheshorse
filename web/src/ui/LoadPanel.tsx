// One wash, as one does it at the machine: what to set, then each piece with how to prepare and dry it. The same place says how it goes once it runs.
import { useState, type ReactNode } from 'react';
import type { Item, State } from '../../../shared/types.ts';
import { DAY, HOUR, dryText, isWorn, loadOf, where } from '../../../shared/logic.ts';
import { changed, degrees, ironing, minutesText, settingOf, settingText, tumbleText, washes, type Wash } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { time } from '../lib/words.ts';
import { Icon, Pic } from './kit.tsx';
import { Deadline, startIcon, startWord, tight, timeValue } from './PlanBits.tsx';
import { startLoad, type Due, type Run } from './suggest.ts';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './shadcn/select.tsx';
import { manualPage } from './WashBits.tsx';

type Act = ReturnType<typeof useApp>['act'];
const idsOf = (items: Item[]) => items.map(item => item.id);
const kilos = (kg: number) => String(Math.round(kg * 10) / 10);
const setBasket = (act: Act, items: Item[], on: boolean, word: string) => act('POST', '/api/laundry/basket', { ids: idsOf(items), on }, word);
const putAway = (act: Act, items: Item[]) => act('POST', '/api/laundry/dry', { ids: idsOf(items) }, 'Clean');

/* ---------- what to set on the machine ---------- */
const Fact = ({ name, small, isUrgent, children }: { name: string; small?: boolean; isUrgent?: boolean; children: ReactNode }) =>
  <div className="flex min-h-10 items-center justify-between gap-4 py-1.5"><dt className="shrink-0 text-[15px] text-muted-foreground">{name}</dt><dd className={'text-right [overflow-wrap:anywhere] ' + (small ? 'text-[15px]' : 'text-lg leading-snug font-medium') + (isUrgent ? ' text-destructive' : '')}>{children}</dd></div>;
/** The dryer programmes, one line each: "Gentle Dry, 1 h 30". */
const dryerLines = (wash: Wash) => [...Map.groupBy(wash.tumble, turn => turn.programme?.id ?? '').values()].map(turns => tight(tumbleText(turns[0], turns.length).replaceAll(' ·', ',')));

function MachineFacts({ wash }: { wash: Wash }) {
  if (wash.k === 'clean' || wash.k === 'wipe') return null;
  const { set } = wash;
  if (!set) {
    const isByHand = !!wash.none || wash.k === 'hand';
    return <><Fact name="Wash">{isByHand ? 'By hand' : settingText(wash).split(' · ')[0]}</Fact><Fact name="Temperature">{isByHand && 'Up to '}{degrees(wash.temp ?? 30)}</Fact>{!isByHand && wash.spin && <Fact name="Spin">Up to {wash.spin} rpm</Fact>}</>;
  }
  return <><Fact name="Programme">{set.programme.name}</Fact><Fact name="Temperature">{degrees(set.temp)}</Fact>
    {set.spin !== undefined && <Fact name="Spin">{set.spin ? `${set.spin} rpm` : 'Off'}</Fact>}
    {set.programme.minutes && <Fact name="Time">{minutesText(set.programme.minutes)}</Fact>}</>;
}
function OtherFacts({ wash }: { wash: Wash }) {
  const { s } = useApp();
  const extras = wash.tips.filter(tip => !tip.ids).map(tip => tip.text.toLowerCase());
  const drawer = wash.set && s.machine?.drawer.main;
  const alternative = wash.also ?? wash.both;
  const limit = wash.set?.max;
  const isTooFull = !!limit && wash.kg > limit + 0.01;
  return <>{wash.detergent && <Fact name="Detergent" small>{[wash.detergent.replaceAll(' · ', ', '), drawer && `drawer ${drawer}`, ...extras].filter(Boolean).join(', ')}</Fact>}
    {limit && <Fact name="Weight" small isUrgent={isTooFull}>{kilos(wash.kg)} of {kilos(limit)} kg{isTooFull && ', too full'}</Fact>}
    {alternative && <Fact name="Or" small>{tight(settingOf(alternative).join(', '))}</Fact>}</>;
}
const DryerFacts = ({ wash }: { wash: Wash }) => <>{dryerLines(wash).map((line, index) => <Fact key={line} name={index ? '' : 'Dryer'}>{line}</Fact>)}</>;

const Warning = ({ children, names, button }: { children: ReactNode; names?: string; button?: ReactNode }) =>
  <div className="flex items-center gap-3 border-t py-2.5 text-sm"><Icon k="warn" size={18} stroke="var(--warn)" /><p className="min-w-0 flex-1">{children}{names && <span className="block text-[13px] text-muted-foreground">{names}</span>}</p>{button}</div>;
function CheckManual({ wash }: { wash: Wash }) {
  const { s } = useApp();
  const page = wash.set?.programme.page;
  const manual = s.role === 'owner' ? manualPage(s.machine, page) : undefined;
  if (!wash.check) return null;
  return <Warning button={manual && <Button asChild variant="outline"><a href={manual} target="_blank" rel="noreferrer">{page ? `Page ${page}` : 'Manual'}</a></Button>}>Check in the manual</Warning>;
}

/* ---------- the pieces ---------- */
/** How one piece is prepared and ironed: "Inside out, mesh bag, iron cool". */
function careNote(item: Item, wash: Wash) {
  const heat = ironing([item])[0]?.heat;
  const notes = [
    ...wash.tips.filter(tip => tip.ids?.includes(item.id)).map(tip => tip.text),
    wash.because?.id === item.id && wash.temp !== undefined && `Max ${degrees(wash.temp)}`,
    heat !== undefined && ['Do not iron', 'Iron cool', 'Iron medium'][heat],
  ].filter((note): note is string => !!note);
  return notes.map((note, index) => index ? note[0].toLowerCase() + note.slice(1) : note).join(', ');
}
function dryingOf(item: Item, wash: Wash) {
  if (wash.k === 'clean' || wash.k === 'wipe') return '';
  const turn = wash.tumble.find(turn => turn.items.some(other => other.id === item.id));
  if (turn) return dryerLines(wash).length > 1 ? turn.programme?.name ?? 'Dryer' : 'Dryer';
  return wash.flat.some(other => other.id === item.id) ? 'Dry flat' : 'Hang';
}
const PieceLine = ({ item, note, method, faded, children }: { item: Item; note?: string; method?: string; faded?: boolean; children?: ReactNode }) =>
  <li className="flex min-h-[67px] items-center gap-3 border-t py-1.5 text-[15px]">
    <span className={'block h-[54px] w-11 shrink-0 bg-tile p-0.5' + (faded ? ' opacity-40' : '')}><Pic item={item} w={160} alt="" className="size-full object-contain [&.photo]:object-cover" /></span>
    <span className={'min-w-0 flex-1' + (faded ? ' text-muted-foreground' : '')}><span className="block truncate">{item.name}</span>{note && <span className="block text-[13px] text-muted-foreground">{note}</span>}</span>
    {method && <span className="shrink-0 text-sm text-muted-foreground">{method}</span>}{children}</li>;
const IconButton = ({ icon, label, onClick }: { icon: 'close' | 'ok' | 'undo' | 'plus'; label: string; onClick: () => void }) =>
  <Button variant="ghost" size="icon" className="-mr-3 shrink-0" aria-label={label} title={label} onClick={onClick}><Icon k={icon} size={18} /></Button>;

/* ---------- a load that waits ---------- */
const STARTED: [string, string][] = [['0', 'Now'], ['30', '30 min ago'], ['60', '1 h ago'], ['120', '2 h ago'], ['240', '4 h ago'], ['at', 'Set time']];
/** When it was started. People press the button of the machine first. */
function useStarted() {
  const [ago, setAgo] = useState('0');
  const [clock, setClock] = useState(() => timeValue(Date.now() - HOUR));
  const startedAt = () => {
    if (ago !== 'at') return Date.now() - +ago * 6e4;
    const [hours, minutes] = clock.split(':').map(Number);
    const today = new Date().setHours(hours || 0, minutes || 0, 0, 0);
    return today > Date.now() ? today - DAY : today;
  };
  const field = <Fact name="Started" small><span className="flex items-center gap-2">{ago === 'at' && <Input type="time" aria-label="Start time" className="h-11! w-28" value={clock} onChange={event => setClock(event.target.value)} />}
    <Select value={ago} onValueChange={setAgo}><SelectTrigger aria-label="Started" className="h-11! border-0 bg-transparent! pr-0 text-[15px]"><SelectValue /></SelectTrigger><SelectContent align="end">{STARTED.map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}</SelectContent></Select></span></Fact>;
  return { startedAt, field };
}
/** Worn pieces that could go in with this load as it is. */
const wornFor = (load: Wash, worn: Item[], s: State) => load.cls ? worn.filter(item => loadOf(item) === load.k && washes([...load.items, item], s.machine, s.settings).length === 1) : [];

export function LoadBody({ load, due, worn, freeAt, done }: { load: Wash; due?: Due; worn: Item[]; /** when the machine that runs now is done */ freeAt?: number; done: () => void }) {
  const { s, act } = useApp();
  const [left, setLeft] = useState<string[]>([]);
  const [isBusy, setBusy] = useState(false);
  const [showsWorn, setShowsWorn] = useState(false);
  const { startedAt, field } = useStarted();
  const isMachine = !!load.cls && !load.none && load.k !== 'hand';
  const into = load.items.filter(item => !left.includes(item.id));
  const wash = left.length ? changed(load, into, s.machine, s.settings) : load;
  const more = wornFor(load, worn.filter(item => isWorn(item, s.now, s.settings)), s);
  const leaveOut = (items: Item[]) => setLeft([...left, ...idsOf(items)]);
  const dry = dryText(into.map((item): Item => ({ ...item, status: 'washing', washAt: startedAt(), washMin: wash.set?.programme.minutes })), s.now, s.settings);
  const start = async () => {
    setBusy(true);
    const isStarted = await startLoad(act, wash, Math.min(1440, Math.max(0, Math.round((Date.now() - startedAt()) / 6e4))));
    setBusy(false);
    if (isStarted) done();
  };
  const leaveButton = (items: Item[]) => items.length < into.length && <Button variant="outline" onClick={() => leaveOut(items)}>Leave out</Button>;
  const isWaiting = isMachine && freeAt !== undefined;
  return <div className="grid gap-4">
    {due && <p className="-mt-4 lg:mt-0"><Deadline w={load} by={due.by} why={due.for} /></p>}
    <div className="grid gap-2">
      {isWaiting && <p className="text-lg font-medium">Machine free {time(freeAt)}</p>}
      <Button variant={isWaiting ? 'outline' : 'default'} className="h-12 text-base lg:h-11 lg:text-[15px]" aria-label={`${startWord(load.k)}, ${load.name}`} disabled={!into.length || isBusy} onClick={start}><Icon k={startIcon(load.k)} size={18} />{startWord(load.k)}</Button>
    </div>
    <div>
      <dl className="divide-y border-t"><MachineFacts wash={wash} /><DryerFacts wash={wash} /><OtherFacts wash={wash} />
        {load.k !== 'wipe' && into.length > 0 && <Fact name={load.k === 'clean' ? 'Back' : 'Dry'} small>{dry.replace(/^(All dry|Dry|Back) /, '')}</Fact>}{load.k !== 'wipe' && field}</dl>
      {wash.none && <Warning>{wash.none}</Warning>}
      <CheckManual wash={wash} />
      {wash.dye.length > 0 && <Warning names={wash.dye.map(item => item.name).join(', ')} button={leaveButton(wash.dye)}>Colours may run</Warning>}
      {!!wash.cls && wash.blind.length > 0 && <Warning names={wash.blind.map(item => item.name).join(', ')} button={leaveButton(wash.blind)}>No care label</Warning>}
      <ul aria-label="Pieces">{load.items.map(item => left.includes(item.id)
        ? <PieceLine key={item.id} item={item} note="Stays in the laundry" faded><Button variant="ghost" className="font-normal" aria-label={`Remove ${item.name}`} onClick={() => setBasket(act, [item], false, 'Removed')}>Remove</Button><IconButton icon="undo" label={`Put back ${item.name}`} onClick={() => setLeft(left.filter(id => id !== item.id))} /></PieceLine>
        : <PieceLine key={item.id} item={item} note={careNote(item, wash)} method={dryingOf(item, wash)}><IconButton icon="close" label={`Leave out ${item.name}`} onClick={() => leaveOut([item])} /></PieceLine>)}</ul>
      {more.length > 0 && <div className="border-t"><button type="button" aria-expanded={showsWorn} onClick={() => setShowsWorn(!showsWorn)} className="flex min-h-12 w-full items-center gap-2 text-left text-[15px]">Worn, fits in<span className="mr-auto text-muted-foreground">{more.length}</span><Icon k={showsWorn ? 'minus' : 'plus'} size={18} /></button>
        {showsWorn && <ul aria-label="Worn, fits in">{more.map(item => <PieceLine key={item.id} item={item} note={item.colour}><IconButton icon="plus" label={`Add ${item.name}`} onClick={() => setBasket(act, [item], true, 'Added')} /></PieceLine>)}</ul>}</div>}
    </div>
  </div>;
}

/* ---------- a wash that runs, or dries ---------- */
/** "Ready 16:20", "Finished", "Dry Fri morning", "Back Thu". */
export function runText(run: Run, s: State) {
  if (run.w.k === 'clean') return dryText(run.items, s.now, s.settings);
  if (run.k === 'washing') return `Ready ${time(machineDone(run, s))}`;
  return run.full ? 'Finished' : dryText(run.items, s.now, s.settings);
}
export const machineDone = (run: Run, s: State) => Math.max(...run.items.map(item => where(item, s.now, s.settings).until ?? s.now));

export function RunBody({ run, s, emptied, done }: { run: Run; /** with the time as it is now */ s: State; emptied: () => void; done: () => void }) {
  const { act } = useApp();
  const { w: wash, items } = run;
  const isAtCleaner = wash.k === 'clean';
  const isInMachine = !isAtCleaner && (run.k === 'washing' || run.full);
  const empty = async () => { if (await act('POST', '/api/laundry/empty', { load: run.id }, 'Emptied')) emptied(); };
  const finish = async () => { if (await putAway(act, items)) done(); };
  const undo = async () => { if (await setBasket(act, items, true, 'In laundry')) done(); };
  return <div className="grid gap-4">
    <p className="text-[28px] leading-9 font-medium tabular-nums">{runText(run, s)}</p>
    <div className="flex gap-2">
      {isInMachine ? <Button className="h-12 flex-1 text-base lg:h-11 lg:text-[15px]" aria-label={`Emptied, ${run.name}`} onClick={empty}><Icon k="ok" size={18} />Emptied</Button>
        : <Button className="h-12 flex-1 text-base lg:h-11 lg:text-[15px]" aria-label={`${isAtCleaner ? 'Picked up' : 'Put away'}, ${run.name}`} onClick={finish}><Icon k="ok" size={18} />{isAtCleaner ? 'Picked up' : 'Put away'}</Button>}
      <Button variant="outline" className="h-12 lg:h-11" aria-label={`Back to laundry, ${run.name}`} onClick={undo}><Icon k="undo" size={18} />Undo</Button>
    </div>
    <div>
      <dl className="divide-y border-t">{run.k === 'washing' && <MachineFacts wash={wash} />}<DryerFacts wash={wash} />{run.k === 'washing' && <OtherFacts wash={wash} />}</dl>
      <ul aria-label="Pieces">{items.map(item => <PieceLine key={item.id} item={item} note={careNote(item, { ...wash, tips: run.k === 'washing' ? wash.tips : [], because: undefined })} method={dryingOf(item, wash)}>
        {!isInMachine && !isAtCleaner && items.length > 1 && <IconButton icon="ok" label={`Put away ${item.name}`} onClick={() => putAway(act, [item])} />}</PieceLine>)}</ul>
    </div>
  </div>;
}
