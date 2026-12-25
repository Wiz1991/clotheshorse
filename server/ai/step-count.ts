// How many answers of the model one run may take, so that none goes on for ever.
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import type { Chosen } from './models.ts';

export type StepCount = ReturnType<typeof countSteps>;

export function countSteps(r: Dresser, what: string, model: Chosen, most?: number) {
  const steps = {
    /** Steps that were answered, those that only used tools or corrected something included. */
    finished: 0,
    isOut: () => most !== undefined && steps.finished >= most,
    isLast: () => most !== undefined && steps.finished === most - 1,
    tooMany: () => {
      r.log.warn(
        { what, model: model.model, steps: steps.finished, most },
        'this run reached its own limit',
      );
      return new Fail(
        422,
        'too_much',
        'This is too much to work out in one go. Try it with less, or do it by hand.',
      );
    },
  };
  return steps;
}
