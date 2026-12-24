// What people say about laundry: "wash the darks", "the jeans are dry".
import type { Order } from '../orders.ts';
import { namesKind } from './garment-words.ts';
import { type DeedPatterns, orderFor, type Reader, readByPattern } from './sentence.ts';

const LOAD_WORDS: [RegExp, NonNullable<Order['load']>][] = [
  [
    /\b(darks?|dark (?:things|clothes|load|wash|laundry)|colou?rs|coloured (?:things|clothes))\b/i,
    'dark',
  ],
  [
    /\b(whites?|lights?|light (?:things|clothes|load|wash|laundry)|white (?:things|clothes|load|wash|laundry))$/i,
    'light',
  ],
  [/\b(delicates?)\b/i, 'delicate'],
  [/\b(wool(?:lens|ens)?|woollens|wool (?:things|clothes|load|wash))$/i, 'wool'],
  [
    /^(?:the |my |all (?:the |of the )?)?(laundry|washing|clothes|everything|basket|a load|a wash)$/i,
    'all',
  ],
];

const TO_THE_BASKET: DeedPatterns[] = [
  [
    { do: 'put', to: 'basket' },
    [
      /\b(?:put|throw|chuck|threw)\s+(.+?)\s+(?:in|into|to)\s+(?:the\s+)?(?:laundry|wash|basket|hamper)\b/i,
      /^(.+?)\s+(?:is|are|goes|go|needs?|has to go)\s+(?:(?:in|into|to)\s+the\s+(?:laundry|wash|basket)|dirty|a wash|washing|to be washed)\b/i,
    ],
  ],
];
const AFTER_IT: DeedPatterns[] = [
  [
    { do: 'put', to: 'clean' },
    [/^(.+?)\s+(?:is|are)\s+(?:now\s+)?(?:clean|dry|washed)(?: again| now)*$/i],
  ],
  [
    { do: 'put', to: 'again' },
    [/^(?:i(?:'ll| will|'m going to)? )?wear(?:ing)?\s+(.+?)\s+again(?: tomorrow)?$/i],
  ],
  [{ do: 'put', to: 'worn' }, [/\b(?:took|take)\s+(.+?)\s+off$/i, /\b(?:took|take)\s+off\s+(.+)/i]],
];
const WASHING =
  /^((?:i'm |i am |i |we're |we are )?(?:just |now )*(?:washing|wash|doing|started(?: washing)?|starting|start|put on|run|running|did)\s+)(.+)$/i;

/** A whole load, "the darks", or single garments. "Doing" and "started" are only about laundry when a load follows. */
const readWashing: Reader = sentence => {
  const match = WASHING.exec(sentence);
  if (!match) {
    return null;
  }
  const [, verb, what] = match;
  const washed = what.replace(/\s+(?:now|load|right now)$/i, '');
  const load = LOAD_WORDS.find(([words]) => words.test(washed))?.[1];
  if (load && !namesKind(washed.replace(/\bclothes\b/, ''))) {
    return { deed: { do: 'put', to: 'washing' }, pieces: [], load };
  }
  return /wash/i.test(verb) ? orderFor({ do: 'put', to: 'washing' }, what) : null;
};

export const readLaundry: Reader = sentence =>
  readByPattern(sentence, TO_THE_BASKET) ??
  readWashing(sentence) ??
  readByPattern(sentence, AFTER_IT);
