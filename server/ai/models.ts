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
/** What a model has to be able to do. */
export type Need = Partial<Can>;
export interface Chosen {
  from: TextProvider;
  model: string;
  can: Can;
  /** Only for "other". */
  own?: Own;
}
export const describeModel = (from: TextProvider, model: string): Chosen => ({
  from,
  model,
  can: can(from, model),
  ...(from === 'other' && { own: own('AI')! }),
});

/** Whether nothing that is needed is known to be missing. */
export const canDo = (model: Chosen, need: Need) =>
  (Object.keys(need) as (keyof Can)[]).every(ability => !need[ability] || model.can[ability]);

/** To remember something about one model at one address. */
export const idOf = ({ from, own, model }: Chosen) => `${from} ${own?.url ?? ''} ${model}`;

/** The model for text, or null when this deployment has none. Without a named provider the first key that can do all of what is needed. */
export function chosen(need: Need = {}): Chosen | null {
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
  return available.find(candidate => canDo(candidate, need)) ?? available[0] ?? null;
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
