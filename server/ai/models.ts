// Which model answers which question, and what each can do.
import { googleModelCapabilities } from '@ai-sdk/google';
import { openaiModelCapabilities } from '@ai-sdk/openai';
import { access, env, keyOf, own, SERVICES, type Service, wanted, withKey } from './services.ts';

/** What a model can do. Only what is known to be missing is ruled out, so that a model of tomorrow is tried. */
export interface Can {
  /** Pictures as input. */
  images: boolean;
  pdf: boolean;
  web: boolean;
  /** Keeps to a JSON schema by itself. */
  schema: boolean;
}
export type Need = Partial<Can>;
export interface Chosen {
  from: Service;
  model: string;
  can: Can;
}

/** The kinds of work: 'label' reads a care label, 'look' says what a picture shows, 'find' picks facts out of a page or a mail, 'search' looks for something in shops on the web, 'words' translates short names, 'think' weighs and plans. */
export type Job = 'label' | 'look' | 'find' | 'search' | 'words' | 'think';

const LITE = 'gemini-3.5-flash-lite';
/** Smaller models for the jobs they do as well. What is not here goes to the usual model. */
const SMALLER: Partial<Record<Service, Partial<Record<Job, string>>>> = {
  openrouter: {
    label: 'anthropic/claude-haiku-5.5',
    words: 'anthropic/claude-haiku-5.5',
    look: `google/${LITE}`,
    find: `google/${LITE}`,
    search: `google/${LITE}`,
  },
  anthropic: { label: 'claude-haiku-5-5', words: 'claude-haiku-5-5' },
  gemini: { look: LITE, find: LITE, search: LITE, words: LITE },
};
/** Who is asked first when AI_PROVIDER names several. On 24 Dec 2026 Gemini found nine offers in shops where Claude Haiku found two; the web search of Anthropic itself has not been compared yet. */
const FIRST: Partial<Record<Job, Service>> = { search: 'openrouter' };

/** The models for one question, best first. There are several only when AI_PROVIDER names them: the next one is asked when an account turns this deployment down. A model named in AI_MODEL answers everything. */
export function choices(need: Need = {}, job?: Job): Chosen[] {
  const { named, bad } = wanted();
  if (bad) {
    return [];
  }
  const isNamed = named.length > 0;
  const kind = named[0]?.model ? undefined : job;
  const candidates = (isNamed ? named : withKey().map(from => ({ from, model: undefined }))).map(
    ({ from, model: own }) => {
      const model = own ?? (kind && SMALLER[from]?.[kind]) ?? SERVICES[from].text!;
      return { from, model, can: can(from, model, !!own) };
    },
  );
  const first = kind && FIRST[kind];
  const rank = (one: Chosen) =>
    (canDo(one, need) ? 0 : 4) +
    (isNamed && isTurnedDown(one.from) ? 2 : 0) +
    (isNamed && first && one.from !== first ? 1 : 0);
  // where nobody is named only one answers: no text goes to a service nobody chose
  return candidates.sort((a, b) => rank(a) - rank(b)).slice(0, isNamed ? undefined : 1);
}

/** Whether nothing that is needed is known to be missing. */
export const canDo = ({ can }: Chosen, need: Need) =>
  (Object.keys(need) as (keyof Can)[]).every(ability => !need[ability] || can[ability]);
/** To remember something about one model at one address. */
export const idOf = ({ from, model }: Chosen) => `${from} ${own()?.url ?? ''} ${model}`;

/* ---------- accounts that turned this deployment down ---------- */
const HALF_AN_HOUR = 18e5;
const until = new Map<string, number>();
/** Another key is another account. */
const accountOf = (from: Service) => `${from} ${keyOf(from) ?? ''}`;
const isTurnedDown = (from: Service) => (until.get(accountOf(from)) ?? 0) > Date.now();
/** No credit left, a limit of the account, a wrong key: for a while the others are asked first, so that not every question starts with a refusal. */
export const rememberTurnedDown = (from: Service) =>
  until.set(accountOf(from), Date.now() + HALF_AN_HOUR);

/* ---------- what a model can do ---------- */
const EVERYTHING: Can = { images: true, pdf: true, web: true, schema: true };
const NOTHING: Can = { images: false, pdf: false, web: false, schema: false };

function can(from: Service, model: string, isNamed: boolean): Can {
  if (from === 'other') {
    // there is no way to ask a server of one's own, so pictures are tried and a refusal is put into words
    return { images: true, pdf: false, web: false, schema: true };
  }
  if (!isNamed) {
    return EVERYTHING;
  }
  if (from === 'openrouter') {
    // an ending such as ":free" is a way to run the model, not another model
    return routerList.models.get(model.replace(/:\w+$/, '')) ?? { ...EVERYTHING, pdf: false };
  }
  if (from === 'openai') {
    const known = openaiModelCapabilities(model)?.endpoints.responses?.capabilities;
    const isOld = /^(gpt-3|o1-mini|o3-mini|gpt-4$|gpt-4-)/.test(model);
    return !known && isOld
      ? NOTHING
      : fromPackage(known, known?.tools?.usage !== false && !/4\.1-nano/.test(model));
  }
  if (from === 'gemini') {
    const known = googleModelCapabilities(model)?.endpoints.generateContent?.capabilities;
    return fromPackage(known, known?.tools?.googleSearch !== false);
  }
  return EVERYTHING;
}
type Known = { inputs?: { image?: unknown }; objectGeneration?: unknown } | undefined;
function fromPackage(known: Known, web: boolean): Can {
  const images = known?.inputs?.image !== false;
  return { images, pdf: images, web, schema: known?.objectGeneration !== false };
}

/** What OpenRouter says about its models. Nothing personal, so it is kept for everybody. */
const routerList = { until: 0, models: new Map<string, Can>() };
interface RouterEntry {
  id: string;
  architecture?: { input_modalities?: string[] };
  supported_parameters?: string[];
}
/** Before a question: what is not known about a model of OpenRouter that AI_MODEL names. */
export async function learnRouterModels() {
  const isNeeded = env('AI_MODEL') && wanted().named[0]?.from === 'openrouter';
  if (!isNeeded || routerList.until > Date.now()) {
    return;
  }
  try {
    const response = await fetch(`${access('openrouter').baseURL}/models`, {
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    });
    const { data } = (await response.json()) as { data: RouterEntry[] };
    routerList.models = new Map(data.map(entry => [entry.id, routerCan(entry)]));
    routerList.until = Date.now() + 864e5;
  } catch {
    routerList.until = Date.now() + 3e5;
  }
}
function routerCan({ architecture, supported_parameters: settings = [] }: RouterEntry): Can {
  const inputs = architecture?.input_modalities ?? ['text'];
  return {
    images: inputs.includes('image'),
    pdf: inputs.includes('file'),
    web: settings.includes('tools'),
    schema: settings.includes('structured_outputs'),
  };
}
