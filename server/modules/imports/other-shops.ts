// A picture of only the garment from another shop that sells the same product. A real picture is better than a drawn one, so this comes before anything is made by AI.
import type { Item } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { isSameColour } from '../capture/shade.ts';
import { type About, findAlone } from './gallery.ts';
import { type Product, picturesFor } from './product.ts';
import { findByLabel } from './product-finder/product-finder.agent.ts';

/** The first picture of only the garment, in its colour, stored here. Costs nothing: no model is asked. */
export async function aloneElsewhere(
  dresser: Dresser,
  products: Product[],
  about: About,
): Promise<string | null> {
  for (const product of products) {
    const isListed = !!product.colours?.length;
    if (about.colour && !isListed && !isSameColour(about.colour, product.colour)) {
      continue; // one style number often stands for every colour
    }
    const { all, sure } = await picturesFor(product, about.colour);
    const alone = await findAlone(all, about, sure);
    if (sure && alone >= 0) {
      return (await dresser.media.save(all[alone], 'shop', { max: 2000 })).id;
    }
  }
  return null;
}

/** Searches the web for the same product at other shops. Null without a product number, because a name alone fits other garments too. */
export async function searchAloneElsewhere(
  dresser: Dresser,
  item: Partial<Item>,
): Promise<string | null> {
  if (!item.code || !item.colour) {
    return null;
  }
  const { exact, others } = await findByLabel(dresser, {
    style: item.code,
    colour: item.colour,
    ...(item.brand && { brand: item.brand }),
    ...(item.name && { product: item.name }),
  });
  const known = hostOf(item.url);
  const products = [exact, ...others].filter(p => !!p && hostOf(p.url) !== known) as Product[];
  return aloneElsewhere(dresser, products, item);
}
const hostOf = (url?: string) => (url && URL.canParse(url) ? new URL(url).host : undefined);
