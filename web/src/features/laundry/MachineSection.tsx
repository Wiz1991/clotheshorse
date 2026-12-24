// Which machine it is. Until its programmes are known, what is needed for that stands here too.
import type { Machine } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { SheetInPlace } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { MENU_ROW } from '../planning/control-classes.ts';
import { FindMachine } from './FindMachine.tsx';
import { FormButtons } from './FormButtons.tsx';
import { ManualForm } from './ManualForm.tsx';
import { QUIET_BUTTON } from './machine-styles.ts';
import { getMachineName, getMachineUrl, MACHINE_NAMES, type Which } from './machine-text.ts';

export type MachineView = 'which' | 'manual';
export interface MachineSectionProps {
  of: Which;
  onOpen: (view: MachineView) => void;
}

const describeSizes = (of: Which, { kg, dryKg, sample }: Machine) =>
  [
    kg && `${of === 'dryer' ? 'Dries' : 'Washes'} ${kg} kg`,
    dryKg && `dries ${dryKg} kg`,
    sample && 'example',
  ]
    .filter(Boolean)
    .join(', ');

export function MachineSection({ of, onOpen }: MachineSectionProps) {
  const { s: state } = useApp();
  const machine = state[of];
  const sizes = machine && describeSizes(of, machine);
  return (
    <section className="grid gap-2" aria-label={MACHINE_NAMES[of]}>
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 className="font-medium">{MACHINE_NAMES[of]}</h2>
        {machine && machine.state !== 'working' && <ChangeMenu of={of} onOpen={onOpen} />}
      </div>
      {machine && (
        <p className="text-sm">
          {getMachineName(machine)}
          {sizes && <span className="block text-muted-foreground">{sizes}</span>}
        </p>
      )}
      <SheetInPlace value={true}>
        {!machine && <FindMachine of={of} />}
        {machine?.state === 'working' && <ReadingManual of={of} machine={machine} />}
        {machine?.state === 'failed' && (
          <ManualForm of={of} machine={machine} onChangeModel={() => onOpen('which')} />
        )}
      </SheetInPlace>
    </section>
  );
}

function ChangeMenu({ of, onOpen }: MachineSectionProps) {
  const { s: state, act } = useApp();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={QUIET_BUTTON}
          aria-label={`Change ${MACHINE_NAMES[of].toLowerCase()}`}
        >
          Change
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className={MENU_ROW} onSelect={() => onOpen('which')}>
          Model
        </DropdownMenuItem>
        {able(state, 'read') && (
          <DropdownMenuItem className={MENU_ROW} onSelect={() => onOpen('manual')}>
            Manual
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className={MENU_ROW}
          variant="destructive"
          onSelect={() => act('DELETE', getMachineUrl(of), undefined, 'Deleted')}
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ReadingManual({ of, machine }: { of: Which; machine: Machine }) {
  const { act } = useApp();
  return (
    <div className="grid gap-5">
      <div className="grid min-h-28 place-items-center">
        <Spinner label={machine.step ?? 'Reading'} />
      </div>
      <FormButtons>
        <Button
          variant="outline"
          onClick={() => act('POST', getMachineUrl(of, '/stop'), undefined, 'Stopped')}
        >
          Stop
        </Button>
      </FormButtons>
    </div>
  );
}
