// Flat measurements of one garment, with a drawing that shows where the tape goes.
import { type FormEvent, useState } from 'react';
import { kindOf } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { type GarmentFit, type GarmentType } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/Field.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { NumberInput } from './form/NumberInput.tsx';
import type { Measure } from './garment-outlines.ts';
import { findOutline, type TapeLine } from './garment-outlines.ts';
import {
  fromTape,
  getMeasureLetter,
  keepFilledIn,
  listMeasures,
  MEASURE_GUIDES,
  suggestHalf,
  toTape,
} from './measurements.ts';

/** Half of the small stroke at each end of a line. */
const END_STROKE = 6;

/** How far along its line the letter stands, so that no two letters touch. In the middle when it is not here. */
const LETTER_AT: Partial<Record<Measure, number>> = {
  length: 0.72,
  inseam: 0.72,
  chest: 0.72,
  hip: 0.72,
  waist: 0.72,
  rise: 0.4,
};

function drawTape([x1, y1, x2, y2]: TapeLine) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const acrossX = (-(y2 - y1) / length) * END_STROKE;
  const acrossY = ((x2 - x1) / length) * END_STROKE;
  const drawEnd = (x: number, y: number) =>
    `M${x - acrossX} ${y - acrossY}l${acrossX * 2} ${acrossY * 2}`;
  return `M${x1} ${y1}L${x2} ${y2}${drawEnd(x1, y1)}${drawEnd(x2, y2)}`;
}

function findLetterSpot(measure: Measure, [x1, y1, x2, y2]: TapeLine) {
  const along = LETTER_AT[measure] ?? 0.5;
  return { x: x1 + (x2 - x1) * along, y: y1 + (y2 - y1) * along };
}

interface MeasureDiagramProps {
  type: GarmentType;
  measures: Measure[];
  /** The one being filled in: the others step back. */
  active: Measure | null;
  onPick: (measure: Measure) => void;
}

/** Where the tape goes, with a letter for each field. */
function MeasureDiagram({ type, measures, active, onPick }: MeasureDiagramProps) {
  const outline = findOutline(type)!;
  return (
    <svg
      className="block w-full bg-tile"
      viewBox="0 0 300 300"
      role="img"
      aria-label={`Where to measure ${kindOf({ type })}`}
    >
      <path d={outline.path} fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" />
      {measures.map((measure, index) => {
        const line = outline.lines[measure]!;
        const letter = findLetterSpot(measure, line);
        const isActive = active === measure;
        return (
          <g
            key={measure}
            className={cn('cursor-pointer', active && !isActive && 'opacity-30')}
            onClick={() => onPick(measure)}
          >
            <path stroke="#111" strokeWidth={isActive ? 3 : 1.6} fill="none" d={drawTape(line)} />
            <circle cx={letter.x} cy={letter.y} r="11" fill="#111" />
            <text
              x={letter.x}
              y={letter.y + 4.6}
              textAnchor="middle"
              fill="#fff"
              fontSize="13"
              fontWeight="500"
            >
              {getMeasureLetter(index)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The same brand, kind and size, already measured. */
const findMeasuredTwin = (item: Item, items: Item[]) =>
  items.find(
    other =>
      other.id !== item.id &&
      other.type === item.type &&
      other.fit &&
      !!item.size &&
      other.size === item.size &&
      other.brand.toLowerCase() === item.brand.toLowerCase(),
  );

/** The measurements while they are being filled in: by hand, from a twin, or from the size chart of the shop. */
function useMeasurements(item: Item, onSaved: () => void) {
  const { s: state, act } = useApp();
  const [fit, setFit] = useState<GarmentFit>(item.fit ?? {});
  const [source, setSource] = useState<'you' | 'shop'>('you');
  const [isReading, setIsReading] = useState(false);
  const [note, setNote] = useState('');
  const twin = findMeasuredTwin(item, state.items);

  const setMeasure = (measure: Measure, size: number | undefined) =>
    setFit({ ...fit, [measure]: size });
  const typeMeasure = (measure: Measure, size: number | undefined) => {
    setSource('you');
    setMeasure(measure, size);
  };
  const copyTwin = () => {
    setFit({ ...twin?.fit });
    setSource('you');
  };
  const readSizeChart = async () => {
    setIsReading(true);
    const { url, type, size } = item;
    const answer = await act<{ fit: GarmentFit; note?: string }>('POST', '/api/fit/sizechart', {
      url,
      type,
      size,
    });
    setIsReading(false);
    if (!answer?.data) {
      return;
    }
    const found = keepFilledIn(answer.data.fit);
    setFit({ ...fit, ...found });
    if (Object.keys(found).length) {
      setSource('shop');
    }
    setNote(answer.data.note ?? '');
  };
  const save = async () => {
    const filledIn = keepFilledIn(fit);
    const change = { fit: Object.keys(filledIn).length ? filledIn : null, src: { fit: source } };
    if (await act('PATCH', `/api/items/${item.id}`, change, 'Measurements saved')) {
      onSaved();
    }
  };
  return { fit, note, twin, isReading, setMeasure, typeMeasure, copyTwin, readSizeChart, save };
}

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
