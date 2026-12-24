// What a piece is called on the screen.
import type { Item } from '../types.ts';
import { info } from './kinds.ts';

const PATTERN_WORDS: Record<string, string> = {
  stripe: 'striped ',
  check: 'checked ',
  print: 'printed ',
  colourblock: 'two-coloured ',
};

export const cap = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : '');
/** "T-shirt" keeps its capital. */
const uncap = (text: string) =>
  text && !/^T-/.test(text) ? text[0].toLowerCase() + text.slice(1) : text;

export const kindOf = (item: Pick<Item, 'type'>) => uncap(info(item).label);
export const shortName = (item: Item) => `${uncap(item.colour ?? '')} ${kindOf(item)}`.trim();

/** What it looks like, in words to find it by. Written from the picture when there is a model for that, else put together from what is known. */
export const lookOf = (item: Item) => {
  if (item.look) {
    return item.look;
  }
  const pattern = item.pattern === 'plain' ? '' : PATTERN_WORDS[item.pattern];
  const brand = item.brand ? ` by ${item.brand}` : '';
  return cap(`${pattern}${shortName(item)}${brand}`);
};

/** The shop shows just the garment. Then its picture is the product picture, and none is ever drawn. */
export const hasShopPicture = ({ photos }: Pick<Item, 'photos'>) => !!photos.shop && !photos.worn;
