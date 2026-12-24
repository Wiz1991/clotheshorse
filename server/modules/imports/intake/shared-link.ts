// What a shared text and a web address give away before anything is opened.

import { cap } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { decodeAddress } from '../../../core/decode-address.ts';
import { describe, typeOf } from '../../wardrobe/garment-words.ts';
import { codeIn, tidyUrl } from '../product/product-address.ts';
import { shopOf } from '../product/shops.ts';
import { guessesIn } from './drafts.ts';

/** Finds the web address in what a phone shares: "Look at this shirt https://…". */
export function linkIn(text: string): string | null {
  const address = /https?:\/\/[^\s<>"']+/i.exec(text)?.[0].replace(/[).,;!?]+$/, '');
  const isBareAddress = /^(?:[\w-]+\.)+[a-z]{2,}\/\S*$/i;
  const link = address ?? (isBareAddress.test(text.trim()) ? 'https://' + text.trim() : null);
  if (!link) {
    return null;
  }
  try {
    return tidyUrl(link);
  } catch {
    return null;
  }
}

/** The words in the path of a web address. */
export const wordsInPath = (url: string) =>
  decodeAddress(new URL(url).pathname)
    .split('/')
    .map(part =>
      part
        .replace(/\.html?$/, '')
        .replace(/-p\d{6,}$|\bprd\b|^\d+$|-?[A-Z]{0,2}\d{5,}.*$/g, '')
        .replace(/[-_+]+/g, ' ')
        .trim(),
    );

/** What a web address says by itself: the shop, the code, and often the name. */
export function factsInAddress(url: string): Partial<Item> {
  const shop = shopOf(new URL(url).hostname);
  const code = codeIn(url);
  const words = wordsInPath(url)
    .filter(part => typeOf(part))
    .sort((a, b) => b.length - a.length)[0];
  const name = words && words.length < 90 ? cap(words) : undefined;
  const described = name ? describe(name) : {};
  return {
    ...described,
    ...(name && { name }),
    url,
    store: shop.name,
    ...(shop.own && { brand: shop.name }),
    ...(code && { code }),
    src: {
      ...guessesIn({ ...described, name }),
      ...(shop.own && { brand: 'shop' }),
      ...(code && { code: 'shop' }),
    },
  };
}
