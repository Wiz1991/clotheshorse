// The tool a model changes facts about a garment with.
import { z } from 'zod';
import { OCC } from '../../../../shared/logic.ts';
import { STAIN_NAMES } from '../../../../shared/washing.ts';
import { Fail } from '../../../core/store.ts';
import type { Deed } from '../deeds/deed.ts';
import { comesFrom } from '../memory-tools.ts';
import { make, nil, style, type Turn, text } from '../turn.ts';
import { carryOutFor, SaidPieces } from './said-pieces.ts';

const Request = z.object({
  pieces: SaidPieces,
  only_at_home: nil(z.boolean()).describe(
    'Ruined, stained for good or worn out: from now on only for at home. False takes that back',
  ),
  stain: nil(z.enum([...STAIN_NAMES, 'none'])).describe(
    'What made a new stain that has to come out in the wash. none: it is gone. The Laundry page then says how to treat it',
  ),
  fits_now: nil(z.enum(['good', 'snug', 'small', 'loose', 'big'])),
  name: nil(text(120)),
  size: nil(text(40)),
  note: nil(text(300)),
  add_tag: nil(text(40)),
  remove_tag: nil(text(40)),
  look: nil(text(300)).describe(
    'One plain sentence on what it looks like, only when the person describes it',
  ),
  style: nil(style).describe('Only when the person says what style it belongs to'),
  they_call_it: nil(text(60)).describe(
    'Their own name for this one garment, in their words: "my Berlin shirt". Only when they say in their last message that they call it so',
  ),
  no_longer_called: nil(text(60)),
});
type Request = z.output<typeof Request>;

export const changeClothesTool = (turn: Turn) =>
  make(turn, 'Change what is known about a garment. Give only what changes.', Request, request => {
    if (request.they_call_it && request.pieces.length > 1) {
      throw new Fail(400, 'invalid', 'A name of their own belongs to one garment.');
    }
    if (request.they_call_it && !comesFrom(turn.message, request.they_call_it)) {
      throw new Fail(400, 'not_said', 'The person did not call it that in their last message.');
    }
    const changes = changesIn(request);
    if (!Object.keys(changes).length) {
      throw new Fail(400, 'invalid', 'Nothing to change was given.');
    }
    return carryOutFor(turn, { do: 'set', ...changes }, request.pieces);
  });

/** Only what was given: a field that is there changes the garment. */
const changesIn = (request: Request): Omit<Extract<Deed, { do: 'set' }>, 'do'> => ({
  ...(request.only_at_home != null && { home: request.only_at_home }),
  ...(request.stain && { stain: request.stain }),
  ...(request.fits_now && { fits: request.fits_now }),
  ...(request.name && { name: request.name }),
  ...(request.size && { size: request.size }),
  ...(request.note && { note: request.note }),
  ...(request.add_tag && { tag: request.add_tag }),
  ...(request.remove_tag && { untag: request.remove_tag }),
  ...(request.look && { look: request.look }),
  ...(request.style && { style: OCC[request.style].label }),
  ...(request.they_call_it && { call: request.they_call_it }),
  ...(request.no_longer_called && { uncall: request.no_longer_called }),
});
