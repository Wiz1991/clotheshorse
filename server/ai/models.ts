// Which AI service does what, from the environment of this deployment alone: nobody chooses or sees one in the app. language.ts asks the questions, picture-models.ts orders the pictures.
import {
  keyOf,
  type Own,
  own,
  PROVIDERS,
  type ProviderId,
  TEXT,
  type TextProvider,
  wanted,
} from './providers.ts';
import { type Can, can, learn } from './text-models.ts';

export * from './providers.ts';
export * from './text-models.ts';
export * from './voice-models.ts';

/* ---------- who reads and thinks ---------- */
export interface Chosen {
  from: TextProvider;
  model: string;
  can: Can;
  /** Only for "other". */
  own?: Own;
}
const describeModel = (from: TextProvider, model: string): Chosen => ({
  from,
  model,
  can: can(from, model),
  ...(from === 'other' && { own: own('AI')! }),
});

/** To remember something about one model at one address. */
export const idOf = ({ from, own, model }: Chosen) => `${from} ${own?.url ?? ''} ${model}`;

/** The model for text, or null when this deployment has none. Without a named provider the first key that can do all of what is needed. */
export function chosen(need: Partial<Can> = {}): Chosen | null {
  const { bad, from, model } = wanted('AI');
  if (bad) {
    return null;
  }
  if (from) {
    return describeModel(from as TextProvider, model ?? PROVIDERS[from].text!);
  }
  const available = TEXT.filter(provider => keyOf(provider)).map(provider =>
    describeModel(provider, PROVIDERS[provider].text!),
  );
  const needed = (Object.keys(need) as (keyof Can)[]).filter(ability => need[ability]);
  return (
    available.find(candidate => needed.every(ability => candidate.can[ability])) ??
    available[0] ??
    null
  );
}

/** Questions that a small model of the same service answers as well as the big one, by their `what`. Each was compared on a real garment on 24 Dec 2026; the cheapest one without a mistake was taken. For finds the search and the comparison were tried with a small wardrobe, and finds:style follows them untested. */
const SMALLER: Partial<Record<TextProvider, Record<string, string>>> = {
  openrouter: {
    label: 'anthropic/claude-haiku-5.5',
    look: 'google/gemini-3.5-flash-lite',
    find: 'google/gemini-3.5-flash-lite',
    'link:search': 'google/gemini-3.5-flash-lite',
    'finds:style': 'google/gemini-3.5-flash-lite',
    'finds:search': 'google/gemini-3.5-flash-lite',
    'finds:compare': 'google/gemini-3.5-flash-lite',
  },
  anthropic: { label: 'claude-haiku-5-5' },
  gemini: {
    look: 'gemini-3.5-flash-lite',
    find: 'gemini-3.5-flash-lite',
    'link:search': 'gemini-3.5-flash-lite',
    'finds:style': 'gemini-3.5-flash-lite',
    'finds:search': 'gemini-3.5-flash-lite',
    'finds:compare': 'gemini-3.5-flash-lite',
  },
};
/** The model for one question. A model that is named in AI_MODEL answers everything. */
export function chosenFor(what: string, need: Partial<Can> = {}): Chosen | null {
  const usual = chosen(need);
  const smaller = usual && SMALLER[usual.from]?.[what];
  return smaller && !wanted('AI').model ? describeModel(usual.from, smaller) : usual;
}

/** Before a question: what the services with a key say about their models. */
export async function learnTextModels() {
  for (const provider of TEXT) {
    if (keyOf(provider)) {
      await learn(provider);
    }
  }
}

/* ---------- names of picture models in orders: "provider:model" ---------- */
export const split = (id: string): { from: ProviderId; model: string } | null => {
  const colon = id.indexOf(':');
  const from = id.slice(0, colon) as ProviderId;
  const model = id.slice(colon + 1);
  return colon > 0 && from in PROVIDERS && model ? { from, model } : null;
};
/** Orders from before there were several services hold bare names. */
export const modern = (id: string) => {
  if (split(id)) {
    return id;
  }
  if (id.startsWith('gemini-')) {
    return `gemini:${id}`;
  }
  if (id.startsWith('fashn/')) {
    return `fashn:${id.slice('fashn/'.length)}`;
  }
  return `fal:${id}`;
};
