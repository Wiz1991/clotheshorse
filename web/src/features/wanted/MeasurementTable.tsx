import { useMemo, useState } from 'react';
import type { GarmentType } from '../../../../shared/types.ts';
import { FIELD_BOX } from '../../components/ui/field-classes.ts';
import { dropFullStop } from '../../lib/drop-full-stop.ts';
import { drawFlatPicture, type FlatKey, listFlatParts } from '../../lib/figure/index.ts';
import { useUnit } from '../../ui/FitReport.tsx';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import type { FitsBySize } from './check-draft.ts';

type FlatPart = ReturnType<typeof listFlatParts>[number];

const CM_PER_INCH = 2.54;
const DRAWING_COLOUR = '#cbc4b7';

const roundToTenth = (length: number) => Math.round(length * 10) / 10;
/** Some widths are measured flat, but saved all the way round. */
const countSides = (part: FlatPart) => (part.twice ? 2 : 1);

export interface MeasurementTableProps {
  type: GarmentType;
  sizes: string[];
  fits: FitsBySize;
  onChange: (fits: FitsBySize) => void;
}

/** Flat measurements for one or several sizes, next to a drawing that shows where each is taken. */
export function MeasurementTable({ type, sizes, fits, onChange }: MeasurementTableProps) {
  const unit = useUnit();
  const [activePart, setActivePart] = useState<FlatKey | null>(null);
  const drawing = useMemo(
    () => drawFlatPicture({ type, hex: DRAWING_COLOUR }, { guide: true, active: activePart }),
    [type, activePart],
  );
  return (
    <div className="grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
      <div
        className="grid place-items-center bg-tile p-3 [&>svg]:h-auto [&>svg]:max-h-72 [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: drawing }}
      />
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th scope="col" className="pb-2 text-left font-normal text-muted-foreground">
              Flat, {unit}
            </th>
            {sizes.map((size, index) => (
              <th scope="col" key={index} className="pb-2 font-normal">
                {size}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {listFlatParts(type).map((part, index) => (
            <tr key={part.k}>
              <PartHeading part={part} number={index + 1} />
              {sizes.map((size, column) => (
                <MeasurementCell
                  key={column}
                  part={part}
                  size={size}
                  fits={fits}
                  onChange={onChange}
                  onActive={setActivePart}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const PartHeading = ({ part, number }: { part: FlatPart; number: number }) => (
  <th scope="row" className="py-1.5 pr-3 text-left font-normal">
    <span className="grid grid-cols-[1.25rem_minmax(0,1fr)]">
      <span className="text-muted-foreground">{number}</span>
      <span>
        {part.label}
        <span className="block text-[13px] text-muted-foreground max-sm:hidden">
          {dropFullStop(part.how)}
        </span>
      </span>
    </span>
  </th>
);

interface MeasurementCellProps extends Pick<MeasurementTableProps, 'fits' | 'onChange'> {
  part: FlatPart;
  size: string;
  /** The part whose field has the focus. */
  onActive: (part: FlatKey | null) => void;
}

function MeasurementCell({ part, size, fits, onChange, onActive }: MeasurementCellProps) {
  const unit = useUnit();
  const factor = unit === 'in' ? CM_PER_INCH : 1;
  const sides = countSides(part);
  const saved = fits[size]?.[part.k];
  const save = (typed: number | undefined) => {
    const length = typed ? roundToTenth(typed * factor * sides) : undefined;
    onChange({ ...fits, [size]: { ...fits[size], [part.k]: length } });
  };
  return (
    <td className="w-18 py-1.5 pl-2 sm:w-20">
      <NumberInput
        key={unit}
        className={`${FIELD_BOX} px-2! text-center`}
        aria-label={`${part.label}${size ? `, ${size}` : ''}, ${unit}`}
        value={saved === undefined ? undefined : roundToTenth(saved / sides / factor)}
        onFocusCapture={() => onActive(part.k)}
        onBlurCapture={() => onActive(null)}
        onChange={save}
      />
    </td>
  );
}
