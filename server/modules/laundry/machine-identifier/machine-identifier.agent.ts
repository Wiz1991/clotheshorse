// Which machine it is, from a photo of its type plate or its front.
import { z } from 'zod';
import { ask } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { CALLED, type Which } from '../machine.ts';

const Plate = z.object({
  brand: z.string().max(60).nullable(),
  model: z.string().max(80).nullable(),
  kg: z.number().nullable(),
  washer: z.boolean(),
});
const rules = (of: Which) =>
  `The photos show a ${CALLED[of]} or its type plate. Give the brand and the exact model number as printed.
- The plate is usually inside the door or on its frame. The model may be called Model, Mod., Type, E-Nr., PNC or Art. No. Take the one a shop would use, such as WX840-T2, not the serial number (S/N, FD).
- kg: the largest load, when it is printed.
- washer: false when this is not a ${of === 'dryer' ? 'tumble dryer' : 'washing machine or washer-dryer'}.
- null for whatever cannot be read. One wrong character finds the wrong manual, so do not guess.`;

/** Brand and model from a photo of the type plate or the front. */
export async function identify(r: Dresser, photos: Buffer[], of: Which = 'machine') {
  const a = await ask(r, {
    what: 'identify-machine',
    job: 'think',
    effort: 'low',
    system: rules(of),
    images: photos,
    text: 'Which machine is this?',
    schema: Plate,
  });
  if (!a.washer && !a.model) {
    throw new Fail(422, 'no_machine', `No ${CALLED[of]} in this photo`);
  }
  if (!a.model) {
    throw new Fail(422, 'no_model', 'No model number in this photo');
  }
  return {
    brand: a.brand ?? '',
    model: a.model,
    ...(a.kg && a.kg > 2 && a.kg < 30 && { kg: a.kg }),
  };
}
