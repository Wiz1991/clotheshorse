// Which service turns speech into words, from the environment alone.
import { env, keyOf, type Own, own, PROVIDERS, providerNamed, wanted } from './providers.ts';

export type VoiceProvider = 'openai' | 'gemini' | 'openrouter' | 'other';
/** Who turns speech into words when nothing is said. */
const USUAL: Record<Exclude<VoiceProvider, 'other'>, string> = {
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
    return {};
  }
  if (!name) {
    const from = anyKey();
    return from ? { from, model: model ?? USUAL[from] } : {};
  }
  const from = providerNamed(name);
  if (from === 'other') {
    return voiceOfOwnServer(model);
  }
  if (from !== 'openai' && from !== 'gemini' && from !== 'openrouter') {
    return {
      bad: `VOICE_PROVIDER is "${name}", which cannot do this. Use one of: openrouter, openai, gemini, other.`,
    };
  }
  return keyOf(from)
    ? { from, model: model ?? USUAL[from] }
    : { bad: `VOICE_PROVIDER is ${from}, but ${PROVIDERS[from].env} is empty.` };
}

/** The provider for text when it can hear as well, else the first key in order. */
function anyKey() {
  const withKey = (['openai', 'gemini', 'openrouter'] as const).filter(provider => keyOf(provider));
  const forText = wanted().from;
  return withKey.find(provider => provider === forText) ?? withKey[0];
}

function voiceOfOwnServer(model: string | undefined): Voice {
  const server = own();
  if (!server) {
    return { bad: 'VOICE_PROVIDER is other, but AI_BASE_URL is empty.' };
  }
  return model
    ? { from: 'other', model, own: server }
    : { bad: 'VOICE_MODEL is empty. An address of your own needs the name of a model.' };
}
