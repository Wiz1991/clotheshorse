// The cut-out of a photo with its colour, ready to store.
import { cap } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { type GarmentColour, garmentColour } from './colour.ts';
import { EMPTY } from './cutout/find-garment.ts';
import { hasModel } from './cutout/model.ts';
import { cutout } from './cutout.ts';

interface CutGarment {
  item: Partial<Item>;
  ok: boolean;
  /** what to do about it when it is not */
  why?: string;
}

const NOT_INSTALLED = 'Background removal is not installed';
let isLogged = false;
/** Taking the photo again would not help then. The person hears what is missing, the log how to get it. */
export function sayNotInstalled({ log }: Dresser) {
  if (!isLogged) {
    isLogged = true;
    log.warn(`${NOT_INSTALLED}. Run: npm run models`);
  }
  return NOT_INSTALLED;
}

/** Only to measure the colour and to draw from: nobody sees it. */
export async function cutGarment(dresser: Dresser, photo: string): Promise<CutGarment> {
  const { media } = dresser;
  const file = await media.read(photo);
  const cut = await cutout(file).catch(error => {
    if ((error as Error)?.message !== EMPTY) {
      throw error;
    }
    return null; // the rest of the draft is still good
  });
  if (!cut) {
    const why = hasModel() ? 'Use a plain background' : sayNotInstalled(dresser);
    return { item: {}, ok: false, why };
  }
  const { image, confident } = cut;
  const { id } = await media.save(image, 'cut');
  const colour = await garmentColour(image).catch(() => null);
  const item: Partial<Item> = {
    photos: { cut: id },
    ...(colour && colourFacts(colour, confident)),
  };
  if (confident) {
    return { item, ok: true };
  }
  return { item, ok: false, why: hasModel() ? cut.why : sayNotInstalled(dresser) };
}

function colourFacts(colour: GarmentColour, isSure: boolean): Partial<Item> {
  const { hex, name, second, pattern } = colour;
  const hasTwo = second && second.share > 0.35 && second.name !== name;
  return {
    hex,
    colour: cap(hasTwo ? `${name} and ${second.name}` : name),
    ...(pattern && { pattern }),
    src: { colour: isSure ? 'photo' : 'guess' },
  };
}
