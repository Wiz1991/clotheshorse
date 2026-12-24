// What a whole wardrobe looks like: its colours, its cloth and how dressy it is.
import { DAY } from '../time.ts';
import type { Item } from '../types.ts';
import { isChunky, isPatterned } from './cloth.ts';
import { hsl, isNeutral } from './colour.ts';
import { dressy, slot } from './kinds.ts';

const FEWEST = 3;
const UNWORN_AFTER = 180 * DAY;

function dressinessWord(dressiness: number) {
  if (dressiness < 2.4) {
    return 'mostly casual';
  }
  return dressiness < 3.3 ? 'smart-casual' : 'dressy';
}
/** What is worn more counts more. Null while there is too little to say anything. */
export function styleOf(items: Item[]) {
  const own = items.filter(
    item => !item.home && !item.sport && !['extra', 'base'].includes(slot(item)),
  );
  if (own.length < FEWEST) {
    return null;
  }
  const weightOf = (item: Item) => 1 + (item.total || 0);
  const sumOf = (some: Item[], valueOf: (item: Item) => number) =>
    some.reduce((sum, item) => sum + valueOf(item), 0);
  const whole = sumOf(own, weightOf);
  const f = sumOf(own, item => dressy(item) * weightOf(item)) / whole;
  const loud =
    sumOf(
      own.filter(item => !isNeutral(item.hex)),
      weightOf,
    ) / whole;
  const tex = own.filter(isChunky).length / own.length;
  const pat = own.filter(isPatterned).length / own.length;
  return {
    f,
    loud,
    tex,
    pat,
    words: [
      loud < 0.25 ? 'Quiet colours' : 'Colourful',
      tex > 0.45 ? 'textured cloth' : 'smooth cloth',
      pat < 0.15 ? 'almost no pattern' : 'some pattern',
      dressinessWord(f),
    ],
    colours: own
      .map(item => ({ hex: item.hex, w: weightOf(item) / whole, name: item.colour }))
      .sort((one, other) => hsl(one.hex).l - hsl(other.hex).l),
    unworn: own.filter(
      item => (item.last ?? item.bought ?? item.created) < Date.now() - UNWORN_AFTER,
    ),
  };
}
