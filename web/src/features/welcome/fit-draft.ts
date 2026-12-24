// The rules of the step Fit: what was typed over what is saved, what cannot be right, and what is sent.
import type { Body, Settings } from '../../../../shared/types.ts';
import type { BodyKey, Unit } from '../../lib/figure/index.ts';
import { BODY_RANGES } from '../body/body-measures.ts';

/** What was typed and not saved yet. Null: emptied. Lengths are in centimetres. */
export interface FitDraft {
  dept?: Settings['dept'];
  born?: number | null;
  body: Partial<Record<BodyKey, number | null>>;
  sizes: Record<string, string>;
}

export const TAPE_PARTS: BodyKey[] = ['chest', 'waist', 'hip', 'inseam'];
const CM_PER_INCH = 2.54;
const EARLIEST_BIRTH_YEAR = 1920;
const YOUNGEST_AGE = 13;

export function getLength(draft: FitDraft, saved: Body, part: BodyKey) {
  const typed = draft.body[part];
  return typed === undefined ? saved[part] : (typed ?? undefined);
}

export const getBirthYear = (draft: FitDraft, saved?: number) =>
  draft.born === undefined ? saved : (draft.born ?? undefined);

/** Outside it is a slip of the tape or the wrong unit. */
export function isLengthOdd(part: BodyKey, length?: number) {
  const [shortest, longest] = BODY_RANGES[part];
  return length !== undefined && (length < shortest || length > longest);
}

export const isBirthYearOdd = (year?: number) =>
  year !== undefined &&
  (year < EARLIEST_BIRTH_YEAR || year > new Date().getFullYear() - YOUNGEST_AGE);

export function hasOddValue(draft: FitDraft, { body, look }: Settings) {
  const parts: BodyKey[] = ['height', ...TAPE_PARTS];
  return (
    isBirthYearOdd(getBirthYear(draft, look.born)) ||
    parts.some(part => isLengthOdd(part, getLength(draft, body, part)))
  );
}

/** Quarters of an inch or millimetres, as a tape shows them. */
export const toUnit = (length: number, unit: Unit) =>
  unit === 'in' ? Math.round((length / CM_PER_INCH) * 4) / 4 : Math.round(length * 10) / 10;

export const toCentimetres = (length: number, unit: Unit) =>
  Math.round(length * (unit === 'in' ? CM_PER_INCH : 1) * 10) / 10;

export const toExample = (centimetres: number, unit: Unit) =>
  String(Math.round(centimetres / (unit === 'in' ? CM_PER_INCH : 1)));

/** The whole body is sent, because the server replaces it. */
function mergeBody(saved: Body, typed: FitDraft['body']) {
  const body: Body = { ...saved };
  for (const [part, length] of Object.entries(typed) as [BodyKey, number | null][]) {
    if (length === null) {
      delete body[part];
    } else {
      body[part] = length;
    }
  }
  return body;
}

function mergeSizes(saved: Settings['sizes'], typed: FitDraft['sizes']) {
  const sizes = Object.entries({ ...saved, ...typed })
    .map(([kind, size]) => [kind, size.trim()])
    .filter(([, size]) => size);
  return Object.fromEntries(sizes) as Settings['sizes'];
}

/** Only what was touched. Empty when nothing was. */
export function buildFitPatch(draft: FitDraft, settings: Settings) {
  return {
    ...(Object.keys(draft.body).length && { body: mergeBody(settings.body, draft.body) }),
    ...(Object.keys(draft.sizes).length && { sizes: mergeSizes(settings.sizes, draft.sizes) }),
    ...(draft.born !== undefined && { look: { born: draft.born } }),
    ...(draft.dept && { dept: draft.dept }),
  };
}
