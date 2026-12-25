// What a product says about an item, with where each fact came from.
import type { Item } from '../../../../shared/types.ts';
import { describe } from '../../wardrobe/garment-words.ts';
import type { Product } from './product-types.ts';

type Fact = 'name' | 'brand' | 'colour' | 'comp' | 'care' | 'price' | 'code';
const BELIEVED_OVER_SHOPS = ['you', 'label', 'order', 'receipt'];

/** Facts the person or a label already gave stay. */
export function toItem(
  product: Product,
  known: Partial<Item> = {},
): { item: Partial<Item>; unsure: string[] } {
  const src: NonNullable<Partial<Item>['src']> = { ...known.src };
  const item: Partial<Item> = { ...describe(product.name, product.colour), ...known };
  const unsure = new Set<string>();
  const put = <Key extends Fact>(key: Key, value: Item[Key] | undefined, isDoubtful = false) => {
    const isNothing = value === undefined || (Array.isArray(value) && !value.length);
    const isKnownBetter = BELIEVED_OVER_SHOPS.includes(src[key] ?? '') && item[key];
    if (isNothing || isKnownBetter) {
      return;
    }
    item[key] = value;
    src[key] = isDoubtful ? 'guess' : 'shop';
    if (isDoubtful) {
      unsure.add(key);
    }
  };
  const isFromSearch = product.how === 'search';
  put('name', product.name);
  put('brand', product.brand);
  put('colour', product.colour);
  put('comp', product.comp, isFromSearch || product.how === 'lookup');
  put('care', product.care, isFromSearch);
  put('price', product.price, isFromSearch);
  put('code', product.code);
  if (item.type && !src.type) {
    src.type = 'shop';
  }
  if (item.price === product.price && product.currency) {
    item.currency = product.currency;
  }
  if (product.url) {
    item.url = product.url;
  }
  if (product.shop && !item.store) {
    item.store = product.shop;
  }
  if (product.sizes.length === 1 && !item.size) {
    item.size = product.sizes[0].size;
    src.size = 'shop';
  }
  return { item: { ...item, src }, unsure: [...new Set([...unsure, ...missingIn(item, product)])] };
}

/** What only the person can tell now. */
function missingIn(item: Partial<Item>, product: Product) {
  const missing = {
    type: !item.type,
    colour: !item.colour,
    brand: product.how !== 'page' && !product.brand,
    size: !item.size,
  };
  return Object.entries(missing)
    .filter(([, isMissing]) => isMissing)
    .map(([fact]) => fact);
}
