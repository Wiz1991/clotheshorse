// Opens the page of a product straight from the number on its label, for shops whose addresses can be made from it. Quicker than a web search, and it costs nothing.
import type { Dresser } from '../../../core/context.ts';
import type { Product } from '../product/product-types.ts';
import { readProduct } from '../product/read-product.ts';
import { shopNamed } from '../product/shops.ts';
import { findInZaraLists } from '../product/zara-pictures.ts';
import { type Code, codeOf } from '../product-code.ts';
import { colourCodeOf } from './article-number.ts';
import type { LabelClues } from './product-finder.agent.ts';

const MOST_NUMBERS = 4;

export interface ByNumber {
  product: Product;
  /** as it is on the label */
  number: string;
}

export async function findByNumber(
  dresser: Dresser,
  { style, numbers = [], brand, site, maker }: LabelClues,
): Promise<ByNumber | null> {
  const { country } = dresser.store.settings();
  const shop = shopNamed([brand, site, maker].filter(Boolean).join(' '))?.name;
  const printed = [style, ...numbers].filter(number => !!number) as string[];
  for (const number of printed.slice(0, MOST_NUMBERS)) {
    const code = codeOf(number, country);
    const product = code && (await openByCode(dresser, code, { shop, brand, country }));
    if (product) {
      return { product, number };
    }
  }
  return null;
}

interface Whose {
  /** the known shop that the label names */
  shop?: string;
  brand?: string;
  country: string;
}

async function openByCode(dresser: Dresser, code: Code, { shop, brand, country }: Whose) {
  if (code.kind === 'zara') {
    // its sister brands number in the same way, so another name on the label rules it out
    return brand && shop !== 'Zara' ? null : openAtZara(dresser, code, country);
  }
  // six or ten digits alone could be anybody's
  if (!code.shop || code.shop !== shop) {
    return null;
  }
  for (const url of code.urls) {
    const page = await readProduct(dresser, url, { web: false }).catch(() => null);
    if (page?.state === 'ok') {
      return page.product;
    }
  }
  return null;
}

async function openAtZara(dresser: Dresser, code: Code, country: string): Promise<Product | null> {
  const colour = colourCodeOf(code);
  const listed = await findInZaraLists(code.code, country);
  if (!listed) {
    return null;
  }
  const { url, name, pictures, isColourShownFirst } = listed;
  const page = await readProduct(dresser, url, { web: false }).catch(() => null);
  const product: Product =
    page?.state === 'ok'
      ? page.product
      : { name, brand: 'Zara', sizes: [], comp: [], images: [], url, shop: 'Zara', how: 'search' };
  // the page is about the colour that is shown first, which need not be the one on the label
  const isOtherColour = !!colour && !isColourShownFirst;
  return {
    ...product,
    ...(isOtherColour && { colour: undefined, colours: undefined }),
    // none at all is better than one in another colour
    ...((pictures.length || isOtherColour) && { images: pictures, more: undefined }),
  };
}
