// Which picture model makes a try-on, and what it costs.
import { info, slot } from '../../../shared/logic.ts';
import type { Item, TryOn } from '../../../shared/types.ts';
import { choose, type Model } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { COLOUR_CHECK } from './worn-colour.ts';

export const category = (item: Item) =>
  (({ top: 'tops', mid: 'tops', outer: 'tops', bottom: 'bottoms', full: 'one-pieces' }) as const)[
    slot(item) as 'top'
  ];

/** A model made only for try-ons needs a body garment, and takes one. */
const suits = (items: Item[]) => (model: Model) =>
  model.text || (items.length === 1 && !!category(items[0]) && info(items[0]).slot !== 'extra');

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
  return choose(items.length > 1 ? 'outfit' : 'one', suits(items), {
    quick: !!order.deal,
    avoid: lostColour ? last.model : undefined,
  });
}

export const priceOf = (model: Model, items: Item[]) =>
  model.price(
    {
      what: 'tryon',
      prompt: '',
      images: Array.from({ length: Math.min(model.refs, items.length + 1) }, () => Buffer.alloc(0)),
      n: 1,
      ratio: 2 / 3,
    },
    1,
  );
