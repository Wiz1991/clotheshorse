// Where a trip goes: after "to" or "in", or what stands there alone.
import { isFiller } from './fillers.ts';
import { type Reading, STOP } from './reading.ts';

/** One or more words, and "Paris, France". */
const NAME = "[\\p{L}][\\p{L}' .-]*?(?:,\\s*\\p{Lu}[\\p{L} ]+?)?";
const NAME_ENDS = `(?=\\s*(?:[,.;!?${STOP}]|\\b(?:and|for|with|from|on|by|where|i|we)\\b|$))`;
const NO_NAME =
  '(?!the\\s+(?:evening|morning)|(?:be|go|wear|pack|my|our|his|her|their|an?|me|us|it|them)\\b)';
const nameAfter = (words: string, text: string) =>
  new RegExp(
    `(?:^|\\s)(?:from\\s+${NAME}\\s+)?(?:${words})\\s+${NO_NAME}(${NAME})${NAME_ENDS}`,
    'iu',
  ).exec(text);

const saysMore = (text: string) =>
  text
    .toLowerCase()
    .split(/\s+/)
    .some(word => !isFiller(word) && /\p{L}/u.test(word));
const withoutSmallWords = (text: string) =>
  text
    .replace(
      /^(?:(?:and|also|then|but|so|on|in|at|to|for|the|a|an|i|we|i'm|im|is|be|going|go|trip|plan|please)\s+)+/i,
      '',
    )
    .replace(/\s+(?:and|trip|on|from|the|for|weekend)$/i, '')
    .trim();
/** Anything longer is no town, and is not sent to a place search. */
function mayBeTown(name: string, isDated: boolean) {
  const wordCount = name.split(' ').length;
  if (/^\p{Lu}/u.test(name)) {
    return wordCount < 5;
  }
  return !!name && wordCount < (isDated ? 3 : 2);
}

/** Reads the place, and keeps what nobody understood in `rest`. The last step: it takes what the others left. */
export function readPlace(reading: Reading) {
  const { said } = reading;
  const named =
    nameAfter('to|in|near|around|pack(?:ing)?\\s+for', reading.text) ??
    nameAfter('visit(?:ing)?', reading.text);
  if (named) {
    said.place = named[1].replace(/^the\s+/i, '').trim();
    reading.text = reading.text.replace(named[0], () => ` ${STOP} `);
  }
  const isDated = !!said.from || !!said.days;
  for (const part of reading.text.split(new RegExp(`[,.;!?${STOP}]|\\s-\\s`))) {
    const words = part.trim();
    if (!saysMore(words)) {
      continue;
    }
    const name = withoutSmallWords(words);
    if (!said.place && !said.rest.length && mayBeTown(name, isDated)) {
      said.place = name;
    } else {
      said.rest.push(words);
    }
  }
}
