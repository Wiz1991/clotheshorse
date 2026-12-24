// Small tools for reading a sentence by rules.
import type { Deed, Order } from '../orders.ts';
import { split } from './split-garments.ts';

/** Understands one kind of sentence. Null: this is not one. */
export type Reader = (sentence: string) => Order | null;
/** What to do, and the patterns of the sentences that ask for it. Their first group names the garments. */
export type DeedPatterns = [Deed, RegExp[]];

/** The first group of the first pattern that fits. */
export function firstMatch(sentence: string, patterns: RegExp[]): string | undefined {
  for (const pattern of patterns) {
    const match = pattern.exec(sentence);
    if (match) {
      return match[1];
    }
  }
}
export const orderFor = (deed: Deed, garments: string): Order => ({
  deed,
  pieces: split(garments),
});
/** For sentences in which nothing but the garments is left to find out. */
export function readByPattern(sentence: string, all: DeedPatterns[]): Order | null {
  for (const [deed, patterns] of all) {
    const garments = firstMatch(sentence, patterns);
    if (garments) {
      return orderFor({ ...deed }, garments);
    }
  }
  return null;
}
