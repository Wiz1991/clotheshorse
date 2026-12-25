// The washing machine, the dryer and the wash days: everything about washing that is set once. Programmes that could not be read for certain ask to be checked.
import { type FormEvent, useEffect, useState } from 'react';
import type { Programme } from '../../../../shared/types.ts';
import { type Machine } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Chip } from '../../components/ui/Chip.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Switch } from '../../components/ui/switch.tsx';
import { cn } from '../../lib/cn.ts';
import { useList } from '../../lib/list.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { FindMachine } from './FindMachine.tsx';
import { FormButtons } from './FormButtons.tsx';
import { MachineSection, type MachineSectionProps } from './MachineSection.tsx';
import { ManualForm } from './ManualForm.tsx';
import { getMachineUrl, MACHINE_NAMES, type Which } from './machine-text.ts';
import { linkToManual } from './manual-link.ts';
import {
  ActionField,
  DrynessField,
  FabricsField,
  LoadField,
  MinutesField,
  NameField,
  SpinField,
  TemperaturesField,
  UseField,
} from './ProgrammeFields.tsx';
import { ProgrammeList } from './ProgrammeList.tsx';
import { canDry, canSave, canWash, createProgramme, finishProgramme } from './programme-draft.ts';

interface ProgrammeEditorProps {
  of: Which;
  machine: Machine;
  /** Without one: a new programme. */
  programme: Programme | null;
  close: () => void;
}

/** One programme, as it is on the machine. */
function ProgrammeEditor({ of, machine, programme, close }: ProgrammeEditorProps) {
  const [draft, setDraft] = useState(() => programme ?? createProgramme(of));
  const { isBusy, save, remove } = useSaveProgramme({ of, machine, programme, close });
  const change = (part: Partial<Programme>) => setDraft({ ...draft, ...part });
  const field = { draft, change };
  const page = programme?.page;
  const manual = page ? linkToManual(machine, page, of) : undefined;
  const isWash = canWash(draft);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save(draft);
  };
  return (
    <Sheet title={programme?.name ?? 'Programme'} close={close}>
      <form className="grid gap-5" onSubmit={submit}>
        {manual && (
          <a
            href={manual}
            target="_blank"
            rel="noreferrer"
            className="-mt-3 justify-self-start text-sm"
          >
            Manual, page {page}
          </a>
        )}
        <NameField {...field} />
        {of === 'machine' && <UseField {...field} />}
        <FabricsField {...field} />
        <ActionField {...field} />
        {canDry(draft) && <DrynessField {...field} />}
        {isWash && <TemperaturesField {...field} />}
        <div className={cn('grid gap-3', isWash ? 'grid-cols-3' : 'grid-cols-2')}>
          {isWash && <SpinField {...field} machine={machine} />}
          <LoadField {...field} />
          <MinutesField {...field} />
        </div>
        <FormButtons>
          {programme && (
            <Button
              type="button"
              variant="ghost"
              className="mr-auto -ml-4 text-destructive"
              disabled={isBusy}
              onClick={remove}
            >
              Delete
            </Button>
          )}
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled={isBusy || !canSave(draft)}>Save</Button>
        </FormButtons>
      </form>
    </Sheet>
  );
}

/** The programmes of a machine are saved as a whole. */
function useSaveProgramme({ of, machine, programme, close }: ProgrammeEditorProps) {
  const { act } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const send = async (programmes: Programme[], word: string) => {
    setIsBusy(true);
    const isSaved = await act('PATCH', getMachineUrl(of), { programmes }, word);
    setIsBusy(false);
    if (isSaved) {
      close();
    }
  };
  const save = (draft: Programme) => {
    const finished = finishProgramme(draft);
    const programmes = programme
      ? machine.programmes.map(other => (other.id === programme.id ? finished : other))
      : [...machine.programmes, finished];
    return send(programmes, 'Saved');
  };
  const remove = () =>
    send(
      machine.programmes.filter(other => other.id !== programme?.id),
      'Deleted',
    );
  return { isBusy, save, remove };
}

/** Whether clothes may be tumble dried, and in what: the washing machine itself, or a dryer beside it. */
function DryerSection({ onOpen }: Pick<MachineSectionProps, 'onOpen'>) {
  const { s: state, act } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const isBuiltIn = !!state.machine?.programmes.some(programme => programme.use === 'dry');
  const isUsed = state.settings.dryer;
  const showsModel = !!state.dryer || isAdding;
  return (
    <>
      <div className="flex min-h-11 items-center gap-3">
        <h2 className="font-medium">Dryer</h2>
        {isBuiltIn && <span className="text-sm text-muted-foreground">Built in</span>}
        <label className="-my-1 ml-auto flex h-11 cursor-pointer items-center pl-4">
          <span className="sr-only">{MACHINE_NAMES.dryer}</span>
          <Switch
            checked={isUsed}
            onCheckedChange={dryer => act('PATCH', '/api/settings', { dryer }, 'Saved')}
          />
        </label>
      </div>
      {isUsed && showsModel && <MachineSection of="dryer" onOpen={onOpen} />}
      {isUsed && !showsModel && !isBuiltIn && (
        <Button
          variant="outline"
          className="-mt-4 justify-self-start"
          aria-label="Add tumble dryer"
          onClick={() => setIsAdding(true)}
        >
          <Icon name="plus" size={18} />
          Add model
        </Button>
      )}
    </>
  );
}

