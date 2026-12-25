// Which model does which kind of work. A smaller model of the same service answers some questions as well as the usual one.
import { type Chosen, canDo, choices, describeModel, type Need } from './models.ts';
import { type TextProvider, wanted } from './providers.ts';

/** 'label' reads a care label, 'look' says what a picture shows, 'find' picks facts out of a page or a mail, 'search' looks for something in shops on the web, 'words' translates short names, 'think' weighs and plans. */
export type Job = 'label' | 'look' | 'find' | 'search' | 'words' | 'think';

/** The kind of work of questions that are asked without defineAgent(), by their `what`. finds:style follows the others of finds untested. */
const JOBS: Record<string, Job> = {
  'finds:style': 'look',
  'finds:search': 'search',
  'finds:compare': 'look',
};
export const jobOf = (what: string): Job | undefined => JOBS[what];

/** Each was compared on a real garment on 24 Dec 2026, and the cheapest one without a mistake was taken; 'words' was not compared. What is not here goes to the usual model. */
const SMALLER: Partial<Record<TextProvider, Partial<Record<Job, string>>>> = {
  openrouter: {
    label: 'anthropic/claude-haiku-5.5',
    look: 'google/gemini-3.5-flash-lite',
    find: 'google/gemini-3.5-flash-lite',
    search: 'google/gemini-3.5-flash-lite',
    words: 'anthropic/claude-haiku-5.5',
  },
  anthropic: { label: 'claude-haiku-5-5', words: 'claude-haiku-5-5' },
  gemini: {
    look: 'gemini-3.5-flash-lite',
    find: 'gemini-3.5-flash-lite',
    search: 'gemini-3.5-flash-lite',
    words: 'gemini-3.5-flash-lite',
  },
};

/** Who is asked first when AI_PROVIDER names several. On 24 Dec 2026 Gemini found nine offers in shops where Claude Haiku found two; the web search of Anthropic itself has not been compared yet. */
const FIRST: Partial<Record<Job, TextProvider>> = { search: 'openrouter' };

/** The models for one question, best first. A model that is named in AI_MODEL answers everything. */
export function choicesFor(job: Job | undefined, need: Need = {}): Chosen[] {
  if (!job || wanted('AI').model) {
    return choices(need);
  }
  return choices(need, FIRST[job]).map(usual => {
    const name = SMALLER[usual.from]?.[job];
    const smaller = name && describeModel(usual.from, name);
    // the usual one stays when only it can do what is needed
    return smaller && canDo(smaller, need) ? smaller : usual;
  });
}
export const chosenFor = (job: Job | undefined, need: Need = {}): Chosen | null =>
  choicesFor(job, need)[0] ?? null;
