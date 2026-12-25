// Reads a care label from photos of its pages.
import { defineAgent, hasAI } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { LABEL_PROMPT } from './care-label.prompt.ts';
import { labelAnswer } from './care-label.schema.ts';
import { checkLabel, type LabelRead, NOTHING_READ } from './check-label.ts';

const labelReader = defineAgent({
  name: 'label',
  job: 'label',
  // the whole question goes with the pictures: that is how the models were compared
  instructions: '',
  prompt: (pages: Buffer[]) => ({ text: LABEL_PROMPT, images: pages }),
  output: labelAnswer,
  // with little thinking it missed the line under the tub and the dots in the iron once in four tries
  effort: 'medium',
  mostSteps: 2,
});

export async function readLabel(dresser: Dresser, pages: Buffer[]): Promise<LabelRead> {
  if (!hasAI()) {
    return NOTHING_READ;
  }
  try {
    return checkLabel(await labelReader.run(dresser, pages));
  } catch (error) {
    if (!(error instanceof Fail)) {
      throw error;
    }
    return error.code === 'unreadable' ? NOTHING_READ : { ...NOTHING_READ, notes: [error.message] };
  }
}
