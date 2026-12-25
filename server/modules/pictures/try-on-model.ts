// Which picture model makes a try-on.
import type { Item, TryOn } from '../../../shared/types.ts';
import { tryOnModel } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { COLOUR_CHECK } from './worn-colour.ts';

/** The newest finished picture of the same clothes on the same photo, or of the same find. */
function lastOne(r: Dresser, items: Item[], { deal, photo }: Pick<TryOn, 'deal' | 'photo'>) {
  const ids = items.map(item => item.id).join();
  return r.store
    .all('tryon')
    .filter(t => t.state === 'ready')
    .filter(t => (deal ? t.deal === deal : !t.deal && t.photo === photo && t.ids.join() === ids))
    .sort((a, b) => b.created - a.created)[0];
}

/** When the last picture lost the colour of a garment, asking again goes to another model: the same one tends to repeat it. */
export function pickModel(r: Dresser, items: Item[], order: Pick<TryOn, 'deal' | 'photo'>) {
  const last = lastOne(r, items, order);
  const lostColour = last?.checks?.some(check => check.name === COLOUR_CHECK && !check.ok);
  return tryOnModel({ quick: !!order.deal, avoid: lostColour ? last.model : undefined });
}
