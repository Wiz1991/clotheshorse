// The washing machine, the dryer and the wash days: everything about washing that is set once. Programmes that could not be read for certain ask to be checked.
import { useEffect, useState } from 'react';
import type { Machine, Programme, Settings } from '../../../shared/types.ts';
import { minutesText } from '../../../shared/washing.ts';
import { useList } from '../lib/list.ts';
import { useApp } from '../lib/store.tsx';
import { useWide } from '../lib/wide.ts';
import { able } from '../lib/words.ts';
import { TopBar } from '../ui/Bar.tsx';
import { Chip, Icon, InPlace, Sheet } from '../ui/kit.tsx';
import { Edit, facts, Find, machineUrl, Manual, NAMES, Working, calledMachine, type Which } from '../ui/Machine.tsx';
import { Page } from '../ui/Pieces.tsx';
import { ROW } from '../ui/PlanBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Switch } from '../ui/shadcn/switch.tsx';
import { manualPage } from '../ui/WashBits.tsx';

/** What is open over the page. */
type Open = { of: Which; view: 'which' | 'manual' } | { of: Which; view: 'edit'; programme: Programme | null };
const QUIET = '-my-2 -mr-3 font-normal text-muted-foreground';
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const dayOf = (day: number, weekday: 'short' | 'long') => new Date(2026, 0, 4 + day).toLocaleDateString('en-GB', { weekday }); // the 4th was a Sunday

function ChangeMenu({ of, open }: { of: Which; open: (view: 'which' | 'manual') => void }) {
  const { s, act } = useApp();
  return <DropdownMenu>
    <DropdownMenuTrigger asChild><Button variant="ghost" className={QUIET} aria-label={`Change ${NAMES[of].toLowerCase()}`}>Change</Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem className={ROW} onSelect={() => open('which')}>Model</DropdownMenuItem>
      {able(s, 'read') && <DropdownMenuItem className={ROW} onSelect={() => open('manual')}>Manual</DropdownMenuItem>}
      <DropdownMenuSeparator />
      <DropdownMenuItem className={ROW} variant="destructive" onSelect={() => act('DELETE', machineUrl(of), undefined, 'Deleted')}>Delete</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>;
}
/** Which one it is. Until its programmes are known, what is needed for that stands here too. */
function Model({ of, open }: { of: Which; open: (view: 'which' | 'manual') => void }) {
  const { s } = useApp();
  const machine = s[of];
  const sizes = machine && [machine.kg && `${of === 'dryer' ? 'Dries' : 'Washes'} ${machine.kg} kg`, machine.dryKg && `dries ${machine.dryKg} kg`, machine.sample && 'example'].filter(Boolean).join(', ');
  return <section className="grid gap-2" aria-label={NAMES[of]}>
    <div className="flex min-h-7 items-center justify-between gap-3"><h2 className="font-medium">{NAMES[of]}</h2>{machine && machine.state !== 'working' && <ChangeMenu of={of} open={open} />}</div>
    {machine && <p className="text-sm">{calledMachine(machine)}{sizes && <span className="block text-muted-foreground">{sizes}</span>}</p>}
    <InPlace value={true}>
      {!machine && <Find of={of} done={() => {}} />}
      {machine?.state === 'working' && <Working of={of} m={machine} />}
      {machine?.state === 'failed' && <Manual of={of} m={machine} done={() => {}} other={() => open('which')} />}
    </InPlace>
  </section>;
}
function Dryer({ open }: { open: (view: 'which' | 'manual') => void }) {
  const { s, act } = useApp();
  const isBuiltIn = !!s.machine?.programmes.some(programme => programme.use === 'dry');
  const isUsed = s.settings.dryer;
  const [isAdding, setAdding] = useState(false);
  return <>
    <div className="flex min-h-11 items-center gap-3"><h2 className="font-medium">Dryer</h2>{isBuiltIn && <span className="text-sm text-muted-foreground">Built in</span>}
      <label className="-my-1 ml-auto flex h-11 cursor-pointer items-center pl-4"><span className="sr-only">{NAMES.dryer}</span><Switch checked={isUsed} onCheckedChange={dryer => act('PATCH', '/api/settings', { dryer }, 'Saved')} /></label></div>
    {isUsed && (s.dryer || isAdding) && <Model of="dryer" open={open} />}
    {isUsed && !isBuiltIn && !s.dryer && !isAdding && <Button variant="outline" className="-mt-4 justify-self-start" aria-label="Add tumble dryer" onClick={() => setAdding(true)}><Icon k="plus" size={18} />Add model</Button>}
  </>;
}
function WashDays() {
  const { s, act } = useApp();
  const save = (change: Partial<Settings>) => act('PATCH', '/api/settings', change, 'Saved');
  const [days, setDays] = useList(s.settings.washDays, washDays => save({ washDays }));
  const toggle = (day: number) => setDays(list => list.includes(day) ? list.filter(other => other !== day) : [...list, day]);
  return <section className="grid gap-3" aria-label="Wash days">
    <h2 className="flex justify-between font-medium">Wash days{!days.length && <span className="text-sm font-normal text-muted-foreground">Any day</span>}</h2>
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Wash days">{WEEK.map(day => <Chip key={day} on={days.includes(day)} label={dayOf(day, 'long')} onClick={() => toggle(day)}>{dayOf(day, 'short')}</Chip>)}</div>
  </section>;
}

