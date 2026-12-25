// Only what the size check and the stylist work with. Nothing is filled in by guessing.
import { type FormEvent, type ReactNode, useState } from 'react';
import { DepartmentControl } from '../../components/DepartmentControl.tsx';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/accordion.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { FIELD_BOX, FIELD_HEIGHT } from '../../components/ui/field-classes.ts';
import { Input } from '../../components/ui/input.tsx';
import { cn } from '../../lib/cn.ts';
import type { BodyKey } from '../../lib/figure/index.ts';
import { BODY_PARTS } from '../../lib/figure/index.ts';
import { useApp } from '../../lib/store.tsx';
import { UnitSwitch } from '../fit/UnitSwitch.tsx';
import { useUnit } from '../fit/use-unit.ts';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import {
  buildFitPatch,
  type FitDraft,
  getBirthYear,
  getLength,
  hasOddValue,
  isBirthYearOdd,
  isLengthOdd,
  TAPE_PARTS,
  toCentimetres,
  toExample,
  toUnit,
} from './fit-draft.ts';

const INPUT_WITH_ERROR = `${FIELD_BOX} aria-invalid:border-destructive`;

interface LengthInputProps {
  part: BodyKey;
  /** In centimetres, whatever unit it is typed in. */
  value?: number;
  onChange: (centimetres: number | null) => void;
  onLeave: () => void;
  wasTried: boolean;
  /** In centimetres. */
  example?: number;
}

/** One measurement of the body, in the unit the person has chosen. */
function LengthInput({ part, value, onChange, onLeave, wasTried, example }: LengthInputProps) {
  const unit = useUnit();
  const name = BODY_PARTS.find(([key]) => key === part)![1];
  return (
    <label className="grid content-start gap-1.5 text-sm">
      {name}
      <span className="relative">
        <NumberInput
          // another unit is another number, also while the field has the focus
          key={unit}
          className={cn(FIELD_BOX, 'pr-9 aria-invalid:border-destructive')}
          value={value === undefined ? undefined : toUnit(value, unit)}
          onChange={typed => onChange(typed ? toCentimetres(typed, unit) : null)}
          onBlurCapture={onLeave}
          aria-label={`${name}, ${unit}`}
          aria-invalid={wasTried && isLengthOdd(part, value)}
          placeholder={example ? toExample(example, unit) : undefined}
        />
        <span
          className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] font-normal text-muted-foreground"
          aria-hidden="true"
        >
          {unit}
        </span>
      </span>
    </label>
  );
}

/** The button that sends it stands outside the form. */
export const FIT_FORM_ID = 'fit-step';
const EMPTY_DRAFT: FitDraft = { body: {}, sizes: {} };
const EXAMPLE_HEIGHT = 175;
const USUAL_SIZES = [
  { kind: 'top', label: 'Top', example: 'M' },
  { kind: 'bottom', label: 'Bottoms', example: '32' },
  { kind: 'shoes', label: 'Shoes', example: '43' },
];

interface FitStepProps {
  draft?: FitDraft;
  onChange: (draft: FitDraft) => void;
  onSaved: () => void;
}

export function FitStep({ draft = EMPTY_DRAFT, onChange, onSaved }: FitStepProps) {
  const { s: state, act } = useApp();
  const { settings } = state;
  /** Only then is anything marked as wrong. */
  const [wasTried, setWasTried] = useState(false);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (hasOddValue(draft, settings)) {
      setWasTried(true);
      return;
    }
    const patch = buildFitPatch(draft, settings);
    const hasChanges = Object.keys(patch).length > 0;
    if (!hasChanges || (await act('PATCH', '/api/settings', patch, 'Saved'))) {
      onSaved();
    }
  };
  const renderLength = (part: BodyKey, example?: number) => (
    <LengthInput
      key={part}
      part={part}
      value={getLength(draft, settings.body, part)}
      onChange={length => onChange({ ...draft, body: { ...draft.body, [part]: length } })}
      onLeave={() => setWasTried(true)}
      wasTried={wasTried}
      example={example}
    />
  );
  const birthYear = getBirthYear(draft, settings.look.born);
  const hasTapeLength = TAPE_PARTS.some(part => getLength(draft, settings.body, part));
  return (
    <form id={FIT_FORM_ID} noValidate onSubmit={save} className="grid gap-5">
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-5 text-sm">
        <Choice title="Department">
          <DepartmentControl
            value={draft.dept ?? settings.dept}
            onChange={dept => onChange({ ...draft, dept })}
          />
        </Choice>
        <Choice title="Units">
          <UnitSwitch />
        </Choice>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {renderLength('height', EXAMPLE_HEIGHT)}
        <label className="grid content-start gap-1.5 text-sm">
          Birth year
          <NumberInput
            className={INPUT_WITH_ERROR}
            inputMode="numeric"
            value={birthYear}
            onChange={born => onChange({ ...draft, born: born ?? null })}
            onBlurCapture={() => setWasTried(true)}
            aria-invalid={wasTried && isBirthYearOdd(birthYear)}
            placeholder="1999"
          />
        </label>
      </div>
      <SizeFields
        sizes={{ ...settings.sizes, ...draft.sizes }}
        onChange={(kind, size) => onChange({ ...draft, sizes: { ...draft.sizes, [kind]: size } })}
      />
      <Measurements isOpen={hasTapeLength}>
        {TAPE_PARTS.map(part => renderLength(part))}
      </Measurements>
    </form>
  );
}

/** The title is for the eye: the control has the same name. */
const Choice = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="grid gap-1.5">
    <span className="font-medium" aria-hidden="true">
      {title}
    </span>
    {children}
  </div>
);

interface SizeFieldsProps {
  sizes: Record<string, string>;
  onChange: (kind: string, size: string) => void;
}

const SizeFields = ({ sizes, onChange }: SizeFieldsProps) => (
  <fieldset>
    <legend className="mb-1.5 text-sm font-medium">Usual sizes</legend>
    <div className="grid grid-cols-3 gap-3">
      {USUAL_SIZES.map(({ kind, label, example }) => (
        <Field key={kind} label={label}>
          <Input
            className={FIELD_HEIGHT}
            value={sizes[kind] ?? ''}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder={example}
            onChange={event => onChange(kind, event.target.value)}
          />
        </Field>
      ))}
    </div>
  </fieldset>
);

const Measurements = ({ isOpen, children }: { isOpen: boolean; children: ReactNode }) => (
  <Accordion
    type="single"
    collapsible
    defaultValue={isOpen ? 'tape' : undefined}
    className="border-y"
  >
    <AccordionItem value="tape" className="-mx-1">
      <AccordionTrigger className="items-center px-1 py-3 font-normal hover:no-underline">
        Measurements
      </AccordionTrigger>
      <AccordionContent>
        <div className="grid grid-cols-2 gap-3 px-1">{children}</div>
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);
