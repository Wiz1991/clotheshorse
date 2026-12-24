// Reading single values out of the data that shops put into their pages. A field may hold a text, a number, a list or an object with a name.
import { load } from 'cheerio';
import { amount } from '../../wardrobe/garment-words.ts';

/** An object in the data of a page. A shop may have written anything there. */
export type PageNode = Record<string, any>;

export const listOf = <T>(value: T | T[] | null | undefined): T[] => {
  if (value === null || value === undefined) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
};

export const textOf = (value: unknown): string | undefined => {
  if (typeof value === 'number') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return textOf(value[0]);
  }
  if (value && typeof value === 'object') {
    const node = value as PageNode;
    return textOf(node.name ?? node['@value'] ?? node.value);
  }
  if (typeof value !== 'string') {
    return;
  }
  const hasMarkup = /[<&]/.test(value);
  const text = (hasMarkup ? load(value).text() : value).replace(/\s+/g, ' ').trim();
  return text || undefined;
};

/** An amount of money that can be true for a product. */
export const priceOf = (value: unknown) => {
  const price = typeof value === 'string' ? amount(value) : value;
  return typeof price === 'number' && price > 0 && price < 1e6 ? price : undefined;
};

export const isA = (node: PageNode, type: RegExp) =>
  listOf(node['@type']).some(name => type.test(String(name).replace(/^.*[/#]/, '')));

/** The addresses of pictures, which are given as texts or as objects. Relative ones count from `base`. */
export const picturesIn = (value: any, base: string): string[] =>
  listOf(value)
    .map(picture =>
      typeof picture === 'string' ? picture : (picture?.contentUrl ?? picture?.url ?? picture?.src),
    )
    .flatMap(address => {
      try {
        const url = new URL(String(address ?? '').replaceAll('&amp;', '&'), base);
        return address && /^https?:$/.test(url.protocol) ? [url.href] : [];
      } catch {
        return [];
      }
    });

/** Whether an offer, or any of several, can be bought. Undefined when none says. */
export const stockOf = (offers: any): boolean | undefined => {
  const words = listOf(offers)
    .map(offer => String(offer?.availability ?? ''))
    .join(' ');
  if (/in_?stock|limited|pre_?order|backorder|onlineonly|low.?stock/i.test(words)) {
    return true;
  }
  return /out_?of_?stock|sold_?out|discontinued/i.test(words) ? false : undefined;
};

/** The name of the first field like this that holds something. */
export const fieldLike = (node: PageNode, name: RegExp) =>
  Object.keys(node).find(
    key => name.test(key) && node[key] !== null && node[key] !== '' && node[key] !== undefined,
  );
