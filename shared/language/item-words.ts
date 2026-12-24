// How well a word fits what is written about a piece.
import { lookOf } from '../clothes/names.ts';
import type { Item } from '../types.ts';
import { looksLike, namesKind, plainly } from './garment-words.ts';

/** One letter wrong, missing or too many in a longer word: speech and typing do that. */
function isAlmost(one: string, other: string) {
  if (one.length < 5 || Math.abs(one.length - other.length) > 1) {
    return false;
  }
  let inOne = 0;
  let inOther = 0;
  let mistakes = 0;
  while (inOne < one.length && inOther < other.length) {
    if (one[inOne] === other[inOther]) {
      inOne++;
      inOther++;
      continue;
    }
    mistakes++;
    if (mistakes > 1) {
      return false;
    }
    if (one.length >= other.length) {
      inOne++;
    }
    if (other.length >= one.length) {
      inOther++;
    }
  }
  return mistakes + (one.length - inOne) + (other.length - inOther) <= 1;
}
const singular = (word: string) => word.replace(/s$/, '');

/** Words from the labels with their weight: what is printed on a piece says more than how worn it looks. */
const labelTexts = (item: Item): [string, number][] => {
  const labels = item.labels ?? {};
  const join = (words: string[] = []) => words.join(' ');
  return [
    [join(item.calls), 1],
    [join(labels.says?.map(print => print.text)), 1],
    [join(labels.logos), 1],
    [join(labels.shows), 0.95],
    [join(labels.shade), 0.95],
    [join(labels.kinds), 0.95],
    [join(labels.details), 0.9],
    [join(labels.surface), 0.85],
    [join(labels.wear), 0.85],
  ];
};
/** Everything written about a piece, with its weight. */
const textsAbout = (item: Item): [string | undefined, number][] => [
  [item.brand, 1],
  ...labelTexts(item),
  [item.name, 1],
  [(item.tags ?? []).join(' '), 1],
  [lookOf(item), 0.95],
  [item.notes, 0.9],
  [item.colour, 0.9],
  [(item.comp ?? []).map(part => part.fibre).join(' '), 0.8],
  [item.store, 0.7],
];
const known = new WeakMap<Item, { words: string[]; weight: number }[]>();
function wordsAbout(item: Item) {
  let all = known.get(item);
  if (!all) {
    all = textsAbout(item).map(([text, weight]) => ({ words: plainly(text ?? ''), weight }));
    known.set(item, all);
  }
  return all;
}

/** From 0, not at all, to 1. */
export function wordFit(word: string, item: Item): number {
  if (looksLike(word, item)) {
    return 0.9;
  }
  const wanted = singular(word);
  const isIt = (other: string) =>
    singular(other) === wanted || (wanted.length > 3 && other.startsWith(wanted));
  let best = 0;
  for (const { words, weight } of wordsAbout(item)) {
    if (weight <= best) {
      continue;
    }
    if (words.some(isIt)) {
      best = weight;
    } else if (weight * 0.8 > best && words.some(other => isAlmost(singular(other), wanted))) {
      best = weight * 0.8;
    }
  }
  if (best || wanted.length <= 4) {
    return best;
  }
  // "uni qlo" written in one word, or the other way round
  return wordsAbout(item).some(({ words }) => words.join('').includes(wanted)) ? 0.7 : 0;
}

/** They used the name they gave it: "my concert shirt". A name that is only a kind, "my shirt", points at nothing. */
export const isCalled = (item: Item, said: string[]) =>
  (item.calls ?? []).some(call => {
    const words = plainly(call);
    return words.some(word => !namesKind(word)) && words.every(word => said.includes(word));
  });
