// One entry for each garment somebody names in a sentence.
import { namesKind, namesUnkept } from './garment-words.ts';

/** Something to wear, also socks and underwear: whoever carries it out says that those are not kept here, or leaves them out. */
export const namesClothes = (words: string) => namesKind(words) || namesUnkept(words);
/** One entry for each garment. "The grey t-shirt with a band on it" stays one, because the second half names no kind of garment. */
export function split(words: string): string[] {
  const parts = words
    .replace(/[.!?]+$/, '')
    .split(/\s*(?:,|&|\+|\band\b|\bwith\b|\bplus\b)\s*/i)
    .map(part => part.trim())
    .filter(Boolean);
  const garments: string[] = [];
  for (const part of parts) {
    if (garments.length && !namesClothes(part)) {
      garments[garments.length - 1] += ` with ${part}`;
    } else {
      garments.push(part);
    }
  }
  return garments
    .map(garment =>
      garment.replace(/^(?:also|then|just|only|now|today|a|the|my)\s+(?=\S)/i, '').trim(),
    )
    .filter(Boolean);
}
