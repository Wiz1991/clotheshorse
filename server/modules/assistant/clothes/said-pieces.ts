// What the tools about clothes share: how a model names garments, and what it hears about what was done with them.

import { z } from 'zod';
import { NOT_KEPT } from '../../../../shared/logic.ts';
import { listOf } from '../../../../shared/words.ts';
import type { Piece } from '../deeds/choose-garment.ts';
import type { Deed } from '../deeds/deed.ts';
import { type Outcome, propose } from '../deeds.ts';
import { nil, type Turn, text } from '../turn.ts';

export const SaidPieces = z
  .array(
    z.object({
      words: text(120).describe(
        'Exactly what the person called it: "the green shirt". "it" when they mean the garment being talked about',
      ),
      ids: nil(z.array(text(60)).max(6)).describe(
        'Every garment it could be, best first. One id only when no other fits',
      ),
    }),
  )
  .min(1)
  .max(12);
export type SaidPieces = z.output<typeof SaidPieces>;
export const toPieces = (said: SaidPieces): Piece[] =>
  said.map(({ words, ids }) => ({ words, ids: ids ?? undefined }));

const whichOne = (candidates: number) => (candidates > 1 ? 'Which one?' : 'This one?');
/** For socks and underwear, whatever was to be done with them. */
export const UNKEPT = { not_done: `${NOT_KEPT} Say only that.` };

/** What a model hears about a deed. It never learns that something was done before it was. */
export function tellOutcome(turn: Turn, outcome: Outcome) {
  if ('unkept' in outcome) {
    return UNKEPT;
  }
  if ('did' in outcome) {
    return {
      done: outcome.did,
      garments: outcome.items.map(item => item.name),
      can_be_undone: true,
    };
  }
  if ('asked' in outcome) {
    const { asked } = outcome;
    if (turn.spoken) {
      return {
        not_done_yet:
          'They do not see the pictures. Ask which one, and name each in this order, with only what tells them apart. When they have answered use answer_which_one.',
        garments: asked.map(({ id, name, colour, brand }) => ({ id, name, colour, brand })),
      };
    }
    return {
      not_done_yet: `The app shows what could be meant as pictures and does it when the person taps one. Answer only: ${whichOne(asked.length)}`,
    };
  }
  const words = outcome.missing.map(missing => `"${missing.slice(0, 60)}"`);
  return { not_done: `Nothing in the wardrobe fits ${listOf(words)}.` };
}

export function carryOutFor(turn: Turn, deed: Deed, said: SaidPieces) {
  turn.step(deed.do === 'wear' ? 'Checking the wardrobe' : 'Looking for it');
  return tellOutcome(turn, propose(turn, deed, toPieces(said)));
}
