import type { FitRow } from '../../../../shared/logic.ts';
import type { Body, GarmentFit } from '../../../../shared/types.ts';
import { formatLength } from '../../lib/figure/index.ts';
import type { Judged } from '../../lib/fitcheck/index.ts';
import { PartCell, ResultCell, ResultTable, ValueCell } from './ResultTable.tsx';
import { useUnit } from './use-unit.ts';

interface Measure {
  onBody: (body: Body) => number | undefined;
  onGarment: (fit: GarmentFit) => number | undefined;
}

/** The same measure on the person and on the garment, both all the way round where that is how it is worn. */
const MEASURES: Record<string, Measure | undefined> = {
  Chest: { onBody: body => body.chest, onGarment: fit => fit.chest && fit.chest * 2 },
  Shoulders: { onBody: body => body.shoulder, onGarment: fit => fit.shoulder },
  Sleeves: { onBody: body => body.arm, onGarment: fit => fit.sleeve },
  Waist: { onBody: body => body.waist, onGarment: fit => fit.waist },
  Hips: { onBody: body => body.hip, onGarment: fit => fit.hip },
  Leg: { onBody: body => body.inseam, onGarment: fit => fit.inseam },
};

const isOff = (row: FitRow) => row.k === 'tight' || row.k === 'loose';

export interface FitTableProps {
  judged: Judged;
  body: Body;
  /** The measurements of the garment. */
  fit?: GarmentFit;
}

/** The person beside the garment. */
export function FitTable({ judged, body, fit }: FitTableProps) {
  const unit = useUnit();
  if (!judged.rows.length) {
    return null;
  }
  const format = (length?: number) => (length === undefined ? '' : formatLength(length, unit));
  const canBeTailored = judged.rows.some(row => isOff(row) && row.fix);
  const offState = judged.k === 'warn' ? 'warn' : 'bad';
  return (
    <ResultTable
      columns={['Part', 'You', 'Garment', 'Result', ...(canBeTailored ? ['Tailor'] : [])]}
    >
      {judged.rows.map(row => {
        const measure = MEASURES[row.part];
        return (
          <tr key={row.part}>
            <PartCell>{row.part}</PartCell>
            <ValueCell isNumber>{format(measure?.onBody(body))}</ValueCell>
            <ValueCell isNumber>{fit && format(measure?.onGarment(fit))}</ValueCell>
            <ResultCell state={isOff(row) ? offState : 'ok'} text={row.text} />
            {canBeTailored && (
              <td className="py-2.5 text-muted-foreground">{isOff(row) && row.fix}</td>
            )}
          </tr>
        );
      })}
    </ResultTable>
  );
}
