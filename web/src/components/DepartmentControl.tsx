import type { Settings } from '../../../shared/types.ts';
import { SegmentedControl } from './ui/SegmentedControl.tsx';

type Department = Settings['dept'];

const DEPARTMENTS: [Department, string][] = [
  ['women', 'Women'],
  ['men', 'Men'],
  ['any', 'Both'],
];

export interface DepartmentControlProps {
  value: Department;
  onChange: (department: Department) => void;
}

/** Which clothes a shop has to show. */
export const DepartmentControl = (props: DepartmentControlProps) => (
  <SegmentedControl label="Department" options={DEPARTMENTS} {...props} />
);
