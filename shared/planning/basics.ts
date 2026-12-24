// What nobody keeps in the wardrobe but has to pack: underwear, socks, something to sleep in.
import type { Trip } from '../types.ts';

export interface Basic {
  what: string;
  n: number;
}
const UNDERWEAR = 'Underwear and socks';
const SLEEPWEAR = 'Sleepwear';
const MOST_SETS = 8;
const SWIM = /\b(beach|swim|pool|surf|snorkel|div(e|ing)|sauna|spa)/i;

/** The most days in a row without a wash. */
function longestStretch(days: number, washDays: Set<number>) {
  let longest = 0;
  let stretch = 0;
  for (let day = 0; day < days; day++) {
    longest = Math.max(longest, ++stretch);
    if (washDays.has(day)) {
      stretch = 0;
    }
  }
  return longest;
}
/** Underwear and socks for every day. With a wash on the way for the days until then and one to spare, eight at most. */
export function basicsFor(trip: Trip, washDays: Set<number>): Basic[] {
  const longest = longestStretch(trip.days, washDays);
  const swims = Object.values(trip.how?.what ?? {}).some(what => SWIM.test(what));
  return [
    { what: UNDERWEAR, n: washDays.size ? Math.min(MOST_SETS, longest + 1) : trip.days },
    { what: SLEEPWEAR, n: Math.max(1, Math.ceil(longest / 5)) },
    ...(swims ? [{ what: 'Swimwear', n: 1 }] : []),
  ];
}
/** One line of a packing list in words: "5 underwear, 5 pairs of socks", "pyjamas". */
export function basicText({ what, n }: Basic) {
  if (what === UNDERWEAR) {
    return `${n} underwear, ${n} ${n === 1 ? 'pair' : 'pairs'} of socks`;
  }
  if (what === SLEEPWEAR) {
    return n === 1 ? 'pyjamas' : `${n} pairs of pyjamas`;
  }
  return n === 1 ? what.toLowerCase() : `${n} ${what.toLowerCase()}`;
}
