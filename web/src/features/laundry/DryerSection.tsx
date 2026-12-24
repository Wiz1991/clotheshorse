import { useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Switch } from '../../components/ui/switch.tsx';
import { useApp } from '../../lib/store.tsx';
import { MachineSection, type MachineSectionProps } from './MachineSection.tsx';
import { MACHINE_NAMES } from './machine-text.ts';

/** Whether clothes may be tumble dried, and in what: the washing machine itself, or a dryer beside it. */
export function DryerSection({ onOpen }: Pick<MachineSectionProps, 'onOpen'>) {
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
