// Lines of an order as Dresser goes on with them: only things to wear, with names in sentence case.
import { notClothes } from '../wardrobe/garment-words.ts';
import type { Line } from './order-types.ts';
import { tidyName } from './product/names.ts';
import { shopNamed } from './product/shops.ts';

export interface OrderShop {
  name: string;
  /** it sells its own brand */
  own: boolean;
}

/** Only letters and digits, to compare words however they are written. */
export const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\d]/gu, '');

export const wearable = (lines: Line[], shop: OrderShop) =>
  lines.filter(line => !notClothes(line.name)).map(line => tidy(line, shop));

/** Lines as they go on: only things to wear, names in sentence case. */
export const clean = (lines: Line[], shop = '') =>
  wearable(lines, { name: shop, own: !!shopNamed(shop)?.own });

export function tidy(line: Line, shop: OrderShop): Line {
  const brand = line.brand ?? (shop.own ? shop.name : undefined) ?? brandInName(line.name);
  let name = tidyName(line.name, brand, shop.name, line.colour);
  if (line.colour) {
    const colour = line.colour.replace(/[^\p{L}\d ]/gu, '.');
    name = name.replace(new RegExp(`\\s+(?:in|-|–)\\s+${colour}$`, 'i'), '');
  }
  return {
    ...line,
    name,
    ...(brand && { brand }),
    ...(!isAddress(line.image) && { image: undefined }),
    ...(!isAddress(line.url) && { url: undefined }),
    ...(line.currency && { currency: line.currency.toUpperCase().slice(0, 3) }),
  };
}

function brandInName(name: string) {
  const asosLine = /^(ASOS (?:DESIGN|EDITION|LUXE|4505|WEEKEND COLLECTIVE))\b/i.exec(name)?.[1];
  if (asosLine) {
    return asosLine;
  }
  const shop = shopNamed(name);
  return shop?.own ? shop.name : undefined;
}
const isAddress = (text?: string) => !!text && /^(?:https?|cid):/i.test(text);
