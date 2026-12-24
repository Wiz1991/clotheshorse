// The washing machine, the dryer and the wash days: everything about washing that is set once. Programmes that could not be read for certain ask to be checked.
import { useEffect, useState } from 'react';
import type { Programme } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { DryerSection } from './DryerSection.tsx';
import { FindMachine } from './FindMachine.tsx';
import { MachineSection } from './MachineSection.tsx';
import { ManualForm } from './ManualForm.tsx';
import { MACHINE_NAMES, type Which } from './machine-text.ts';
import { ProgrammeEditor } from './ProgrammeEditor.tsx';
import { ProgrammeList } from './ProgrammeList.tsx';
import { WashDays } from './WashDays.tsx';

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
