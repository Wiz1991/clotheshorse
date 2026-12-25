// A care label on its way into a garment: its pages, the codes on them, and the facts it adds.
import type { Draft, Item, ItemPhotos } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import type { LabelClues } from '../imports/product-finder/product-finder.agent.ts';
import { readLabel } from './care-label/care-label.agent.ts';
import type { LabelRead } from './care-label/merge-readings.ts';
import { readCodes, validEan } from './codes.ts';
import { FACTS, join } from './join-facts.ts';
import { productLinkIn } from './product-link.ts';

/* ---------- pages ---------- */
/** Labels are little books, and a garment often has more than one. */
const MOST_PAGES = 6;
/** The newest page comes first. */
export const labelPages = (photos?: ItemPhotos): string[] =>
  [photos?.label, ...(photos?.labelMore ?? [])].filter(page => !!page) as string[];

/** Puts new label photos before the ones that are there. All of them are read together. */
export function withPages({ photos = {} }: Partial<Item>, added: string[]): ItemPhotos {
  const { labelMore: _, ...others } = photos;
  const pages = [...new Set([...added, ...labelPages(photos)])].slice(0, MOST_PAGES);
  const [label, ...labelMore] = pages;
  return { ...others, label, ...(labelMore.length && { labelMore }) };
}

/* ---------- reading ---------- */
/** What the label says, and what it gives to look the product up with. */
export async function readLabelPhotos(
  dresser: Dresser,
  photos: string[],
): Promise<{ label: LabelRead; clues: LabelClues }> {
  const pages = await Promise.all(photos.map(photo => dresser.media.read(photo)));
  const [label, codes] = await Promise.all([readLabel(dresser, pages), codesOn(pages)]);

  const link = codes.map(productLinkIn).find(found => !!found);
  const ean = link?.ean ?? codes.find(validEan);
  if (label.item.code === link?.batch) {
    delete label.item.code;
  }
  const { code, brand, name, colour, size } = label.item;
  const numbers = label.numbers.filter(number => number !== link?.batch && number !== code);
  if (!code && ean) {
    label.item.code = ean;
  }
  return {
    label,
    clues: {
      ...(brand && { brand }),
      ...(link?.site && { site: link.site }),
      ...(name && { product: name }),
      ...(code && { style: code }),
      ...(numbers.length && { numbers }),
      ...(ean && { ean }),
      ...(label.maker && { maker: label.maker }),
      ...(colour && { colour }),
      ...(size && { size }),
    },
  };
}
async function codesOn(pages: Buffer[]): Promise<string[]> {
  const found = await Promise.all(pages.map(page => readCodes(page, 2500).catch(() => [])));
  return found.flat().map(code => code.text);
}

/* ---------- into the garment ---------- */
export const labelFacts = (label: LabelRead): Partial<Item> => ({
  ...label.item,
  src: Object.fromEntries(Object.keys(label.item).map(fact => [fact, 'label'])),
});

/** A label read now beats the one read before, but never what the person typed. */
export function joinLabel<T extends Partial<Item>>(had: T, facts: Partial<Item>): T {
  const src = { ...had.src };
  for (const fact of FACTS) {
    if (src[fact] === 'label' && facts.src?.[fact] === 'label') {
      src[fact] = 'guess';
    }
  }
  return join({ ...had, src }, facts);
}

/** `unread`: what to say when nothing was read. `settled`: earlier notes that this reading answers. */
export function addLabel(
  draft: Draft,
  label: LabelRead,
  notes: { unread?: string; settled: string[] },
): Partial<Draft> {
  const item = joinLabel(draft.item, labelFacts(label));
  const isFromLabel = (fact: string) => item.src?.[fact as 'comp'] === 'label';
  const readings = label.by === 'none' ? (draft.either ?? []) : label.either;
  const either = readings.filter(reading => isFromLabel(reading.k));
  const doubts = [
    ...draft.unsure.filter(fact => !isFromLabel(fact)),
    ...label.unsure.filter(isFromLabel),
  ];
  const said = [
    ...(draft.notes ?? []).filter(note => !notes.settled.includes(note)),
    ...label.notes,
    ...(notes.unread ? [notes.unread] : []),
  ];
  return {
    item,
    either: either.length ? either : undefined,
    unsure: [...new Set(doubts)],
    notes: [...new Set(said)],
  };
}
