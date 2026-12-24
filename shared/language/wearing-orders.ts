// What people have on, and what they bought.
import { firstMatch, type Reader } from './sentence.ts';
import { namesClothes, split } from './split-garments.ts';

const HOME = /\b(?:(?:around|in) the house|at home|(?:for|to) home|home)\b/i;
const OUT = /\b(?:to work|to the office|outside|going out|for dinner|to a|to the|on a date)\b/i;
const ON_TOP = /\b(?:also|too|as well|over it|on top)\b/i;

const WEARING =
  /(?:^|\b(?:i'm|i am|im|we're)\s+)(?:(?:also|now|just|only|currently|today|(?:at )?home|still)\s+)*(?:and )?(?:wearing|dressed in)\s+(.+)/i;
/** These can be about anything, so they only count when they name clothes: "I put the kettle on". */
const PUT_ON = [
  /^(?:i(?:'ve| have)? )?(?:just )?(?:put on|got on|took)\s+(.+)/i,
  /^(?:i(?:'ve| have)? )?(?:just )?(?:put|have|got)\s+(.+?)\s+on\b/i,
  /^(?:i'm|i am|im)\s+in\s+(.+)/i,
];
function wornIn(sentence: string): string | undefined {
  const worn = firstMatch(sentence, [WEARING]);
  if (worn) {
    return worn;
  }
  const putOn = firstMatch(sentence, PUT_ON);
  return putOn && namesClothes(putOn) ? putOn : undefined;
}
/** Only the garments: without where to, when and how. */
const withoutOccasion = (words: string) =>
  words
    .replace(
      /\s*,?\s*(?:that )?i (?:always |usually |often )?wear (?:at|around) (?:home|the house)\b/i,
      '',
    )
    .replace(new RegExp(HOME.source, 'gi'), ' ')
    .replace(
      /\s+(?:to (?:work|dinner|the \w+|a \w+)|for (?:work|dinner)|on a date|outside)\b.*$/i,
      '',
    )
    .replace(/\b(?:also|too|as well|today|right now|now|over it|on top)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[\s,]+$/, '');

export const readWearing: Reader = sentence => {
  const worn = wornIn(sentence);
  if (!worn) {
    return null;
  }
  const before = sentence.slice(0, sentence.length - worn.length);
  const isAtHome = HOME.test(worn) || HOME.test(before);
  const isKnown = isAtHome || OUT.test(sentence);
  return {
    deed: {
      do: 'wear',
      ...(isKnown && { home: isAtHome }),
      ...(ON_TOP.test(sentence) && { more: true }),
    },
    pieces: split(withoutOccasion(worn)),
  };
};

export const readNew: Reader = sentence => {
  const garment = firstMatch(sentence, [
    /^(?:i (?:just |have |'ve )*|i've (?:just )?)?(?:bought|ordered|purchased|got)\s+(?:myself\s+)?(?:a pair of |an? |some )?(?:new\s+)?(.+)/i,
    /^add\s+(?:a pair of |an? |some )?(?:new\s+)?(.+)/i,
  ]);
  return garment && namesClothes(garment) ? { pieces: [], add: garment } : null;
};
