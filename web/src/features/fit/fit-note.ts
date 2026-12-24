// What can be said about the fit of a piece in a line, beside a picture that shows the style only.
import { slot } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { canCheckFit, findReference, type Judged, judgeFit } from '../../lib/fitcheck/index.ts';

type Wardrobe = Pick<State, 'items' | 'settings'>;

export interface FitNote {
  k: Judged['k'];
  text: string;
}

/** The size the person said they wear, for this kind of piece or for its part of the body. */
const findUsualSize = (item: Item, { settings }: Wardrobe) =>
  settings.sizes[item.type] || settings.sizes[slot(item)];

const simplifySize = (size: string) => size.trim().toUpperCase().replace(/\s/g, '');

/** Measurements count first, then the usual size. "Fits, measured", "M, your usual size", "Fit unknown". */
export function describeFit(item: Item, state: Wardrobe): FitNote {
  if (canCheckFit(item)) {
    const judged = judgeFit(item, state.settings.body, findReference(state, item));
    if (judged.k !== 'unknown') {
      return { k: judged.k, text: `${judged.text}, measured` };
    }
  }
  const usualSize = findUsualSize(item, state);
  if (!item.size) {
    return { k: 'unknown', text: 'Fit unknown' };
  }
  if (!usualSize) {
    return { k: 'unknown', text: `${item.size}, fit unknown` };
  }
  if (simplifySize(usualSize) === simplifySize(item.size)) {
    return { k: 'ok', text: `${item.size}, your usual size` };
  }
  return { k: 'unknown', text: `${item.size}, you usually wear ${usualSize}` };
}
