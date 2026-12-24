// Is the made picture still the same garment? A model that sees both decides. Without one, the measurements in fidelity.ts have to do,
// and they expect a photo as neat as the made picture: a heap on a desk fails them however good the picture is.
import { z } from 'zod';
import { ask, hasAI } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { type Check, compare, type Known, type Verdict } from './fidelity.ts';

const Comparison = z.object({
  differences: z
    .array(z.object({ what: z.string().max(140), weight: z.enum(['small', 'big']) }))
    .max(20),
  overall: z.enum(['same', 'close', 'different']),
});
type Comparison = z.infer<typeof Comparison>;

const SCORE = { same: 1, close: 0.8, different: 0.3 };
const WITH_A_BIG_DIFFERENCE = 0.5;

const QUESTION = `Picture 1 is a real garment, cut out of a photo taken at home. Hard shadows, the colour of a lamp, creases, a hanger and leftover pieces of the background belong to the photo, not to the garment. Picture 2 is computer-made and should show the very same garment, laid out neatly.
Compare part by part: pattern, print, logo, every visible word, number of buttons, pockets, collar, closure, cuffs, hem, trims, cloth, cut and proportions, colour. How it is laid out, creases and light may differ, and so may what picture 1 does not show.
Name only real differences of the garment, one each, in at most 12 plain words, with their weight. overall: "same" if its owner would notice nothing, "close" for one or two small differences, "different" otherwise.`;

export interface Judgement extends Verdict {
  /** What a next version should do better. Empty when nobody could look. */
  mistakes: string[];
}

function judgementFrom({ differences, overall }: Comparison): Judgement {
  const hasBigDifference = differences.some(difference => difference.weight === 'big');
  const score = hasBigDifference ? Math.min(SCORE[overall], WITH_A_BIG_DIFFERENCE) : SCORE[overall];
  const mistakes = differences.map(difference => difference.what.replace(/[.\s]+$/, ''));
  const check: Check = {
    name: 'Same garment',
    ok: overall === 'same' && !mistakes.length,
    note: mistakes.length ? `${mistakes.slice(0, 3).join('. ')}.` : 'Every part matches.',
  };
  return { score, checks: [check], mistakes };
}

export async function judgeSameGarment(
  dresser: Dresser,
  real: Buffer,
  made: Buffer,
  known: Known,
): Promise<Judgement> {
  if (hasAI()) {
    try {
      const comparison = await ask(dresser, {
        what: 'judge',
        images: [real, made],
        schema: Comparison,
        text: QUESTION,
      });
      return judgementFrom(comparison);
    } catch (error) {
      dresser.log.warn({ err: String((error as Error)?.message) }, 'no second look at a picture');
    }
  }
  return { ...(await compare(real, made, known)), mistakes: [] };
}
