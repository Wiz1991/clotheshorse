// Which clothes of an outfit are drawn, in what order, and how they are worn over each other.
import { slot } from '../../../../shared/logic.ts';
import type { GarmentType, Item, Slot } from '../../../../shared/types.ts';
import type { FullBody } from './body.ts';
import { type FullFit, guessFit } from './typical-fit.ts';

/** From the first thing drawn to the last. */
const DRAWING_ORDER: Slot[] = ['shoes', 'bottom', 'top', 'full', 'mid', 'outer'];
/** From the skin outwards. */
const UPPER_LAYERS: Slot[] = ['top', 'full', 'mid', 'outer'];
const OPENS_AT_THE_FRONT: GarmentType[] = [
  'coat',
  'jacket',
  'shell',
  'overshirt',
  'cardigan',
  'gilet',
];
/** Worn over a tucked-in shirt without hiding that it is tucked in. */
const SHOWS_THE_WAIST: GarmentType[] = ['blazer', 'cardigan', 'overshirt'];

/** One piece for each part of the body, tops first drawn below the waistband when they are tucked in. */
export function arrangeOutfit(items: Item[], focusId?: string): Item[] {
  const worn = DRAWING_ORDER.map(part => items.find(item => slot(item) === part)).filter(
    item => item !== undefined,
  );
  if (!isTuckedIn(worn, focusId)) {
    return worn;
  }
  const shoes = worn.filter(item => slot(item) === 'shoes');
  const tops = worn.filter(item => slot(item) === 'top');
  return [...shoes, ...tops, ...worn.filter(item => !shoes.includes(item) && !tops.includes(item))];
}

/** Shirts and roll necks go into anything but jeans. The piece that is looked at stays out, so its length can be seen. */
function isTuckedIn(worn: Item[], focusId?: string): boolean {
  const hasSmartBottom = worn.some(item => slot(item) === 'bottom' && item.type !== 'jeans');
  const isCovered = worn.some(item => slot(item) === 'mid' && !SHOWS_THE_WAIST.includes(item.type));
  const hasTuckableTop = worn.some(
    item =>
      slot(item) === 'top' &&
      item.id !== focusId &&
      (item.type === 'roll' || item.type === 'shirt'),
  );
  return hasSmartBottom && hasTuckableTop && !isCovered;
}

/** The measurements of a piece as it is worn: whatever is over it holds it in. */
export function findWornFit(item: Item, worn: Item[], body: FullBody): FullFit {
  const fit = completeFit(item, body);
  const layer = UPPER_LAYERS.indexOf(slot(item));
  if (layer < 0) {
    return fit;
  }
  for (const over of worn.filter(other => UPPER_LAYERS.indexOf(slot(other)) > layer)) {
    const overFit = completeFit(over, body);
    fit.chest = Math.min(fit.chest, overFit.chest - 1.5);
    fit.shoulder = Math.min(fit.shoulder, overFit.shoulder - 0.6);
    if (overFit.sleeve > 4) {
      fit.sleeve = 0;
    }
  }
  return fit;
}

const completeFit = (item: Item, body: FullBody) =>
  ({ ...guessFit(item, body), ...item.fit }) as FullFit;

/** A coat over something is worn open, so both can be seen. */
export const isWornOpen = (item: Item, worn: Item[]) =>
  OPENS_AT_THE_FRONT.includes(item.type) &&
  worn.some(other => other !== item && ['top', 'full', 'mid'].includes(slot(other)));
