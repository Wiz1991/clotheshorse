// What is settled about a draft, and where each fact came from.

import type { Item, Source } from '../../../../../shared/types.ts';
import { listOf } from '../../../../../shared/words.ts';
import { careWords, money } from '../../../lib/words.ts';

/** In the order they are shown. */
const SOURCE_NAMES: [Source, string][] = [
  ['label', 'From the label'],
  ['shop', 'From the shop page'],
  ['order', 'From the order'],
  ['receipt', 'From the receipt'],
  ['photo', 'From the photo'],
  ['you', 'From you'],
  ['guess', 'A guess'],
];

const PATTERN_WORDS = {
  stripe: 'striped',
  check: 'checked',
  print: 'printed',
  colourblock: 'colour block',
};

interface Fact {
  field: keyof Item['src'];
  text: string | undefined | false;
  /** Where it comes from when that was not written down. */
  usualSource: Source;
}

const describeMaterial = (item: Partial<Item>) =>
  listOf(
    [...(item.comp ?? [])]
      .sort((a, b) => b.pct - a.pct)
      .map(({ pct, fibre }) => `${pct}% ${fibre}`),
  );

/** Fibre content counts only when someone read it: a label, a shop page, an order, or the person. */
export const isMaterialKnown = (item: Partial<Item>) =>
  !!item.comp?.length && !!item.src?.comp && !['photo', 'guess'].includes(item.src.comp);

function listFacts(item: Partial<Item>): Fact[] {
  const { pattern, care, fit } = item;
  const hasFit = !!fit && Object.keys(fit).length > 0;
  return [
    { field: 'brand', text: item.brand, usualSource: 'photo' },
    { field: 'colour', text: item.colour?.toLowerCase(), usualSource: 'photo' },
    {
      field: 'colour',
      text: !!pattern && pattern !== 'plain' && PATTERN_WORDS[pattern],
      usualSource: 'photo',
    },
    { field: 'comp', text: isMaterialKnown(item) && describeMaterial(item), usualSource: 'photo' },
    { field: 'size', text: item.size && `size ${item.size}`, usualSource: 'label' },
    {
      field: 'care',
      text: care && careWords(item as Item)[0]?.toLowerCase(),
      usualSource: 'label',
    },
    {
      field: 'price',
      text: item.price !== undefined && money(item.price, item.currency),
      usualSource: 'order',
    },
    { field: 'code', text: item.code && `code ${item.code}`, usualSource: 'label' },
    { field: 'fit', text: hasFit && 'its measurements', usualSource: 'shop' },
  ];
}

export interface KnownFacts {
  from: string;
  what: string;
}

/** Everything settled, one line per source: "From the label", "100% cotton, size M, machine wash at 30°". */
export function listKnownFacts(item: Partial<Item>, doubts: string[]): KnownFacts[] {
  const bySource = new Map<Source, string[]>();
  for (const { field, text, usualSource } of listFacts(item)) {
    if (!text || doubts.includes(field)) {
      continue;
    }
    const source = item.src?.[field] ?? usualSource;
    bySource.set(source, [...(bySource.get(source) ?? []), text]);
  }
  return SOURCE_NAMES.flatMap(([source, from]) => {
    const facts = bySource.get(source);
    return facts ? [{ from, what: facts.join(', ') }] : [];
  });
}
