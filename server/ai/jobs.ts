// Which model does which kind of work. A smaller model of the same service answers some questions as well as the usual one.
import { type Chosen, canDo, chosen, describeModel, type Need } from './models.ts';
import { type TextProvider, wanted } from './providers.ts';

/** 'label' reads a care label, 'look' says what a picture shows, 'find' picks facts out of a page or a mail, 'search' looks for something in shops on the web, 'think' weighs and plans. */
export type Job = 'label' | 'look' | 'find' | 'search' | 'think';

/** The kind of work of questions that are asked without defineAgent(), by their `what`. finds:style follows the others of finds untested. */
const JOBS: Record<string, Job> = {
  label: 'label',
  look: 'look',
  find: 'find',
  'link:search': 'search',
  'finds:style': 'look',
  'finds:search': 'search',
  'finds:compare': 'look',
};
export const jobOf = (what: string): Job | undefined => JOBS[what];

/** Each was compared on a real garment on 24 Dec 2026, and the cheapest one without a mistake was taken. What is not here goes to the usual model. */
const SMALLER: Partial<Record<TextProvider, Partial<Record<Job, string>>>> = {
  openrouter: {
    label: 'anthropic/claude-haiku-5.5',
    look: 'google/gemini-3.5-flash-lite',
    find: 'google/gemini-3.5-flash-lite',
    search: 'google/gemini-3.5-flash-lite',
  },
  anthropic: { label: 'claude-haiku-5-5' },
  gemini: {
    look: 'gemini-3.5-flash-lite',
    find: 'gemini-3.5-flash-lite',
    search: 'gemini-3.5-flash-lite',
  },
};

/** The model for one question. A model that is named in AI_MODEL answers everything. */
export function chosenFor(job: Job | undefined, need: Need = {}): Chosen | null {
  const usual = chosen(need);
  const name = usual && job && SMALLER[usual.from]?.[job];
  if (!name || wanted('AI').model) {
    return usual;
  }
  const smaller = describeModel(usual.from, name);
  // the usual one stays when only it can do what is needed
  return canDo(smaller, need) ? smaller : usual;
}
