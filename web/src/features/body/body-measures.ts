// The rules of the form with the measurements of the person.
import type { Body } from '../../../../shared/types.ts';
import { BODY_PARTS, type BodyKey, type Unit } from '../../lib/figure/index.ts';

/** What was typed and not saved yet. Nothing: that measurement was emptied. */
export type BodyChanges = Partial<Record<BodyKey, number | null>>;

const CM_PER_INCH = 2.54;

/** What a grown person can measure, in centimetres; outside it is a slip of the tape or the wrong unit. */
export const BODY_RANGES: Record<BodyKey, [least: number, most: number]> = {
  height: [135, 220],
  chest: [70, 160],
  waist: [52, 165],
  hip: [70, 170],
  shoulder: [32, 62],
  arm: [46, 82],
  inseam: [58, 105],
};

const isPossible = (part: BodyKey, length: number) => {
  const [least, most] = BODY_RANGES[part];
  return length >= least && length <= most;
};

const roundToMillimetre = (length: number) => Math.round(length * 10) / 10;

export function applyChanges(saved: Body, changes: BodyChanges): Body {
  const body: Body = { ...saved };
  for (const [name, length] of Object.entries(changes)) {
    const part = name as BodyKey;
    if (length === null) {
      delete body[part];
    } else {
      body[part] = length;
    }
  }
  return body;
}

export const listImpossibleParts = (body: Body): BodyKey[] =>
  BODY_PARTS.map(([part]) => part).filter(part => {
    const length = body[part];
    return length !== undefined && !isPossible(part, length);
  });

/** More than one impossible number that would be right in inches. */
export const looksLikeInches = (body: Body, impossible: BodyKey[]) =>
  impossible.filter(part => isPossible(part, body[part]! * CM_PER_INCH)).length > 1;

export const convertFromInches = (body: Body, parts: BodyKey[]): BodyChanges =>
  Object.fromEntries(parts.map(part => [part, Math.round(body[part]! * 25.4) / 10]));

/** Quarters of an inch, or millimetres. */
export function toShownLength(centimetres: number | undefined, unit: Unit) {
  if (centimetres === undefined) {
    return undefined;
  }
  return unit === 'in'
    ? Math.round((centimetres / CM_PER_INCH) * 4) / 4
    : roundToMillimetre(centimetres);
}

export const toCentimetres = (length: number, unit: Unit) =>
  roundToMillimetre(unit === 'in' ? length * CM_PER_INCH : length);
