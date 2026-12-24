// The fields of the form for one programme. What could not be read for certain is marked "Check".
import type { ReactNode } from 'react';
import type { Action, Dryness, Fabric, Machine, Programme } from '../../../../shared/types.ts';
import { degrees } from '../../../../shared/washing.ts';
import { Chip } from '../../components/ui/Chip.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.tsx';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import { FIELD_HEIGHT } from './machine-styles.ts';
import { DRYNESS_NAMES } from './machine-text.ts';
import { canWash, listSpins, listTemperatures, toggleIn } from './programme-draft.ts';

const FABRIC_NAMES: Record<Fabric, string> = {
  cotton: 'Cotton',
  synthetic: 'Synthetics',
  mixed: 'Mixed',
  delicate: 'Delicates',
  wool: 'Wool',
  silk: 'Silk',
  hand: 'Hand wash',
  denim: 'Jeans',
  dark: 'Darks',
  shirts: 'Shirts',
  sport: 'Sportswear',
  outdoor: 'Rainwear',
  down: 'Down',
  towels: 'Towels',
};
const USE_NAMES: Record<Programme['use'], string> = {
  wash: 'Wash',
  dry: 'Dry',
  washdry: 'Wash and dry',
  other: 'Other',
};
const MOVEMENTS: [Action, string][] = [
  ['normal', 'Normal'],
  ['mild', 'Gentle'],
  ['verymild', 'Very gentle'],
];
const HEATS: ['mild' | 'normal', string][] = [
  ['mild', 'Low'],
  ['normal', 'Normal'],
];

interface FieldProps {
  draft: Programme;
  change: (part: Partial<Programme>) => void;
}

const ChoiceSelect = ({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  options: [value: string, text: string][];
  placeholder?: string;
}) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className="h-11! w-full pointer-fine:h-9!">
      <SelectValue placeholder={placeholder} />
    </SelectTrigger>
    <SelectContent>
      {options.map(([option, text]) => (
        <SelectItem key={option} value={option}>
          {text}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/** Several that can be on at once. */
const ChipGroup = ({
  label,
  isUnsure,
  children,
}: {
  label: string;
  isUnsure: boolean;
  children: ReactNode;
}) => (
  <div className="grid gap-2" role="group" aria-label={label}>
    <p className="flex justify-between text-sm font-medium">
      {label}
      {isUnsure && <span className="font-normal text-warn">Check</span>}
    </p>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

export const NameField = ({ draft, change }: FieldProps) => (
  <Field label="Name" isUnsure={draft.unsure.includes('name')}>
    <Input
      className={FIELD_HEIGHT}
      value={draft.name}
      onChange={event => change({ name: event.target.value })}
      required
      maxLength={60}
      placeholder={canWash(draft) ? 'Cottons' : 'Cupboard dry'}
      autoComplete="off"
    />
  </Field>
);

export const UseField = ({ draft, change }: FieldProps) => (
  <Field label="Does">
    <ChoiceSelect
      value={draft.use}
      onChange={use => change({ use: use as Programme['use'] })}
      options={Object.entries(USE_NAMES)}
    />
  </Field>
);

export const FabricsField = ({ draft, change }: FieldProps) => (
  <ChipGroup label="For" isUnsure={draft.unsure.includes('fabrics')}>
    {(Object.keys(FABRIC_NAMES) as Fabric[]).map(fabric => (
      <Chip
        key={fabric}
        isOn={draft.fabrics.includes(fabric)}
        onClick={() => change({ fabrics: toggleIn(draft.fabrics, fabric), special: undefined })}
      >
        {FABRIC_NAMES[fabric]}
      </Chip>
    ))}
  </ChipGroup>
);

/** How the drum moves. For a dryer the same figure is the heat. */
export function ActionField({ draft, change }: FieldProps) {
  const isMovement = canWash(draft);
  const label = isMovement ? 'Movement' : 'Heat';
  return (
    <div className="grid justify-items-start gap-2">
      <p className="text-sm font-medium">{label}</p>
      {isMovement ? (
        <SegmentedControl
          label={label}
          value={draft.action}
          onChange={action => change({ action })}
          options={MOVEMENTS}
        />
      ) : (
        <SegmentedControl
          label={label}
          value={draft.action === 'normal' ? 'normal' : 'mild'}
          onChange={action => change({ action })}
          options={HEATS}
        />
      )}
    </div>
  );
}

export const DrynessField = ({ draft, change }: FieldProps) => (
  <Field label="Dryness" isUnsure={draft.unsure.includes('level')}>
    <ChoiceSelect
      value={draft.level ?? ''}
      onChange={level => change({ level: level as Dryness })}
      options={Object.entries(DRYNESS_NAMES)}
      placeholder="Cupboard dry"
    />
  </Field>
);

export const TemperaturesField = ({ draft, change }: FieldProps) => (
  <ChipGroup label="Temperatures" isUnsure={draft.unsure.includes('temps')}>
    {listTemperatures(draft).map(temperature => (
      <Chip
        key={temperature}
        isOn={draft.temps.includes(temperature)}
        onClick={() => change({ temps: toggleIn(draft.temps, temperature) })}
      >
        {degrees(temperature)}
      </Chip>
    ))}
  </ChipGroup>
);

export const SpinField = ({ draft, change, machine }: FieldProps & { machine: Machine }) => (
  <Field label="Top spin" isUnsure={draft.unsure.includes('spin')}>
    <ChoiceSelect
      value={draft.spin === undefined ? '' : String(draft.spin)}
      onChange={spin => change({ spin: Number(spin) })}
      options={listSpins(machine, draft).map(spin => [String(spin), spin ? String(spin) : 'Off'])}
      placeholder="rpm"
    />
  </Field>
);

export const LoadField = ({ draft, change }: FieldProps) => (
  <Field label="Load, kg" isUnsure={draft.unsure.includes('kg')}>
    <NumberInput
      value={draft.kg}
      onChange={kg => change({ kg: kg || undefined })}
      placeholder="4"
    />
  </Field>
);

export const MinutesField = ({ draft, change }: FieldProps) => (
  <Field label="Minutes">
    <NumberInput
      value={draft.minutes}
      onChange={minutes => change({ minutes: minutes || undefined })}
      placeholder="60"
    />
  </Field>
);
