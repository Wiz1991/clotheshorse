// Reads a care label from photos of its pages. The built-in reader and, where the deployment has one, a model look at it side by side.
import { defineAgent, hasAI } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { LABEL_PROMPT } from './care-label.prompt.ts';
import { type LabelAnswer, labelAnswer } from './care-label.schema.ts';
import { ocrLabel } from './label-ocr.ts';
import type { LabelFacts } from './label-text.ts';
import { type LabelRead, merge } from './merge-readings.ts';

const labelReader = defineAgent({
  name: 'label',
  job: 'label',
  // the whole question goes with the pictures: that is how the models were compared
  instructions: '',
  prompt: (pages: Buffer[]) => ({ text: LABEL_PROMPT, images: pages }),
  output: labelAnswer,
  // with little thinking it missed the line under the tub and the dots in the iron once in four tries
  effort: 'medium',
  limits: { usd: 0.5, steps: 2 },
});

export async function readLabel(dresser: Dresser, pages: Buffer[]): Promise<LabelRead> {
  const asking = askModel(dresser, pages);
  const [printed, asked] = await Promise.all([
    Promise.race([readWithoutModel(dresser, pages), enoughWaiting(asking)]),
    asking,
  ]);
  const label = merge(printed, asked.answer);
  return asked.problem ? { ...label, notes: [...label.notes, asked.problem] } : label;
}

/** The built-in reader takes half a minute over a hard photo. Once the model has an answer, it gets a few more seconds to confirm it. */
const PATIENCE = 6000;
async function enoughWaiting(asking: ReturnType<typeof askModel>): Promise<null> {
  const { answer } = await asking;
  return answer
    ? new Promise(resolve => setTimeout(resolve, PATIENCE, null).unref())
    : new Promise(() => {});
}

/** The page with the fibres is the one to compare with. */
async function readWithoutModel(dresser: Dresser, pages: Buffer[]): Promise<LabelFacts | null> {
  const readings = await Promise.all(
    pages.map(page =>
      ocrLabel(page).catch(error => {
        dresser.log.error({ err: String(error?.message ?? error) }, 'label reader failed');
        return null;
      }),
    ),
  );
  const found = readings.filter(reading => !!reading);
  return found.find(reading => reading.parts[0]?.whole) ?? found[0] ?? null;
}

async function askModel(
  dresser: Dresser,
  pages: Buffer[],
): Promise<{ answer: LabelAnswer | null; problem?: string }> {
  if (!hasAI()) {
    return { answer: null };
  }
  try {
    return { answer: await labelReader.run(dresser, pages) };
  } catch (error) {
    if (!(error instanceof Fail)) {
      throw error;
    }
    return { answer: null, ...(error.code !== 'unreadable' && { problem: error.message }) };
  }
}
