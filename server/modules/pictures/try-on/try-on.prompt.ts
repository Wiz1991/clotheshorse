// What a picture model is asked for when it dresses somebody.
import { slot } from '../../../../shared/logic.ts';
import type { Body, Item, Settings } from '../../../../shared/types.ts';
import { garmentName } from '../garment-name.ts';
import { clothWords } from './cloth-words.ts';
import { cutOf, cutWords, sizeWords } from './cut-words.ts';
import { fitWords } from './fit-words.ts';
import { layers } from './outfit.ts';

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
