// Asking a model for the facts of one product: about a page it finds by searching the web, or about page text that somebody pasted.
import { z } from 'zod';
import { ask, quoted } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { careIn, isSize, moneyIn, tidySize } from '../../wardrobe/garment-words.ts';
import { tidyColour, tidyName } from './names.ts';
import { fibresInText } from './page-text.ts';
import { codeIn, isWebAddress } from './product-address.ts';
import type { Product } from './product-types.ts';
import { type Shop, shopOf } from './shops.ts';

const Facts = z.object({
  found: z.boolean(),
  name: z.string().max(200).nullable(),
  brand: z.string().max(80).nullable(),
  colour: z.string().max(60).nullable(),
  price: z.number().nullable(),
  currency: z.string().max(3).nullable(),
  composition: z.string().max(600).nullable(),
  care: z.string().max(600).nullable(),
  code: z.string().max(40).nullable(),
  sizes: z.array(z.string().max(20)).max(40),
  images: z.array(z.string()).max(6),
});
type Facts = z.infer<typeof Facts>;
const HOW =
  'name: the product name without the brand. composition: the exact words about fibres and percentages, copied, outer fabric first. care: the exact care words, copied. colour: the colour of this exact version. images: full addresses of product pictures that you saw, never made up.';

/** Searches the web for a page that the shop does not let this server read. */
export async function searchProductAt(dresser: Dresser, url: string): Promise<Product | null> {
  const { hostname } = new URL(url);
  const code = codeIn(url);
  const facts = await ask(dresser, {
    what: 'link:product',
    system: `Find the facts of one product for sale. ${HOW} found: false when you cannot find this exact product.`,
    text: `The product at this address: ${quoted('address', url)}${code ? ` Its product code is ${code}.` : ''}\nThe shop does not answer automated requests, so use web search to find what is known about exactly this product.`,
    schema: Facts,
    web: {
      maxUses: 4,
      country: dresser.store.settings().country,
      domains: [hostname.replace(/^www\d?\./, '')],
    },
  });
  return productFrom(facts, url, shopOf(hostname), 'search');
}

/** Reads pasted page text. What a model says it copied must really be there. */
export async function askAboutText(
  dresser: Dresser,
  text: string,
  url: string,
  shop: Shop,
): Promise<Product | null> {
  const facts = await ask(dresser, {
    what: 'link:product',
    system: `Read one product from the text of a shop page. ${HOW} The page also lists other products: ignore them. found: false when the text is not about a garment, shoes or an accessory.`,
    text: quoted('page', text.slice(0, 40_000)),
    schema: Facts,
  });
  const product = productFrom(facts, url, shop, 'text');
  if (!product) {
    return null;
  }
  if (facts.composition && !squash(text).includes(squash(facts.composition))) {
    product.comp = fibresInText(text);
  }
  if (product.price && !moneyIn(text).some(({ price }) => price === product.price)) {
    delete product.price;
  }
  return product;
}
const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\d%]/gu, '');

function productFrom(facts: Facts, url: string, shop: Shop, how: Product['how']): Product | null {
  if (!facts.found || !facts.name) {
    return null;
  }
  const { colour, price, currency } = facts;
  const brand = facts.brand ?? (shop.own ? shop.name : undefined);
  const code = (isWebAddress(url) ? codeIn(url) : undefined) ?? facts.code;
  const care = careIn(facts.care ?? '');
  return {
    name: tidyName(facts.name, brand, shop.name, colour ?? undefined),
    ...(brand && { brand }),
    ...(colour && { colour: tidyColour(colour) }),
    ...(price && price > 0 && { price }),
    ...(currency && /^[a-z]{3}$/i.test(currency) && { currency: currency.toUpperCase() }),
    sizes: facts.sizes.filter(isSize).map(size => ({ size: tidySize(size) })),
    comp: fibresInText(facts.composition ?? ''),
    ...(care && { care }),
    images: facts.images.filter(isWebAddress),
    ...(code && { code }),
    url,
    shop: shop.name,
    how,
  };
}