/** One programme. A figure to check has both answers beside it. */
function ProgrammeRow({ programme, edit, confirm }: { programme: Programme; edit: () => void; confirm: () => void }) {
  const isUnsure = programme.unsure.length > 0;
  return <li className="flex flex-wrap items-center gap-x-2 py-1.5">
    <button type="button" className="group flex min-h-11 min-w-0 flex-1 items-center gap-4 text-left text-sm max-sm:basis-full" onClick={edit}>
      <span className="min-w-0 flex-1"><span className="block underline-offset-4 group-hover:underline">{programme.name}</span><span className="block text-[13px] text-muted-foreground">{facts(programme)}</span></span>
      {programme.minutes && <span className="shrink-0">{minutesText(programme.minutes)}</span>}
    </button>
    {isUnsure && <span className="flex gap-2 max-sm:pb-1.5"><Button variant="outline" aria-label={`Change ${programme.name}`} onClick={edit}><Icon k="edit" size={18} />Change</Button><Button variant="outline" aria-label={`${programme.name} is right`} onClick={confirm}><Icon k="ok" size={18} />Right</Button></span>}
  </li>;
}
function Programmes({ of, machine, open }: { of: Which; machine: Machine; open: (open: Open) => void }) {
  const { s, act } = useApp();
  const washing = machine.programmes.filter(programme => programme.use === 'wash' || programme.use === 'washdry');
  const drying = machine.programmes.filter(programme => programme.use === 'dry');
  const others = machine.programmes.filter(programme => programme.use === 'other');
  const unsure = machine.programmes.filter(programme => programme.unsure.length).length;
  const manual = manualPage(machine, undefined, of);
  const source = [machine.manual && 'From the manual', unsure > 0 && `${unsure} to check`].filter(Boolean).join(', ');
  const confirm = (id: string) => act('PATCH', machineUrl(of), { programmes: machine.programmes.map(programme => programme.id === id ? { ...programme, unsure: [] } : programme) }, 'Saved');
  const rows = (list: Programme[]) => list.map(programme => <ProgrammeRow key={programme.id} programme={programme} edit={() => open({ of, view: 'edit', programme })} confirm={() => confirm(programme.id)} />);
  return <section className="grid gap-3" aria-label={of === 'dryer' ? 'Dryer programmes' : 'Programmes'}>
    <div className="flex min-h-7 items-center justify-between gap-3"><h2 className="font-medium">{of === 'dryer' ? 'Dryer programmes' : 'Programmes'}</h2>
      {manual ? <Button asChild variant="ghost" className={QUIET}><a href={manual} target="_blank" rel="noreferrer">Manual</a></Button> : able(s, 'read') && !machine.manual && <Button variant="ghost" className={QUIET} onClick={() => open({ of, view: 'manual' })}>Add manual</Button>}</div>
    {source && <p className="-mt-2 text-sm text-muted-foreground">{source}</p>}
    {machine.manual?.other && <p className="flex items-center gap-3 text-sm"><Icon k="warn" size={18} stroke="var(--warn)" />Manual does not mention {machine.model}</p>}
    {washing.length > 0 && <ul className="divide-y border-y" aria-label="Programmes">{rows(washing)}</ul>}
    {drying.length > 0 && <>{washing.length > 0 && <h3 className="mt-3 text-sm font-medium">Drying</h3>}<ul className="divide-y border-y" aria-label="Drying programmes">{rows(drying)}</ul></>}
    {others.length > 0 && <details className="border-b text-sm"><summary className="flex min-h-11 cursor-pointer items-center">Other programmes<span className="ml-2 text-muted-foreground">{others.length}</span></summary><ul className="divide-y border-t">{rows(others)}</ul></details>}
    {machine.notes.length > 0 && <details className="border-b text-sm"><summary className="flex min-h-11 cursor-pointer items-center">From the manual</summary><ul className="grid gap-2 pb-4 text-muted-foreground">{machine.notes.map(note => <li key={note.text}>{note.text}</li>)}</ul></details>}
    <Button variant="outline" className="justify-self-start" onClick={() => open({ of, view: 'edit', programme: null })}><Icon k="plus" size={18} />Add programme</Button>
  </section>;
}

export function MachinePage({ of }: { of?: Which }) {
  const { s } = useApp();
  const wide = useWide();
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  // an alert about the dryer leads to it, also on a phone, where it is further down
  useEffect(() => { if (of === 'dryer') document.querySelector('[aria-label="Tumble dryer"]')?.scrollIntoView({ block: 'center' }); }, [of]);
  const machine = open && s[open.of];
  const back = <Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0"><a href="#laundry" aria-label="Laundry" title="Laundry"><Icon k="back" /></a></Button>;
  const title = <h1 className="text-base font-medium">Machine</h1>;
  const ready = (['machine', 'dryer'] as const).filter(which => s[which]?.state === 'ready' && (which === 'machine' || s.settings.dryer));
  return <Page>
    {wide ? <div className="mb-3 flex min-h-11 items-center">{back}{title}</div> : <TopBar alone>{back}{title}</TopBar>}
    <div className={'grid items-start gap-8 ' + (wide ? 'grid-cols-[minmax(0,480px)_minmax(0,1fr)] gap-x-14' : '')}>
      <div className="grid gap-6"><Model of="machine" open={view => setOpen({ of: 'machine', view })} /><Dryer open={view => setOpen({ of: 'dryer', view })} /><WashDays /></div>
      {ready.length > 0 && <div className="grid min-w-0 gap-8">{ready.map(which => <Programmes key={which} of={which} machine={s[which]!} open={setOpen} />)}</div>}
    </div>
    {open?.view === 'edit' && machine && <Edit key={open.programme?.id ?? 'new'} of={open.of} m={machine} p={open.programme} close={close} />}
    {open?.view === 'which' && <Sheet title={NAMES[open.of]} close={close}><Find of={open.of} m={machine ?? undefined} done={close} /></Sheet>}
    {open?.view === 'manual' && machine && <Sheet title="Manual" close={close}><Manual of={open.of} m={machine} done={close} other={() => setOpen({ of: open.of, view: 'which' })} /></Sheet>}
  </Page>;
}
