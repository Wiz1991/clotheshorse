// What can be said about the fit of a piece in a line, beside a picture that shows the style only.
import { slot } from '../../../shared/logic.ts';
import type { Item, State } from '../../../shared/types.ts';
import { fits, judge, refOf, type Judged } from './fitcheck.ts';

/** The size the person said they wear, for this kind of piece or for its part of the body. */
const usualSize = (item: Item, { settings }: Pick<State, 'settings'>) => settings.sizes[item.type] || settings.sizes[slot(item)];
const plain = (size: string) => size.trim().toUpperCase().replace(/\s/g, '');

export interface FitNote { k: Judged['k']; text: string }
/** Measurements count first, then the usual size. "Fits, measured", "M, your usual size", "Fit unknown". */
export function fitNote(item: Item, state: Pick<State, 'items' | 'settings'>): FitNote {
  if (fits(item)) {
    const judged = judge(item, state.settings.body, refOf(state, item));
    if (judged.k !== 'unknown') return { k: judged.k, text: `${judged.text}, measured` };
  }
  const usual = usualSize(item, state);
  if (!item.size) return { k: 'unknown', text: 'Fit unknown' };
  if (!usual) return { k: 'unknown', text: `${item.size}, fit unknown` };
  return plain(usual) === plain(item.size) ? { k: 'ok', text: `${item.size}, your usual size` } : { k: 'unknown', text: `${item.size}, you usually wear ${usual}` };
}
