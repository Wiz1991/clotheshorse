// A sentence while it is read. What was understood is taken out, so that what is left was not.
import type { Said } from './said.ts';

/** Stands where something was taken out. */
export const STOP = '¦';

export interface Reading {
  text: string;
  now: number;
  said: Said;
  /** A month without a day, which belongs to "the 3rd" said later. */
  month?: number;
}
/** Takes out every place where the pattern stands as whole words. `use` gets the match and its groups, and returns false to leave it in. */
export function take(
  reading: Reading,
  pattern: string,
  use: (...match: (string | undefined)[]) => boolean | void,
) {
  const words = new RegExp(`(?<![\\w'])(?:${pattern})(?![\\w'])`, 'gi');
  reading.text = reading.text.replace(words, (...args) => {
    const groups = args.slice(
      0,
      args.findIndex(arg => typeof arg === 'number'),
    );
    return use(...groups) === false ? args[0] : STOP;
  });
}

const COUNT = ['a', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** A number in figures or words, as text for a regular expression. */
export const NUMBER =
  '(?:\\d{1,2}|a couple of|an?|one|two|three|four|five|six|seven|eight|nine|ten)';
export function numberOf(words?: string): number | undefined {
  const word = words?.trim().toLowerCase();
  if (!word) {
    return undefined;
  }
  if (word === 'an') {
    return 1;
  }
  const count = COUNT.indexOf(word);
  if (count >= 0) {
    return Math.max(1, count);
  }
  return word.startsWith('a couple') ? 2 : Number(word) || undefined;
}
