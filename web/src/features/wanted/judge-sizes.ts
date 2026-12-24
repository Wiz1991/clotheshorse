import type { State } from '../../../../shared/types.ts';
import {
  chooseSize,
  findReference,
  type Judged,
  judgeFit,
  parseSizes,
  type Sized,
} from '../../lib/fitcheck/index.ts';
import type { CheckDraft } from './check-draft.ts';

export interface JudgedSize extends Sized {
  judged: Judged;
}

/** The sizes in the field, or one without a name, each with the numbers typed for it. */
export function listTypedSizes(draft: CheckDraft): Sized[] {
  const sizes = parseSizes(draft.sizes);
  return (sizes.length ? sizes : ['']).map(size => ({ size, fit: draft.typedFits[size] }));
}

function listMeasuredSizes(draft: CheckDraft): Sized[] | null {
  if (draft.mode !== 'numbers') {
    return draft.readFits;
  }
  const typed = listTypedSizes(draft);
  const hasNumbers = typed.some(({ fit }) => fit && Object.values(fit).some(Boolean));
  return hasNumbers ? typed : null;
}

export interface SizeVerdict {
  sizes: JudgedSize[];
  /** Which one to take. Null when no size can be judged. */
  advice: { at: number; text: string } | null;
  selectedIndex: number;
  selected: JudgedSize;
  /** What the shop said about sizes it gives no measurements for. */
  notes: string[];
}

/** How each size fits and which one to take. Null while there are no measurements. */
export function judgeSizes(draft: CheckDraft, state: State): SizeVerdict | null {
  const measured = listMeasuredSizes(draft);
  if (!measured) {
    return null;
  }
  const { type } = draft;
  const { body } = state.settings;
  const reference = findReference(state, { type });
  const sizes = measured.map(sized => ({
    ...sized,
    judged: judgeFit({ type, fit: sized.fit }, body, reference),
  }));
  const advice = chooseSize(type, measured, body, reference);
  const selectedIndex = Math.min(draft.selectedIndex ?? advice?.at ?? 0, sizes.length - 1);
  const notes = measured
    .filter(sized => !sized.fit)
    .map(sized => sized.note)
    .filter((note): note is string => !!note);
  return {
    sizes,
    advice,
    selectedIndex,
    selected: sizes[selectedIndex],
    notes: [...new Set(notes)],
  };
}
