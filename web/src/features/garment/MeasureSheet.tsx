// Flat measurements of one garment, with a drawing that shows where the tape goes.
import { type FormEvent, useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { NumberInput } from './form/NumberInput.tsx';
import type { Measure } from './garment-outlines.ts';
import { MeasureDiagram } from './MeasureDiagram.tsx';
import {
  fromTape,
  getMeasureLetter,
  listMeasures,
  MEASURE_GUIDES,
  suggestHalf,
  toTape,
} from './measurements.ts';
import { useMeasurements } from './use-measurements.ts';

const getFieldId = (measure: Measure) => `im-${measure}`;

export function MeasureSheet({ item, close }: { item: Item; close: () => void }) {
  const measures = listMeasures(item);
  const form = useMeasurements(item, close);
  const [active, setActive] = useState<Measure | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.save();
  };
  return (
    <Sheet title="Measurements" close={close} isWide>
      <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,.9fr)_minmax(0,1fr)]">
        <div className="mx-auto grid w-full max-w-60 gap-2 sm:max-w-none">
          <MeasureDiagram
            type={item.type}
            measures={measures}
            active={active}
            onPick={measure => document.getElementById(getFieldId(measure))?.focus()}
          />
          <p className="text-[13px] text-muted-foreground">Lay flat, do not stretch</p>
        </div>
        <form className="grid gap-5" onSubmit={submit}>
          <Shortcuts item={item} form={form} />
          {form.note && (
            <p className="text-[13px] text-muted-foreground" role="status">
              {form.note}
            </p>
          )}
          <div className="grid grid-cols-2 items-start gap-x-3 gap-y-4">
            {measures.map((measure, index) => (
              <MeasureField
                key={measure}
                measure={measure}
                letter={getMeasureLetter(index)}
                form={form}
                onActive={isActive => setActive(isActive ? measure : null)}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button>Save</Button>
          </div>
        </form>
      </div>
    </Sheet>
  );
}

type MeasurementsForm = ReturnType<typeof useMeasurements>;

/** Ways not to measure at all. */
function Shortcuts({ item, form }: { item: Item; form: MeasurementsForm }) {
  const hasSizeChart = !!item.url && !!item.size;
  if (!form.twin && !hasSizeChart) {
    return null;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {form.twin && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="max-w-full"
          onClick={form.copyTwin}
        >
          <span className="truncate">Copy from {form.twin.name}</span>
        </Button>
      )}
      {hasSizeChart && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={form.isReading}
          onClick={form.readSizeChart}
        >
          {form.isReading ? <Spinner label="Reading size chart" /> : 'Get size chart'}
        </Button>
      )}
    </div>
  );
}

interface MeasureFieldProps {
  measure: Measure;
  letter: string;
  form: MeasurementsForm;
  onActive: (isActive: boolean) => void;
}

function MeasureField({ measure, letter, form, onActive }: MeasureFieldProps) {
  const guide = MEASURE_GUIDES[measure];
  const kept = form.fit[measure];
  const half = suggestHalf(measure, kept);
  const hint = half ? (
    <button
      type="button"
      className="text-left text-destructive underline underline-offset-2"
      onClick={() => form.setMeasure(measure, half.kept)}
    >
      All the way round? Use {half.onTape}
    </button>
  ) : (
    guide.how
  );
  return (
    <Field label={`${letter} ${guide.name}`} hint={hint}>
      <span className="relative block">
        <NumberInput
          id={getFieldId(measure)}
          className="pr-10"
          value={toTape(measure, kept)}
          onFocusCapture={() => onActive(true)}
          onBlurCapture={() => onActive(false)}
          onChange={onTape => form.typeMeasure(measure, fromTape(measure, onTape))}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] font-normal text-muted-foreground"
        >
          cm
        </span>
      </span>
    </Field>
  );
}
