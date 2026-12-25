// A picture of only the garment from another shop that sells the same product. A real picture is better than a drawn one, so this comes before anything is made by AI.
import { asWritten } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { isSameColour } from '../capture/shade.ts';
import { type About, findAlone } from './gallery.ts';
import { picturesFor } from './product/garment-pictures.ts';
import type { Product } from './product/product-types.ts';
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

/** Searches the web for the same product at other shops, which costs money. None without a product number, because a name alone fits other garments too. */
export async function findElsewhere(dresser: Dresser, item: Partial<Item>): Promise<Product[]> {
  const name = asWritten(item, 'name');
  const colour = asWritten(item, 'colour');
  if (!item.code || !colour) {
    return [];
  }
  const { exact, others } = await findByLabel(dresser, {
    style: item.code,
    colour,
    ...(item.brand && { brand: item.brand }),
    ...(name && { product: name }),
  });
  const known = hostOf(item.url);
  return [exact, ...others].filter(p => !!p && hostOf(p.url) !== known) as Product[];
}
const hostOf = (url?: string) => (url && URL.canParse(url) ? new URL(url).host : undefined);
