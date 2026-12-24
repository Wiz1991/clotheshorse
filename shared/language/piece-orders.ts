// What people ask about single garments, and what happened to them.
import type { Fits } from '../orders.ts';
import { type DeedPatterns, firstMatch, orderFor, type Reader, readByPattern } from './sentence.ts';
import { namesClothes } from './split-garments.ts';

export const readQuestion: Reader = sentence => {
  const asksWhatIsOn =
    /^what(?:'s| is| am i| do i have)\b.*\b(?:wearing|on|have on)\b/i.test(sentence) &&
    !/weather/i.test(sentence);
  if (asksWhatIsOn) {
    return { pieces: [], ask: 'worn' };
  }
  if (/\bweather\b|^(?:is it|will it) (?:going to )?(?:rain|cold|warm|snow)/i.test(sentence)) {
    return { pieces: [], ask: 'weather' };
  }
  const garment = firstMatch(sentence, [
    /^what (?:goes|looks good|works|can i wear|could i wear|should i wear|fits) with (.+?)\??$/i,
  ]);
  return garment ? { pieces: [garment], ask: 'with' } : null;
};

const GONE = [
  /\b(?:threw|thrown|throw|throwing|tossed|binned)\s+(?:away|out)\s+(.+)/i,
  /\b(?:threw|thrown|throw|gave|give|given)\s+(.+?)\s+(?:away|out)\b/i,
  /\b(?:sold|donated|gave away|given away|got rid of|binned|lost)\s+(.+)/i,
  /^(?:delete|remove)\s+(.+)/i,
];
const RUINED = [
  /(?:^|i (?:just |have |'ve )*|i've (?:just )?)(?:ruined|stained|ripped|tore|torn|destroyed|burnt|burned|shrunk|shrank|damaged)\s+(.+)/i,
  /^(.+?)\s+(?:is|are|got|has been|have been|has|have)\s+(?:now\s+|all\s+)?(?:ruined|stained|torn|ripped|destroyed|damaged|a hole|holes|a stain)\b/i,
];
const WHERE_IT_IS: DeedPatterns[] = [
  [
    { do: 'set', home: true },
    [
      /^(?:i (?:can |will |'ll )*|i'll |i'd )?(?:only |just )?(?:wear|keep|use)\s+(.+?)\s+(?:only |just )?(?:at|for) home(?: (?:only|now|from now on))*$/i,
      /^(.+?)\s+(?:is|are)\s+(?:only |just )(?:for|at|worn at) home/i,
    ],
  ],
  [
    { do: 'away', to: 'away' },
    [
      /\b(?:lent|loaned|lend)\s+(.+?)(?:\s+to\s+.+)?$/i,
      /^(.+?)\s+(?:is|are)\s+(?:in storage|stored|away|at my \w+(?:'s)?)$/i,
      /^(?:store|put away)\s+(.+)/i,
    ],
  ],
  [
    { do: 'away', to: 'repair' },
    [/^(.+?)\s+(?:is|are)\s+(?:at the tailor|being repaired|in repair|at the cobbler)/i],
  ],
  [
    { do: 'away', to: 'ready' },
    [/^(?:i )?(?:got|have)\s+(.+?)\s+back\b/i, /^(.+?)\s+(?:is|are)\s+back\b/i],
  ],
];
/** Gone, ruined, lent, back, or only for at home. */
export const readFate: Reader = sentence => {
  const gone = firstMatch(sentence, GONE);
  if (gone) {
    const garments = gone.replace(/\s+(?:from (?:my|the) wardrobe|away|out)$/i, '');
    return orderFor({ do: 'delete' }, garments);
  }
  const ruined = firstMatch(sentence, RUINED);
  if (ruined) {
    const garments = ruined
      .replace(/[.,;]\s*(?:i|so|now|only|it|they)\b.*$/i, '')
      .replace(/\s+(?:that )?(?:i|we) (?:had|have|own|own)$/i, '');
    return orderFor({ do: 'set', home: true }, garments);
  }
  return readByPattern(sentence, WHERE_IT_IS);
};

const FIT_WORDS: [RegExp, Fits][] = [
  [/small|tight|short/i, 'small'],
  [/snug|slim|close/i, 'snug'],
  [/loose|baggy|wide/i, 'loose'],
  [/big|large|long|huge/i, 'big'],
  [/well|perfect|good|fine|great/i, 'good'],
];
const HOW_IT_FITS = '(?:small|tight|short|snug|slim|loose|baggy|wide|big|large|long|huge)';
const A_BIT =
  '(?:(?:a bit|a little|a little bit|too|very|now|slightly|quite|rather|really|kind of|getting|more of a)\\s+)*';
const FITS = new RegExp(
  `^(.+?)\\s+(?:is|are|got|feels?|fits?|has become|have become)\\s+${A_BIT}(${HOW_IT_FITS})(?:\\s+(?:on me|now|fit|fitting|these days))*$`,
  'i',
);
const BELONGS_TO_STYLE =
  /^(.+?)\s+(?:is|are)\s+(?:(?:more|rather|really|actually|more of a|a bit|quite)\s+)*(casual|street(?:wear)?|smart casual|smart|sporty)(?:\s+(?:thing|piece|one|style|for me))*$/i;
const IS_CALLED = /^i call (.+?),? ((?:my|the) .+)$/i;

/** How it fits, which style it is, or what they call it. */
export const readChange: Reader = sentence => {
  const fits = FITS.exec(sentence);
  if (fits) {
    const [, garments, how] = fits;
    const [, value] = FIT_WORDS.find(([words]) => words.test(how))!;
    return orderFor({ do: 'set', fits: value }, garments);
  }
  const styled = BELONGS_TO_STYLE.exec(sentence);
  if (styled) {
    return orderFor({ do: 'set', style: styled[2] }, styled[1]);
  }
  const called = IS_CALLED.exec(sentence);
  return called && namesClothes(called[1])
    ? orderFor({ do: 'set', call: called[2] }, called[1])
    : null;
};
