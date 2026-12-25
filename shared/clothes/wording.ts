// The name and the colour of a garment in the language of the person, and what the shop wrote before that.
import type { Language } from '../languages.ts';
import type { Item, Worded } from '../types.ts';

export const WORDED = ['name', 'colour'] as const;
export type WordedFact = (typeof WORDED)[number];

/** Undefined once the fact has been changed by something else, such as the person. */
const wordingOf = (item: Partial<Item>, fact: WordedFact): Worded | undefined => {
  const wording = item.words?.[fact];
  return wording && wording.to === item[fact] ? wording : undefined;
};

/** As the shop, the label or the order has it. */
export const asWritten = (item: Partial<Item>, fact: WordedFact) =>
  wordingOf(item, fact)?.from ?? item[fact];

/** Whether it still has to be put into this language. What the person typed never is. */
export function needsWording(item: Partial<Item>, fact: WordedFact, language: Language): boolean {
  const source = item.src?.[fact];
  if (!item[fact] || item.sample) {
    return false;
  }
  const wording = wordingOf(item, fact);
  if (wording) {
    return wording.lang !== language;
  }
  // what Komoda sees in a photo is in English, unless it was noted otherwise
  return !!source && source !== 'you' && !(source === 'photo' && language === 'en');
}

export const withWording = <Some extends Partial<Item>>(
  item: Some,
  fact: WordedFact,
  to: string,
  lang: Language,
): Some => ({
  ...item,
  [fact]: to,
  words: { ...item.words, [fact]: { from: asWritten(item, fact)!, to, lang } },
});
