// What to say about an outfit: why it suits somebody, and how to wear it.
import { judge } from '../stylist/judge.ts';
import type { Item } from '../types.ts';
import { type Ctx, styleWanted } from './context.ts';
import { type Outfit, pieces, upper } from './outfit.ts';
import { isWideLeg } from './score.ts';

/** What this outfit does for the person: the strongest thing the stylist has to say about one of its pieces. A colour counts only next to the face. */
export const forYou = (outfit: Outfit, { person }: Ctx): string | undefined =>
  person &&
  pieces(outfit)
    .flatMap(item =>
      judge(item, person).notes.filter(note => note.k !== 'colour' || item === upper(outfit)),
    )
    .filter(note => note.v >= 0.2 && note.k !== 'habit')
    .sort((one, other) => other.v - one.v)[0]?.text;

function shirtTip(mid: Item | undefined, isDressy: boolean) {
  if (mid && mid.type !== 'blazer') {
    return isDressy
      ? 'Collar inside the jumper, top button open'
      : 'Leave the shirt hem out under the layer';
  }
  return isDressy ? 'Tuck the shirt in, sleeves down' : 'Wear it untucked, sleeves rolled twice';
}
export function styling(outfit: Outfit, context: Ctx): string[] {
  if (context.occ === 'sporty') {
    return [];
  }
  const { mid, top, bottom, shoes } = outfit;
  const tips: string[] = [];
  if (top?.type === 'shirt') {
    tips.push(shirtTip(mid, styleWanted(context).f > 3.2));
  }
  if (mid?.type === 'overshirt') {
    tips.push('Leave the overshirt open');
  }
  if (top?.type === 'roll') {
    tips.push('Tuck the roll neck in for a clean waist');
  }
  if (bottom?.type === 'jeans' && shoes?.type === 'boot') {
    tips.push('Single cuff so the boot shows');
  }
  if (isWideLeg(bottom)) {
    tips.push('Keep the top half close to the body');
  }
  return tips.slice(0, 2);
}
