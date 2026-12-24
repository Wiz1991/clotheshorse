// Shopify shops publish every size and its stock beside the page.
import { safeFetch } from '../../../core/safe-fetch.ts';
import { tidySize } from '../../wardrobe/garment-words.ts';
import { tidyColour } from './names.ts';
import { listOf, type PageNode, picturesIn, textOf } from './page-values.ts';
import type { Product } from './product-types.ts';

const MOST_PICTURES = 16;

/** Adds them to the product, when the page is from such a shop and did not say everything itself. */
export async function addShopifyData(product: Product, html: string, url: string) {
  const path = /\/products\/[^/?#]+/.exec(new URL(url).pathname)?.[0];
  const isShopify = /cdn\.shopify\.com|Shopify\.(?:theme|shop)/.test(html);
  const isComplete =
    product.sizes.some(size => size.inStock !== undefined) && product.images.length > 2;
  if (!path || !isShopify || isComplete) {
    return;
  }
  try {
    const response = await safeFetch(new URL(`${path}.js`, url).href, {
      accept: 'application/json',
      timeout: 8000,
      max: 2 ** 21,
    });
    if (response.status === 200) {
      const data = JSON.parse(response.body.toString('utf8')) as PageNode;
      addVariants(product, data, new URL(url).searchParams.get('variant'));
      addPictures(product, data, url);
    }
  } catch {
    /* the page itself was enough */
  }
}

/** Prices are in cents. */
function addVariants(product: Product, data: PageNode, wanted: string | null) {
  const options = listOf<any>(data.options).map(option => textOf(option) ?? '');
  const sizeAt = options.findIndex(name => /size|größe|taille/i.test(name));
  const colourAt = options.findIndex(name => /colou?r|farbe|couleur/i.test(name));
  const variants = listOf<any>(data.variants);
  const shown =
    variants.find(variant => String(variant.id) === wanted) ??
    variants.find(variant => variant.available) ??
    variants[0];
  const colour = colourAt >= 0 ? shown?.options?.[colourAt] : undefined;
  if (colour && !product.colour) {
    product.colour = tidyColour(colour);
  }
  if (sizeAt >= 0) {
    product.sizes = variants
      .filter(variant => colourAt < 0 || variant.options?.[colourAt] === colour)
      .map(variant => ({
        size: tidySize(String(variant.options[sizeAt])),
        inStock: !!variant.available,
        price: variant.price / 100,
      }));
  }
  product.inStock = product.sizes.length
    ? product.sizes.some(size => size.inStock)
    : !!shown?.available;
  if (shown?.price) {
    product.price = shown.price / 100;
  }
  if (shown?.compare_at_price > shown?.price) {
    product.was = shown.compare_at_price / 100;
  }
}

function addPictures(product: Product, data: PageNode, url: string) {
  const addresses = [
    ...listOf<any>(data.media)
      .filter(medium => medium?.media_type === 'image')
      .map(medium => medium.src),
    ...listOf<any>(data.images),
  ];
  const withoutSize = (address: string) => address.split('?')[0];
  const known = product.images.map(withoutSize);
  const others = picturesIn(addresses, url).filter(
    address => !known.includes(withoutSize(address)),
  );
  if (others.length) {
    product.more = [...new Set([...others, ...(product.more ?? [])])].slice(0, MOST_PICTURES);
  }
}
