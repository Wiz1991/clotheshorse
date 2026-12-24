import { FIELD_BOX } from '../../components/ui/field-classes.ts';
import { cn } from '../../lib/cn.ts';
import { BODY_PARTS, type BodyKey } from '../../lib/figure/index.ts';
import { useUnit } from '../fit/use-unit.ts';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import { isLengthOdd, toCentimetres, toExample, toUnit } from './fit-draft.ts';

export const INPUT_WITH_ERROR = `${FIELD_BOX} aria-invalid:border-destructive`;

export interface LengthInputProps {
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
export function LengthInput({
  part,
  value,
  onChange,
  onLeave,
  wasTried,
  example,
}: LengthInputProps) {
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
