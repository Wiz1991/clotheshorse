// The words that turn a photo taken at home into a product picture. Tried on 15 real garments with Seedream 5.0 Flash and Nano Banana 3 on 24 December 2026, and on 5 with Seedream in this wording a day later.
// The shadow is added afterwards (soft-shadow.ts): a drawn one gets cut along with the garment.
// Colour is not described: a named colour pulls the picture towards that name. It is measured and put right afterwards (cloth-colour.ts).
import { kindOf, slot } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { ground } from './ground.ts';
import { plainText } from './plain-text.ts';

const PATTERN: Record<Item['pattern'], string> = {
  plain: '',
  stripe: 'striped ',
  check: 'checked ',
  print: 'printed ',
  colourblock: 'colour-block ',
};

export interface References {
  /** Which picture is a close-up of the cloth, counted from 1. */
  closeup?: number;
  /** Which picture shows the back. */
  back?: number;
  /** What an earlier version got wrong. */
  mistakes?: string[];
}

function layoutOf(item: Item): string {
  if (slot(item) === 'shoes') {
    return 'the pair side by side, seen from the same angle as in picture 1';
  }
  if (item.type === 'bag') {
    return 'standing upright, seen straight from the front';
  }
  return 'freshly steamed and laid flat with a little natural volume, front up, seen straight from above, straight and symmetrical, closed the way it is made to close, sleeves or legs straight and relaxed';
}

function describeReferences({ closeup, back }: References): string {
  const lines = ['Picture 1 is the reference photo.'];
  if (closeup) {
    lines.push(`Picture ${closeup} is a close-up of its cloth: use it only for the weave.`);
  }
  if (back) {
    lines.push(`Picture ${back} shows its back: use it only to understand it, never show it.`);
  }
  return lines.join(' ');
}

export function productPicturePrompt(item: Item, references: References = {}): string {
  const kind = `${PATTERN[item.pattern] ?? ''}${kindOf(item)}`;
  const mistakes = (references.mistakes ?? []).map(mistake => plainText(mistake, 120));
  return [
    describeReferences(references),
    `A product photo for the web shop of a fashion brand, of the ${kind} in the reference photo: the same physical garment, now ${layoutOf(item)}, whole garment in frame with an even margin, on an empty, perfectly even ground of colour ${ground(item.hex)}.`,
    "Light it evenly with soft neutral daylight, so that it throws no shadow on the ground. Shadows, glare and colour casts in the reference are the room's light, not the garment: cloth that lies in shadow there has the same colour as the same cloth in the light.",
    'Keep the exact colour, the weave, knit or pile and its scale, the cut and proportions, the collar, seams, stitching, every button, pocket, zip and trim, in number and place. Copy every print, stripe, check, logo and word exactly, same size, same position. Signs of wear stay, creases from folding, lying or packing go. Where the photo does not show a part, continue the garment plainly: no added pocket, cuff, label, logo or word.',
    'Show only the garment, without hanger, person or props.',
    ...(mistakes.length
      ? [`An earlier version got this wrong, so take special care of it: ${mistakes.join('; ')}.`]
      : []),
  ].join('\n');
}
