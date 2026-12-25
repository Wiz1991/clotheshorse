// What a picture model is asked for when it dresses somebody.
import { fit, slot } from '../../../../shared/logic.ts';
import type { Body, Item, Settings } from '../../../../shared/types.ts';
import { garmentName } from '../garment-name.ts';
import { clothWords } from './cloth-words.ts';
import { layers } from './outfit.ts';

// How a garment is cut, in words for the picture model. Without them it fills the outline of what the person wears in their photo, and an oversized shirt comes out as a regular one.

type GarmentCut = 'oversized' | 'relaxed' | 'slim' | 'regular';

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

// The calculated fit, in words for the picture model.

/** Shares of body height, from the ground up. */
const NECK = 0.845;
const WAIST = 0.61;
/** A hem at this height or above it, down to the ankle. */
const HEMS: [from: number, words: string][] = [
  [0.585, 'at the waist'],
  [0.52, 'at the hips'],
  [0.465, 'just below the hips'],
  [0.41, 'at the top of the thigh'],
  [0.315, 'mid-thigh'],
  [0.24, 'at the knee'],
  [0.13, 'mid-calf'],
];
const HANGS_FROM_NECK = ['top', 'mid', 'outer', 'full'];

/** Where a hem ends, from the garment's length and the person's height. */
export function hemAt(item: Item, body: Body): string | null {
  const length = item.fit?.length;
  const place = slot(item);
  const hasHem = HANGS_FROM_NECK.includes(place) || item.type === 'skirt';
  if (!length || !body.height || !hasHem) {
    return null;
  }
  const start = (place === 'bottom' ? WAIST : NECK) * body.height;
  const end = (start - length) / body.height;
  const [, words] = HEMS.find(([from]) => end >= from) ?? [0, 'at the ankle'];
  return `hem ends ${words}`;
}

function fitWords(item: Item, body: Body): string {
  const rows = (fit(item, body)?.rows ?? []).map(({ part, diff }) =>
    partWords(part.toLowerCase(), diff),
  );
  return [hemAt(item, body), ...rows].filter(Boolean).join(', ');
}

/** `difference`: centimetres the garment is larger than the body. */
function partWords(part: string, difference: number): string {
  const centimetres = Math.round(Math.abs(difference));
  const isLarger = difference > 0;
  if (part === 'chest' || part === 'waist' || part === 'hips') {
    return centimetres < 1
      ? `${part} exactly body size`
      : `${centimetres} cm ${isLarger ? 'looser' : 'tighter'} than the ${part}`;
  }
  if (centimetres < 1) {
    return '';
  }
  if (part === 'shoulders') {
    return `shoulder seams ${centimetres} cm ${isLarger ? 'wider' : 'narrower'} than the shoulders`;
  }
  const what = part === 'sleeves' ? 'sleeves' : 'legs';
  return `${what} ${centimetres} cm too ${isLarger ? 'long' : 'short'}`;
}

interface PromptOptions {
  /** the sizes the person usually wears */
  sizes?: Settings['sizes'];
  /** pictures that show the cloth of a garment from close up, by number */
  cloths?: { item: Item; picture: number }[];
  /** number of the picture that is a close-up of the face */
  face?: number;
}

/** Picture 1 is the person. The garments follow from the skin outwards, one picture each. */
export function tryPrompt(items: Item[], body: Body, options: PromptOptions = {}): string {
  const worn = layers(items);
  const open = hasOpenLayer(worn)
    ? ' The outermost layer is worn open so the layer under it shows.'
    : '';
  const fit = fitSentence(worn, body, options.sizes);
  const { face } = options;
  const garments = worn.map((item, i) => `${nameWithCut(item)} (picture ${i + 2})`);
  const intro = worn.length > 1 ? 'Layers from the body outwards' : 'The garment';
  const closeup = face
    ? ` Picture ${face} is a close-up of the same person, only to get the face right.`
    : '';
  return `Edit picture 1, a photo of a person. Dress this same person in the clothes from ${pictureNumbers(worn)}. ${intro}: ${garments.join(', ')}.${open}
Copy each garment exactly: colour, pattern and its scale, cloth, collar, buttons, pockets, seams, logos and printed words, length. Do not add or leave out anything. A garment picture may show another person; take only the clothes from it.${clothSentence(worn, options.cloths)}${fit}
Clothes in picture 1 that these cover or replace are gone: take them off first, and do not follow their outline, hem or sleeve ends. Anything they do not replace stays as it is.
Keep the person exactly as in picture 1: face, expression, hair, skin, hands, body shape, weight, height, pose. Do not slim, smooth, retouch or beautify. Keep the camera position, framing, light and background unchanged.${closeup}
One realistic photo, no text, no border.`;
}

/** The cut belongs to the name: it is the first thing a model gets wrong. */
function nameWithCut(item: Item) {
  const cut = cutWords(item) ? cutOf(item) : undefined;
  return cut ? `${cut} ${garmentName(item)}` : garmentName(item);
}

function clothSentence(worn: Item[], cloths: PromptOptions['cloths'] = []) {
  const known = worn.flatMap(item => {
    const words = clothWords(item);
    return words ? [`${garmentName(item)}: ${words}`] : [];
  });
  const closeups = cloths.map(
    ({ item, picture }) =>
      ` Picture ${picture} is a close-up of the cloth of the ${garmentName(item)}, only for its surface: show the same weave or knit on the whole garment, at its real, small scale.`,
  );
  return `${known.length ? ` Cloth: ${known.join('; ')}.` : ''}${closeups.join('')}`;
}

const pictureNumbers = (worn: Item[]) =>
  worn.length > 1 ? `pictures 2 to ${worn.length + 1}` : 'picture 2';

const OPENS = ['jacket', 'coat', 'blazer', 'cardigan', 'overshirt', 'gilet', 'shell'];
/** Something that can be worn open over something worth seeing. */
function hasOpenLayer(worn: Item[]) {
  const isOver = (item: Item) => ['mid', 'outer'].includes(slot(item)) && OPENS.includes(item.type);
  const isUnder = (item: Item) => ['top', 'mid'].includes(slot(item));
  return worn.length > 1 && worn.some(isOver) && worn.some(isUnder);
}

function fitSentence(worn: Item[], body: Body, sizes?: Settings['sizes']) {
  const fits = worn.flatMap(item => {
    const words = [cutWords(item), sizeWords(item, sizes), fitWords(item, body)].filter(Boolean);
    return words.length ? [`${garmentName(item)}: ${words.join(', ')}`] : [];
  });
  return fits.length
    ? ` How they fit: ${fits.join('; ')}. Show that fit honestly, also where it is wider, longer or tighter than the clothes in picture 1.`
    : '';
}
