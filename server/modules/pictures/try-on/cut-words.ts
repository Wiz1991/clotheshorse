// How a garment is cut, in words for the picture model. Without them it fills the outline of what the person wears in their photo, and an oversized shirt comes out as a regular one.
import { slot } from '../../../../shared/logic.ts';
import type { Item, Settings } from '../../../../shared/types.ts';

export type GarmentCut = 'oversized' | 'relaxed' | 'slim' | 'regular';

/** The most telling word first: "relaxed oversized tee" is oversized. */
const CUT_WORDS: [GarmentCut, RegExp][] = [
  ['oversized', /\b(?:over[- ]?sized?|extra loose|obszern\w*)\b/i],
  [
    'relaxed',
    /\b(?:relaxed|baggy|boxy|barrel|comfort fit|wide[- ](?:leg|fit|cut)|loose(?! (?:knit|weave|thread))|luźn)/i,
  ],
  ['slim', /\b(?:slim|skinny|tight(?! (?:knit|weave))|fitted|tapered)\b/i],
  ['regular', /\b(?:regular|classic|standard|straight)[- ](?:fit|cut|leg)\b/i],
];

/** What shops, labels and the person say comes before what was read from a photo. */
export function cutOf({ name, tags, notes, labels }: Item): GarmentCut | undefined {
  const sources = [
    [name, ...(tags ?? []), notes ?? ''],
    [...(labels?.kinds ?? []), ...(labels?.details ?? [])],
  ];
  for (const words of sources) {
    const text = words.join('. ');
    const found = CUT_WORDS.find(([, pattern]) => pattern.test(text));
    if (found) {
      return found[0];
    }
  }
  return undefined;
}

const ON_TOP: Record<GarmentCut, string> = {
  oversized:
    'wide, boxy body that stands clear of the chest and waist, shoulder seams dropped onto the upper arms, wide sleeves that reach further down, hem lower than on a regular one',
  relaxed: 'easy room around the body and in the sleeves, nothing clings',
  slim: 'close to the body and arms without pulling',
  regular: 'some room around the body, shoulder seams on the shoulders, hem at the hips',
};
const ON_LEGS: Record<GarmentCut, string> = {
  oversized: 'very wide legs that fall loose from the hips',
  relaxed: 'wide legs that fall loose from the hips',
  slim: 'narrow legs, close to the thighs and calves',
  regular: 'legs with some room, falling straight',
};
const WORN_ON_TOP = ['top', 'mid', 'outer', 'full'];

function lengthWords({ name, tags }: Item): string {
  const text = [name, ...(tags ?? [])].join('. ');
  if (/\bcropped\b/i.test(text)) {
    return 'cut short';
  }
  return /\blong-?line\b/i.test(text) ? 'cut long' : '';
}

/** "oversized cut: wide, boxy body …", or nothing when nobody says how it is cut. */
export function cutWords(item: Item): string {
  const cut = cutOf(item);
  const place = slot(item);
  const shapes = WORN_ON_TOP.includes(place) ? ON_TOP : place === 'bottom' && ON_LEGS;
  if (!shapes) {
    return '';
  }
  return [cut && `${cut} cut: ${shapes[cut]}`, lengthWords(item)].filter(Boolean).join(', ');
}

const LETTERS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const rankOf = (size: string) =>
  LETTERS.indexOf(size.trim().toUpperCase().replace('2XL', 'XXL').replace('3XL', 'XXXL'));

/** The garment's size beside the one the person usually wears. Only letters: the numbers of two brands cannot be compared. */
export function sizeWords(item: Item, sizes: Settings['sizes'] = {}): string {
  const usual = sizes[item.type] || sizes[slot(item)] || '';
  const steps = rankOf(item.size) - rankOf(usual);
  if (rankOf(item.size) < 0 || rankOf(usual) < 0) {
    return '';
  }
  if (!steps) {
    return 'in the size this person usually wears';
  }
  const count = Math.abs(steps);
  return `${count} size${count > 1 ? 's' : ''} ${steps > 0 ? 'larger' : 'smaller'} than this person usually wears`;
}
