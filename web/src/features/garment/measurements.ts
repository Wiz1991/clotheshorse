// The flat measurements of a garment: which ones there are, and how a number on the tape is kept.
import type { GarmentFit, Item } from '../../../../shared/types.ts';
import { findOutline, type Measure } from './garment-outlines.ts';

export interface MeasureGuide {
  name: string;
  /** Where the tape goes. */
  how: string;
  /** Kept as a full circumference, but easiest to measure straight across. So it is doubled when it is saved. */
  isAround?: boolean;
  /** Straight across, more than this in cm was probably measured all the way round. */
  most: number;
}

export const MEASURE_GUIDES: Record<Measure, MeasureGuide> = {
  chest: { name: 'Chest', how: 'Armpit to armpit', most: 90 },
  shoulder: { name: 'Shoulders', how: 'Seam to seam', most: 80 },
  length: { name: 'Length', how: 'Shoulder to hem', most: 170 },
  sleeve: { name: 'Sleeve', how: 'Shoulder seam to cuff', most: 95 },
  waist: { name: 'Waist', how: 'Across the top', isAround: true, most: 75 },
  hip: { name: 'Hips', how: 'Across the widest part', isAround: true, most: 85 },
  rise: { name: 'Rise', how: 'Crotch to waistband', most: 50 },
  inseam: { name: 'Leg', how: 'Crotch to hem', most: 110 },
  hem: { name: 'Hem', how: 'Across one leg', most: 45 },
};

/** The letter that ties a line in the drawing to its field. */
export const getMeasureLetter = (index: number) => 'ABCDEFG'[index];

export const canMeasure = (item: Pick<Item, 'type'>) => !!findOutline(item.type);

export const listMeasures = (item: Pick<Item, 'type'>) =>
  Object.keys(findOutline(item.type)?.lines ?? {}) as Measure[];

/** The ones that are known, by name. */
export function listMeasurements({ fit }: Pick<Item, 'fit'>) {
  const measures = Object.keys(MEASURE_GUIDES) as Measure[];
  return measures.flatMap(measure => {
    const size = fit?.[measure];
    return size ? [{ name: MEASURE_GUIDES[measure].name, size }] : [];
  });
}

/** Without the empty ones and the zeros. */
export const keepFilledIn = (fit: GarmentFit = {}): GarmentFit =>
  Object.fromEntries(Object.entries(fit).filter(([, size]) => size));

const halve = (size: number) => Math.round(size * 5) / 10;

/** What the tape says: half of a circumference. */
export function toTape(measure: Measure, kept: number | undefined) {
  if (kept === undefined || !MEASURE_GUIDES[measure].isAround) {
    return kept;
  }
  return halve(kept);
}

export function fromTape(measure: Measure, onTape: number | undefined) {
  if (onTape === undefined) {
    return undefined;
  }
  return MEASURE_GUIDES[measure].isAround ? onTape * 2 : onTape;
}

/** When a number is so large that it must be the way round, half of it: as the tape would say, and as it is kept. */
export function suggestHalf(measure: Measure, kept: number | undefined) {
  const guide = MEASURE_GUIDES[measure];
  const onTape = toTape(measure, kept);
  if (kept === undefined || onTape === undefined || onTape <= guide.most) {
    return null;
  }
  const half = halve(onTape);
  return { onTape: half, kept: guide.isAround ? kept / 2 : half };
}
