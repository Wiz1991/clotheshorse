import { DepartmentControl } from '../../components/DepartmentControl.tsx';
import { useApp } from '../../lib/store.tsx';
import { BodyForm } from '../body/BodyForm.tsx';
import { BestFits } from '../fit/BestFits.tsx';
import { UnitSwitch } from '../fit/UnitSwitch.tsx';
import { useSaveSettings } from './settings/use-save-settings.ts';
import { TitledSection } from './TitledSection.tsx';
import { UsualSizes } from './UsualSizes.tsx';

export function SizeSection() {
  const { s: state } = useApp();
  const save = useSaveSettings();
  return (
    <div className="grid gap-8">
      <TitledSection
        title="Usual sizes"
        action={<DepartmentControl value={state.settings.dept} onChange={dept => save({ dept })} />}
      >
        <UsualSizes />
      </TitledSection>
      <TitledSection title="Your body" action={<UnitSwitch />}>
        <BodyForm />
      </TitledSection>
      <BestFits />
    </div>
  );
}
