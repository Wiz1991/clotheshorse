// What a picture model is asked for when it dresses somebody.
import { slot } from '../../../../shared/logic.ts';
import type { Body, Item } from '../../../../shared/types.ts';
import { garmentName } from '../garment-name.ts';
import { fitWords } from './fit-words.ts';
import { layers } from './outfit.ts';

interface PromptOptions {
  /** one picture shows all the pieces */
  board?: boolean;
  /** number of the picture that is a close-up of the face */
  face?: number;
  /** for a service that takes a sentence or two only */
  short?: boolean;
}
const LONGEST_SHORT = 900;

/** Picture 1 is the person. The garments follow from the skin outwards, one picture each, or all on one board. */
export function tryPrompt(items: Item[], body: Body, options: PromptOptions = {}): string {
  const worn = layers(items);
  const open = hasOpenLayer(worn)
    ? ' The outermost layer is worn open so the layer under it shows.'
    : '';
  const fit = fitSentence(worn, body);
  return options.short
    ? shortPrompt(worn, open + fit).slice(0, LONGEST_SHORT)
    : fullPrompt(worn, open, fit, options);
}

function shortPrompt(worn: Item[], details: string) {
  const names = worn.map(garmentName);
  const wear =
    worn.length > 1 ? `Wear the whole outfit: ${names.join(', ')}.` : `Wear the ${names[0]}.`;
  return `${wear}${details} Keep the face, hair, body shape, pose and background unchanged.`;
}

function fullPrompt(worn: Item[], open: string, fit: string, { board, face }: PromptOptions) {
  const garments = worn.map(
    (item, i) => `${garmentName(item)}${board ? '' : ` (picture ${i + 2})`}`,
  );
  const intro = worn.length > 1 ? 'Layers from the body outwards' : 'The garment';
  const closeup = face
    ? ` Picture ${face} is a close-up of the same person, only to get the face right.`
    : '';
  return `Edit picture 1, a photo of a person. Dress this same person in the clothes from ${pictureNumbers(worn, board)}. ${intro}: ${garments.join(', ')}.${open}
Copy each garment exactly: colour, pattern and its scale, cloth, collar, buttons, pockets, seams, logos and printed words, length. Do not add or leave out anything. A garment picture may show another person; take only the clothes from it.${fit}
Clothes in picture 1 that these cover or replace are gone; anything they do not replace stays as it is.
Keep the person exactly as in picture 1: face, expression, hair, skin, hands, body shape, weight, height, pose. Do not slim, smooth, retouch or beautify. Keep the camera position, framing, light and background unchanged.${closeup}
One realistic photo, no text, no border.`;
}

function pictureNumbers(worn: Item[], board?: boolean) {
  if (board) {
    return 'picture 2, which shows every piece';
  }
  return worn.length > 1 ? `pictures 2 to ${worn.length + 1}` : 'picture 2';
}

const OPENS = ['jacket', 'coat', 'blazer', 'cardigan', 'overshirt', 'gilet', 'shell'];
/** Something that can be worn open over something worth seeing. */
function hasOpenLayer(worn: Item[]) {
  const isOver = (item: Item) => ['mid', 'outer'].includes(slot(item)) && OPENS.includes(item.type);
  const isUnder = (item: Item) => ['top', 'mid'].includes(slot(item));
  return worn.length > 1 && worn.some(isOver) && worn.some(isUnder);
}

function fitSentence(worn: Item[], body: Body) {
  const fits = worn.flatMap(item => {
    const words = fitWords(item, body);
    return words ? [`${garmentName(item)}: ${words}`] : [];
  });
  return fits.length
    ? ` Fit, calculated from measurements: ${fits.join('; ')}. Show that fit honestly.`
    : '';
}
