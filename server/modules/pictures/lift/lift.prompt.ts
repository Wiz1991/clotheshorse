// What the models are asked: to draw a garment without the person who wears it, to list its parts, and to compare the drawing with the shop's pictures.
import { z } from 'zod';
import { slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { garmentName } from '../garment-name.ts';
import { ground } from '../ground.ts';
import { plainText } from '../plain-text.ts';

export type LiftedItem = Partial<Item> & Pick<Item, 'type'>;

interface PromptOptions {
  /** how many pictures there are beside the first */
  views: number;
  parts?: string[];
  /** what an earlier try got wrong */
  wrong?: string[];
}

export function liftPrompt(item: LiftedItem, { views, parts, wrong }: PromptOptions): string {
  const name = garmentName(item);
  const article = /^[aeiou]/.test(name) ? 'an' : 'a';
  const shopName = item.name && plainText(item.name, 60);
  const called = shopName ? `, sold as "${shopName}"` : '';
  return `Picture 1 is from a shop. Somebody wears one garment in it, ${article} ${name}${called}.${otherViews(views)}
Make a plain catalogue picture of only this garment, taken off: ${layoutOf(item)}, creases smoothed by hand, the whole piece in the frame with an even margin, on an empty even ground of colour ${ground(item.hex ?? '#808080')}, soft even daylight, almost no shadow.
Leave out the person entirely: no skin, hair, hands, head or body shape inside it. Leave out every other piece of clothing, also what is worn under or over it, and bags, belts and jewellery that are not part of it. No hanger, dummy, props, text, size note, border or watermark.
Where an arm, hair or other clothes cover a part of it, continue the garment as the other pictures show it. Where no picture shows it, continue it plainly and add no details.
It must be the same garment, not a similar one: exact cut, length, width, collar, hood, closure, seams, quilting, pockets, cuffs and hem.${patternRule(item.pattern)} Keep the colour and the weave of the cloth. Words and logos stay letter for letter, in the same place and size.${partList(parts)}${earlierMistakes(wrong)}`;
}

function otherViews(views: number) {
  if (!views) {
    return '';
  }
  const others = views === 1 ? 'picture shows' : `${views} pictures show`;
  return ` The other ${others} the same garment: from another side, on somebody else or from close by. Use them to understand how it is made.`;
}

function layoutOf(item: LiftedItem) {
  const place = slot(item);
  if (place === 'shoes') {
    return 'the pair side by side, seen from slightly above';
  }
  if (item.type === 'bag') {
    return 'standing upright, seen straight from the front';
  }
  const hasSleeves = ['top', 'mid', 'outer', 'full'].includes(place);
  const closed = hasSleeves
    ? ', closed as it is made to be closed, sleeves relaxed at the sides'
    : '';
  return `laid flat, front side up, seen straight from above, upright and straight${closed}`;
}

const PATTERN_WORDS: Record<string, string> = {
  stripe: 'stripes',
  check: 'checks',
  print: 'print',
  colourblock: 'colour blocks',
};
const patternRule = (pattern: Item['pattern'] | undefined) =>
  pattern && pattern !== 'plain'
    ? ` Keep the ${PATTERN_WORDS[pattern]} exactly: same colours, same size, same places.`
    : '';

const partList = (parts: string[] = []) =>
  parts.length ? ` It has: ${parts.map(part => plainText(part, 80)).join('; ')}.` : '';

const earlierMistakes = (wrong: string[] = []) =>
  wrong.length
    ? `\nAn earlier try got this wrong, so take special care of it: ${wrong.map(mistake => plainText(mistake, 120)).join('; ')}.`
    : '';

export const PartsAnswer = z.object({ parts: z.array(z.string().max(80)).max(16) });
export const partsPrompt = (name: string) =>
  `These pictures from a shop show one garment, "${name}", worn by somebody or from close by. List every part a picture of the front of the garment alone must have, one short phrase each, with counts and places: collar, hood or neckline, closure, buttons, pockets, cuffs, hem, quilting, seams that show, pattern, logo, print, visible words. Only what belongs to this garment, nothing of the person or of other clothes.`;

export const Judgement = z.object({
  person: z.boolean(),
  others: z.boolean(),
  parts: z
    .array(
      z.object({
        part: z.string().max(60),
        same: z.boolean(),
        note: z.string().max(140).nullable(),
      }),
    )
    .max(20),
  overall: z.enum(['same', 'close', 'different']),
});
export function judgePrompt(name: string, shopPictures: number, parts: string[]) {
  const shown = shopPictures === 1 ? 'picture is' : `${shopPictures} pictures are`;
  const alsoThese = parts.length ? `, also each of these: ${parts.join('; ')}` : '';
  return `The first ${shown} from a shop and show one garment, "${name}", worn by somebody or from close by. The last picture is computer-made and should show that very same garment alone, laid flat. person: any part of a person can be seen in the last picture. others: another piece of clothing can be seen in it. Then compare the garment part by part${alsoThese}. Creases, light, and how open or closed it is may differ, and so may parts that no shop picture shows. For each part say whether it is the same; if not, say in at most 12 plain words what differs. overall: "same" if nobody would notice a difference, "close" for one small difference, "different" otherwise.`;
}
