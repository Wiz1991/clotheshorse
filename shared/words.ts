// Small work on words.

/** "a, b and c" */
export const listOf = (words: string[]) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

/** On one line, with single spaces. */
export const oneLine = (text: string, longest?: number) =>
  text.replace(/\s+/g, ' ').trim().slice(0, longest);

/** Without signs that mean something to a search or a model. */
export const plainWords = (text: string, longest = 60) =>
  oneLine(text.replace(/[^\p{L}\p{N} .,&'/-]/gu, ' '), longest);
