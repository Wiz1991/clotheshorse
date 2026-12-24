import { kindOf } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import { cn } from '../../lib/cn.ts';
import { findOutline, type Measure, type TapeLine } from './garment-outlines.ts';
import { getMeasureLetter } from './measurements.ts';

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

export interface MeasureDiagramProps {
  type: GarmentType;
  measures: Measure[];
  /** The one being filled in: the others step back. */
  active: Measure | null;
  onPick: (measure: Measure) => void;
}

/** Where the tape goes, with a letter for each field. */
export function MeasureDiagram({ type, measures, active, onPick }: MeasureDiagramProps) {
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
