import { compare, type FitRow, fit } from '../../../../shared/logic.ts';
import type { Body, GarmentType, Item } from '../../../../shared/types.ts';

export type Piece = Pick<Item, 'type' | 'fit'> & { comp?: Item['comp'] };
type Reference = Pick<Item, 'fit'> & { type?: GarmentType };
type Comparison = NonNullable<ReturnType<typeof compare>>;
type BodyFit = NonNullable<ReturnType<typeof fit>>;

export interface Judged {
  k: 'ok' | 'warn' | 'bad' | 'unknown';
  text: string;
  by: 'body' | 'ref' | null;
  why?: 'body' | 'garment';
  rows: FitRow[];
  ref: Comparison | null;
  /** how far from a perfect fit, to put sizes in order; 0 is best */
  off: number;
}

/** A worse verdict always comes after a better one, however close the measurements are. */
const PENALTY = { ok: 0, warn: 100, bad: 200 };
const UNKNOWN_PENALTY = 1e6;
const REFERENCE_TEXT = { ok: 'Fits', warn: 'Nearly the same', bad: 'Does not fit' };

export const hasMeasurements = (body: Body) =>
  !!(body.chest || body.waist || body.hip || body.shoulder || body.arm || body.inseam);

/** Body measurements decide when there are any; without them, the best-fitting piece does. Neither: unknown, and what is missing. */
export function judgeFit(piece: Piece, body: Body, reference?: Reference): Judged {
  const bodyFit = fit(piece, body);
  const comparison = compare(piece, reference);
  if (bodyFit) {
    return judgeByBody(bodyFit, comparison);
  }
  if (comparison) {
    return judgeByReference(comparison, piece, reference);
  }
  const isMeasured = !!piece.fit && Object.values(piece.fit).some(Boolean);
  return {
    k: 'unknown',
    text: 'Unknown',
    by: null,
    why: isMeasured ? 'body' : 'garment',
    rows: [],
    ref: null,
    off: UNKNOWN_PENALTY,
  };
}

export const isBadRow = (row: FitRow) => row.k === 'tight' || row.k === 'loose';

function judgeByBody(bodyFit: BodyFit, comparison: Comparison | null): Judged {
  const verdict = gradeBodyFit(bodyFit);
  const badRows = bodyFit.rows.filter(isBadRow).length;
  return {
    k: verdict,
    text: bodyFit.verdict,
    by: 'body',
    rows: bodyFit.rows,
    ref: comparison,
    off:
      PENALTY[verdict] +
      10 * badRows +
      (comparison ? averageDifference(comparison) : averageOffCentre(bodyFit.rows) * 10),
  };
}

function gradeBodyFit(bodyFit: BodyFit): 'ok' | 'warn' | 'bad' {
  if (bodyFit.ok) {
    return 'ok';
  }
  return bodyFit.fixable ? 'warn' : 'bad';
}

function judgeByReference(
  comparison: Comparison,
  piece: Piece,
  reference: Reference | undefined,
): Judged {
  const verdict = gradeComparison(comparison, !!reference?.type && reference.type !== piece.type);
  return {
    k: verdict,
    text: REFERENCE_TEXT[verdict],
    by: 'ref',
    rows: [],
    ref: comparison,
    off: PENALTY[verdict] + averageDifference(comparison),
  };
}

function gradeComparison({ rows }: Comparison, isOtherType: boolean): 'ok' | 'warn' | 'bad' {
  // a tee is shorter than a shirt by design
  const comparable = isOtherType
    ? rows.filter(row => !['Length', 'Hem', 'Rise'].includes(row.part))
    : rows;
  const deciding = comparable.length ? comparable : rows;
  if (deciding.some(row => row.k === 'size')) {
    return 'bad';
  }
  return deciding.some(row => row.k === 'noticeable') ? 'warn' : 'ok';
}

const averageDifference = ({ rows }: Comparison) =>
  rows.reduce((sum, row) => sum + Math.abs(row.d), 0) / rows.length;

/** How far the measurements are from the middle of what counts as good, as a share of the whole band. */
function averageOffCentre(rows: FitRow[]): number {
  const offCentre = ({ diff, band: [lowest, low, high, highest] }: FitRow) =>
    Math.abs(diff - (low + high) / 2) / Math.max(4, highest - lowest);
  return rows.reduce((sum, row) => sum + offCentre(row), 0) / rows.length;
}
