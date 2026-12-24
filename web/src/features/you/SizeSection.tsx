import { DepartmentControl } from '../../components/DepartmentControl.tsx';
import { useApp } from '../../lib/store.tsx';
import { BodyForm } from '../../ui/BodyForm.tsx';
import { Best } from '../../ui/FitCheck.tsx';
import { UnitSwitch } from '../../ui/FitReport.tsx';
import { UsualSizes } from '../../ui/Sizes.tsx';
import { useSaveSettings } from './settings/use-save-settings.ts';
import { TitledSection } from './TitledSection.tsx';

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
      <Best />
    </div>
  );
}
