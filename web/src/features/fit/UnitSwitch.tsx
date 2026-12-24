import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { setUnit, useUnit } from './use-unit.ts';

export const UnitSwitch = () => (
  <SegmentedControl
    label="Units"
    value={useUnit()}
    onChange={setUnit}
    options={[
      ['cm', 'cm'],
      ['in', 'in'],
    ]}
  />
);
