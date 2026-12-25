// Which service turns speech into words, from the environment alone.
import { BASE, env, keyOf, type Own, own, PROVIDERS, providerNamed, wanted } from './providers.ts';

const DAY = 864e5;
const FIVE_MINUTES = 3e5;

export type VoiceProvider = 'openai' | 'gemini' | 'openrouter' | 'other';
/** Who turns speech into words when nothing is said. */
const USUAL: Partial<Record<VoiceProvider, string>> = {
  openai: 'gpt-transcribe',
  gemini: 'gemini-transcribe-1',
  openrouter: 'nvidia/nemotron-3.5-transcribe',
};
export interface Voice {
  from?: VoiceProvider;
  model?: string;
  own?: Own;
  /** Why it stays off although somebody asked for it. */
  bad?: string;
}

/** VOICE_PROVIDER and VOICE_MODEL, else a key that is there anyway. "other" is the address in AI_BASE_URL, for a speech server at home that speaks like OpenAI. A named provider is the only one used. */
export function voice(): Voice {
  const name = env('VOICE_PROVIDER')?.toLowerCase();
  const model = env('VOICE_MODEL');
  if (name === 'off' || name === 'none') {
    return off();
  }
  if (!name) {
    return voiceOfAnyKey(model);
  }
  const from = providerNamed(name);
  if (from === 'other') {
    return voiceOfOwnServer(model);
  }
  if (from !== 'openai' && from !== 'gemini' && from !== 'openrouter') {
    return off(
      `VOICE_PROVIDER is "${name}", which cannot do this. Use one of: openrouter, openai, gemini, other.`,
    );
  }
  return keyOf(from)
    ? voiceOf(from, model)
    : off(`VOICE_PROVIDER is ${from}, but ${PROVIDERS[from].env} is empty.`);
}

const off = (bad?: string): Voice => (bad ? { bad } : {});

const voiceOf = (from: VoiceProvider, model: string | undefined): Voice => ({
  from,
  model: model ?? USUAL[from],
});
/** The provider for text when it can hear as well, else the first key in order. */
function voiceOfAnyKey(model: string | undefined): Voice {
  const withKey = (['openai', 'gemini', 'openrouter'] as const).filter(provider => keyOf(provider));
  const forText = wanted('AI').from;
  const from = withKey.find(provider => provider === forText) ?? withKey[0];
  return from ? voiceOf(from, model) : off();
}

function voiceOfOwnServer(model: string | undefined): Voice {
  const server = own('AI');
  if (!server) {
    return off('VOICE_PROVIDER is other, but AI_BASE_URL is empty.');
  }
  if (!model) {
    return off('VOICE_MODEL is empty. An address of your own needs the name of a model.');
  }
  return { from: 'other', model, own: server };
}

/* ---------- names to listen for ---------- */
/** How many names a model takes, and the hosts where it does. */
interface Terms {
  most: number;
  at: string[];
}
interface SpeechEndpoint {
  provider_slug?: string;
  output_modalities?: { supported_parameters?: { keyterms?: { max_items?: unknown } } }[];
}
interface SpeechEntry {
  id: string;
  endpoints?: SpeechEndpoint[];
}
let termsList: { until: number; models: Map<string, Terms> } | null = null;

/** Which speech models of OpenRouter take names to listen for, how many, and where they run. Asked once a day, nothing personal. */
export async function termsFor(model: string): Promise<Terms | undefined> {
  if (!termsList || termsList.until < Date.now()) {
    try {
      termsList = { until: Date.now() + DAY, models: await askForTerms() };
    } catch {
      termsList = { until: Date.now() + FIVE_MINUTES, models: termsList?.models ?? new Map() };
    }
  }
  return termsList.models.get(model);
}
/** For tests. */
export const forgetTerms = () => {
  termsList = null;
};

async function askForTerms(): Promise<Map<string, Terms>> {
  const response = await fetch(`${BASE.openrouter()}/audio/transcriptions/models`, {
    signal: AbortSignal.timeout(5_000),
    redirect: 'error',
  });
  const list = response.ok ? ((await response.json()) as { data?: SpeechEntry[] }) : null;
  if (!Array.isArray(list?.data)) {
    throw new Error('no list');
  }
  const models = new Map<string, Terms>();
  for (const entry of list.data) {
    const able = (entry.endpoints ?? []).filter(endpoint => mostTerms(endpoint) > 0);
    if (able.length) {
      models.set(entry.id, {
        most: Math.min(...able.map(mostTerms)),
        at: able.map(endpoint => String(endpoint.provider_slug)),
      });
    }
  }
  return models;
}
const mostTerms = (endpoint: SpeechEndpoint): number => {
  const limits = (endpoint.output_modalities ?? []).map(
    output => Number(output?.supported_parameters?.keyterms?.max_items) || 0,
  );
  return Math.max(0, ...limits);
};
