// What "Not this" teaches. One no only hides that product. Two for the same reason make Dresser look a little less for such things, and the person can take that back.
import { slot, TYPES } from '../../../../shared/logic.ts';
import { cutOf, ruleName, toneOf } from '../../../../shared/stylist.ts';
import type { Cut, Deal, GarmentType, Item, Refusal, Tone } from '../../../../shared/types.ts';
import { money } from '../product-page.ts';

/** Where the lessons that were taken back are kept. */
export const FORGOTTEN = 'finds:forgotten';
const TIMES = 2;

export interface Lesson {
  /** Such as "colour:burgundy". */
  key: string;
  refusal: Exclude<Refusal, 'have'>;
  /** What it says to the person, and to the search. */
  words: string;
  type?: GarmentType;
  tone?: Tone;
  cut?: Cut;
  /** Refused at this price, so only below it. */
  price?: number;
}
/** When a lesson was taken back. Answers from before that no longer count. */
export type Forgotten = Record<string, number>;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** What one answer is about, or null when it says nothing about other clothes. */
function lessonIn(deal: Deal): Lesson | null {
  const item = deal.item as Item | undefined;
  if (!item?.type || !deal.refused) {
    return null;
  }
  const { type } = item;
  switch (deal.refused) {
    case 'style':
      return { key: `style:${type}`, refusal: 'style', type, words: ruleName({ type }) };
    case 'colour': {
      const tone = toneOf(item.hex);
      return { key: `colour:${tone}`, refusal: 'colour', tone, words: capital(tone) };
    }
    case 'fit': {
      const cut = cutOf(item);
      const words = cut && ruleName({ slot: slot(item), cut });
      return words ? { key: `fit:${slot(item)}:${cut}`, refusal: 'fit', type, cut, words } : null;
    }
    case 'price':
      return {
        key: `price:${type}`,
        refusal: 'price',
        type,
        price: deal.price,
        words: `${ruleName({ type })} from ${money(deal.price, deal.currency)}`,
      };
    default:
      return null;
  }
}

export function lessonsFrom(deals: Deal[], forgotten: Forgotten = {}): Lesson[] {
  const answers = new Map<string, Lesson[]>();
  for (const deal of deals) {
    const lesson = deal.state === 'hidden' ? lessonIn(deal) : null;
    if (lesson && (deal.discarded ?? 0) > (forgotten[lesson.key] ?? 0)) {
      answers.set(lesson.key, [...(answers.get(lesson.key) ?? []), lesson]);
    }
  }
  return [...answers.values()]
    .filter(same => same.length >= TIMES)
    .map(same => same.reduce((a, b) => ((b.price ?? 0) < (a.price ?? 0) ? b : a)));
}

/** Is this one of the things the person has turned down more than once? */
export function goesAgainst(lesson: Lesson, item: Item, price: number): boolean {
  switch (lesson.refusal) {
    case 'style':
      return item.type === lesson.type;
    case 'colour':
      return toneOf(item.hex) === lesson.tone;
    case 'fit':
      return TYPES[item.type].slot === TYPES[lesson.type!].slot && cutOf(item) === lesson.cut;
    case 'price':
      return item.type === lesson.type && price >= lesson.price!;
  }
}

/** The same product in another colour has the same name but for the colour. */
export function productKey(shop: string, title: string, colour = ''): string {
  const colourWords = new Set(colour.toLowerCase().split(/[^\p{L}\p{N}]+/u));
  const name = title
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(word => word && !colourWords.has(word));
  return `${shop.toLowerCase()} ${name.join(' ')}`;
}
export const refusedProducts = (deals: Deal[]) =>
  new Set(
    deals
      .filter(deal => deal.state === 'hidden')
      .map(deal => productKey(deal.shop, deal.title, deal.item?.colour)),
  );