/** Monday first. The numbers are those of `Date.getDay`. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** 4 January 2026 was a Sunday, day 0. */
const nameDay = (day: number, weekday: 'short' | 'long') =>
  new Date(2026, 0, 4 + day).toLocaleDateString('en-GB', { weekday });

function WashDays() {
  const { s: state, act } = useApp();
  const [days, setDays] = useList(state.settings.washDays, washDays =>
    act('PATCH', '/api/settings', { washDays }, 'Saved'),
  );
  const toggle = (day: number) =>
    setDays(list => (list.includes(day) ? list.filter(other => other !== day) : [...list, day]));
  return (
    <section className="grid gap-3" aria-label="Wash days">
      <h2 className="flex justify-between font-medium">
        Wash days
        {!days.length && <span className="text-sm font-normal text-muted-foreground">Any day</span>}
      </h2>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Wash days">
        {WEEK.map(day => (
          <Chip
            key={day}
            isOn={days.includes(day)}
            label={nameDay(day, 'long')}
            onClick={() => toggle(day)}
          >
            {nameDay(day, 'short')}
          </Chip>
        ))}
      </div>
    </section>
  );
}

/** What is open over the page. Without a programme the editor makes a new one. */
type OpenSheet =
  | { of: Which; view: 'which' }
  | { of: Which; view: 'manual' }
  | { of: Which; view: 'edit'; programme: Programme | null };

/** An alert about the dryer leads to it, also on a phone, where it is further down. */
function useScrollToDryer(of?: Which) {
  useEffect(() => {
    if (of === 'dryer') {
      const dryer = document.querySelector(`[aria-label="${MACHINE_NAMES.dryer}"]`);
      dryer?.scrollIntoView({ block: 'center' });
    }
  }, [of]);
}

export function MachineScreen({ of }: { of?: Which }) {
  const { s: state } = useApp();
  const isWide = useWide();
  const [open, setOpen] = useState<OpenSheet | null>(null);
  useScrollToDryer(of);
  const withProgrammes = (['machine', 'dryer'] as const).filter(
    which => state[which]?.state === 'ready' && (which === 'machine' || state.settings.dryer),
  );
  return (
    <Page>
      <MachineHeader isWide={isWide} />
      <div
        className={cn(
          'grid items-start gap-8',
          isWide && 'grid-cols-[minmax(0,480px)_minmax(0,1fr)] gap-x-14',
        )}
      >
        <div className="grid gap-6">
          <MachineSection of="machine" onOpen={view => setOpen({ of: 'machine', view })} />
          <DryerSection onOpen={view => setOpen({ of: 'dryer', view })} />
          <WashDays />
        </div>
        {withProgrammes.length > 0 && (
          <div className="grid min-w-0 gap-8">
            {withProgrammes.map(which => (
              <ProgrammeList
                key={which}
                of={which}
                machine={state[which]!}
                onEdit={programme => setOpen({ of: which, view: 'edit', programme })}
                onAddManual={() => setOpen({ of: which, view: 'manual' })}
              />
            ))}
          </div>
        )}
      </div>
      {open && <MachineSheet open={open} setOpen={setOpen} />}
    </Page>
  );
}

function MachineHeader({ isWide }: { isWide: boolean }) {
  const content = (
    <>
      <Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0">
        <a href="#laundry" aria-label="Laundry" title="Laundry">
          <Icon name="back" />
        </a>
      </Button>
      <h1 className="text-base font-medium">Machine</h1>
    </>
  );
  if (isWide) {
    return <div className="mb-3 flex min-h-11 items-center">{content}</div>;
  }
  return <TopBar isAlone>{content}</TopBar>;
}

function MachineSheet({
  open,
  setOpen,
}: {
  open: OpenSheet;
  setOpen: (open: OpenSheet | null) => void;
}) {
  const { s: state } = useApp();
  const { of } = open;
  const machine = state[of];
  const close = () => setOpen(null);
  if (open.view === 'which') {
    return (
      <Sheet key="which" title={MACHINE_NAMES[of]} close={close}>
        <FindMachine of={of} machine={machine} onDone={close} />
      </Sheet>
    );
  }
  if (!machine) {
    return null;
  }
  if (open.view === 'manual') {
    return (
      <Sheet key="manual" title="Manual" close={close}>
        <ManualForm
          of={of}
          machine={machine}
          onDone={close}
          onChangeModel={() => setOpen({ of, view: 'which' })}
        />
      </Sheet>
    );
  }
  return (
    <ProgrammeEditor
      key={open.programme?.id ?? 'new'}
      of={of}
      machine={machine}
      programme={open.programme}
      close={close}
    />
  );
}
