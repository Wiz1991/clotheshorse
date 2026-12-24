import { type FitRow, kindOf, slot } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import { formatDifference, type Unit } from '../figure/units.ts';
import { list } from '../words.ts';

type Level = FitRow['k'];

const GIRTH_WORDS: Record<Level, string> = {
  tight: 'Too tight',
  snug: 'Close',
  good: 'Right',
  roomy: 'Roomy',
  loose: 'Too big',
};
const LENGTH_WORDS: Record<Level, string> = {
  tight: 'Too short',
  snug: 'A bit short',
  good: 'Right',
  roomy: 'A bit long',
  loose: 'Too long',
};
const WIDTH_WORDS: Record<Level, string> = {
  tight: 'Too narrow',
  snug: 'Narrow',
  good: 'Right',
  roomy: 'Wide',
  loose: 'Too wide',
};

export function describeLevel(row: Pick<FitRow, 'part' | 'k'>): string {
  if (row.part === 'Sleeves' || row.part === 'Leg') {
    return LENGTH_WORDS[row.k];
  }
  return (row.part === 'Shoulders' ? WIDTH_WORDS : GIRTH_WORDS)[row.k];
}

/** The same against the best-fitting piece. */
export function describeDifference(row: { part: string; d: number }, unit: Unit): string {
  if (Math.abs(row.d) < 0.3) {
    return 'The same';
  }
  const isLength = /Length|Leg|Sleeves|Rise/.test(row.part);
  const [more, less] = isLength ? ['longer', 'shorter'] : ['wider', 'narrower'];
  const amount = formatDifference(row.d, unit).replace(/^[+−]/, '');
  return `${amount} ${row.d > 0 ? more : less}`;
}

/** What to ask a shop that gives no garment measurements. The name of the product, when known, says which one is meant. */
export function writeQuestion(type: GarmentType, sizes: string[], name?: string): string {
  const kind = kindOf({ type });
  const verb = /[^s]s$/.test(kind) ? 'measure' : 'measures';
  const inSizes = sizes.length ? ` in ${sizes.length > 1 ? 'sizes' : 'size'} ${list(sizes)}` : '';
  return `Hello, could you tell me what the ${name?.trim() || kind} ${verb} laid flat${inSizes}? I need ${listMeasurements(type)}, in centimetres. I mean the garment itself, not the body size it is made for. Thank you.`;
}

function listMeasurements(type: GarmentType): string {
  const part = slot({ type });
  if (type === 'skirt') {
    return 'the waist, the hips and the length';
  }
  if (part === 'bottom') {
    return 'the waist, the hips and the inside leg';
  }
  if (part === 'full') {
    return 'the chest, the waist, the hips and the length';
  }
  return 'the chest from armpit to armpit, the shoulders, the sleeve and the length';
}
