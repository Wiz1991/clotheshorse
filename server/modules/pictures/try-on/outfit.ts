// What is worn in a try-on: which clothes, which picture of each, and which cannot be tried on.
import { kindOf, slot } from '../../../../shared/logic.ts';
import type { Deal, Item, TryOn } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { describe } from '../../wardrobe/garment-words.ts';
import { plainText } from '../plain-text.ts';

const INTIMATE =
  /\b(bikini|swim\w*|lingerie|bra|bralette|briefs?|boxers?|panties|knickers|thong|underwear|negligee|corset|babydoll)\b/i;
const isIntimate = ({ type, name, tags }: Item) =>
  type === 'swimwear' || INTIMATE.test(`${name} ${tags?.join(' ') ?? ''}`);

const ONE_OF_EACH = [
  ['bottom', 'two bottoms'],
  ['shoes', 'two pairs of shoes'],
  ['full', 'two dresses'],
] as const;

/** Why these cannot be tried on, or null. */
export function refusal(items: Item[]): Fail | null {
  if (items.some(isIntimate)) {
    return new Fail(422, 'not_tried', 'Underwear and swimwear cannot be tried on.');
  }
  const countIn = (place: string) => items.filter(item => slot(item) === place).length;
  for (const [place, words] of ONE_OF_EACH) {
    if (countIn(place) > 1) {
      return new Fail(422, 'clash', `That is ${words} at once. Pick one.`);
    }
  }
  if (countIn('full') && countIn('bottom')) {
    return new Fail(422, 'clash', 'A dress and a bottom do not go together here. Pick one.');
  }
  const bare = items.find(item => !garmentPicture(item));
  if (!bare) {
    return null;
  }
  const name = plainText(bare.name).toLowerCase() || kindOf(bare);
  return new Fail(
    422,
    'no_picture',
    `There is no photo of the ${name} yet. Add one first: a drawing is not enough to try on.`,
  );
}

/** The real cut-out first, then the shop's picture, never the drawing. `plain`: only the garment is in it. */
export function garmentPicture({ photos }: Item): { id: string; plain: boolean } | null {
  const { cut, shop, flat, front } = photos ?? {};
  if (cut) {
    return { id: cut, plain: true };
  }
  if (shop) {
    return { id: shop, plain: false };
  }
  if (flat) {
    return { id: flat, plain: true };
  }
  return front ? { id: front, plain: false } : null;
}

/** From the skin outwards, shoes and accessories last. */
const ORDER = ['base', 'bottom', 'full', 'top', 'mid', 'outer', 'shoes', 'extra'];
export const layers = (items: Item[]) =>
  [...items].sort((a, b) => ORDER.indexOf(slot(a)) - ORDER.indexOf(slot(b)));

/** A shop find as a piece of clothing. Its only picture is the shop's. */
export const findItem = (find: Deal): Item => ({
  type: 'tee',
  name: find.title,
  brand: '',
  colour: '',
  hex: '#808080',
  pattern: 'plain',
  texture: 'jersey',
  size: find.size ?? '',
  comp: [],
  ...describe(find.title),
  ...find.item,
  id: find.id,
  tags: [],
  status: 'ready',
  wears: 0,
  total: 0,
  photos: find.image ? { shop: find.image } : {},
  src: {},
  created: find.checked,
  updated: find.checked,
});

/** Everything a try-on shows, inside out. Own pieces around a shop find that are gone by now are left out. */
export function wornItems({ store }: Dresser, { ids, deal }: Pick<TryOn, 'ids' | 'deal'>): Item[] {
  if (!deal) {
    return layers(ids.map(id => store.need('item', id)));
  }
  const own = ids.flatMap(id => store.get('item', id) ?? []);
  return layers([...own, findItem(store.need('deal', deal))]);
}
