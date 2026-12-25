// The AI services there are, and which of them the environment of this deployment asks for. Nobody chooses or sees one in the app.
import { isIP } from 'node:net';
import { isPublic } from '../core/network-address.ts';

export type ProviderId = 'anthropic' | 'openai' | 'gemini' | 'openrouter' | 'other';
export type TextProvider = ProviderId;

export interface Provider {
  name: string;
  /** The variable that turns it on. */
  env: string;
  /** The model that reads and thinks when AI_MODEL is empty. */
  text?: string;
}
export const PROVIDERS: Record<ProviderId, Provider> = {
  anthropic: { name: 'Anthropic', env: 'ANTHROPIC_API_KEY', text: 'claude-sonnet-5-6' },
  openai: { name: 'OpenAI', env: 'OPENAI_API_KEY', text: 'gpt-6.2-sol' },
  gemini: { name: 'Google', env: 'GEMINI_API_KEY', text: 'gemini-helium' },
  openrouter: {
    name: 'OpenRouter',
    env: 'OPENROUTER_API_KEY',
    text: 'anthropic/claude-sonnet-5.6',
  },
  other: { name: 'the address in AI_BASE_URL', env: 'AI_BASE_URL' },
};
/** The order when none is named: those that return the real address of every search result go first, Google hands out links that only lead there. */
export const TEXT: TextProvider[] = ['anthropic', 'openai', 'gemini', 'openrouter', 'other'];

export const env = (name: string) => process.env[name]?.trim() || undefined;
export const keyOf = (provider: ProviderId) =>
  provider === 'other' ? undefined : env(PROVIDERS[provider].env);

/* ---------- addresses ---------- */
const baseAddress = (variable: string, usual: string, version: string) => {
  const address = (process.env[variable] || usual).replace(/\/+$/, '');
  const hasVersion = /\/v\d+\w*$/.test(address);
  return hasVersion ? address : address + version;
};
/** Where each one answers. The variables are for tests. */
export const BASE = {
  anthropic: () => baseAddress('ANTHROPIC_BASE_URL', 'https://api.anthropic.com', '/v1'),
  openai: () => baseAddress('OPENAI_BASE_URL', 'https://api.openai.com', '/v1'),
  gemini: () =>
    baseAddress('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com', '/v1beta'),
  openrouter: () => baseAddress('OPENROUTER_BASE_URL', 'https://openrouter.ai/api', '/v1'),
};

/** Any address that speaks like OpenAI. */
export interface Own {
  url: string;
  key?: string;
}
export function own(): Own | null {
  const address = env('AI_BASE_URL');
  const key = env('AI_API_KEY');
  if (!address) {
    return null;
  }
  try {
    const url = new URL(address);
    if (!/^https?:$/.test(url.protocol)) {
      return null;
    }
    if (url.pathname === '/') {
      url.pathname = '/v1';
    }
    return { url: url.href.replace(/\/+$/, ''), ...(key && { key }) };
  } catch {
    return null;
  }
}
/** On this machine or in the home network: nobody sends a bill for that. */
export const atHome = (url: string) => {
  const host = new URL(url).hostname.replace(/^\[|\]$/g, '');
  if (isIP(host)) {
    return !isPublic(host);
  }
  return !host.includes('.') || /\.(localhost|local|internal|lan|home|arpa)$/i.test(host);
};

/* ---------- what the environment asks for ---------- */
const ALIAS: Record<string, ProviderId> = {
  claude: 'anthropic',
  chatgpt: 'openai',
  google: 'gemini',
};
/** The provider somebody wrote down. It may be one that does not exist. */
export const providerNamed = (name: string) => ALIAS[name] ?? (name as ProviderId);

export interface Wanted {
  from?: ProviderId;
  model?: string;
  /** Who else may answer, in this order. */
  others?: TextProvider[];
  /** Why this part stays off. */
  bad?: string;
  /** Worth a word, but it works. */
  hint?: string;
}
/** AI_PROVIDER and AI_MODEL. What is named is all that is used, so that nothing goes to a service nobody chose. AI_PROVIDER may name several, separated by commas. */
export function wanted(): Wanted {
  const name = env('AI_PROVIDER')?.toLowerCase();
  const model = env('AI_MODEL');
  if (name?.includes(',')) {
    return wantedOfSeveral(name.split(','), model);
  }
  // an address of one's own is enough to say that it is meant
  const from = name ? providerNamed(name) : env('AI_BASE_URL') && 'other';
  if (!from) {
    return model
      ? { hint: 'AI_MODEL is ignored, because AI_PROVIDER does not say whose model it is.' }
      : {};
  }
  const bad = whyNot(name, from, model);
  return bad ? { bad } : { from, model };
}

/** One that cannot be used is left out, with a word in the log. AI_MODEL is a model of the first one named. */
function wantedOfSeveral(list: string[], model: string | undefined): Wanted {
  const names = [...new Set(list.map(name => name.trim()).filter(Boolean))];
  const named = names.map((name, index) => {
    const from = providerNamed(name) as TextProvider;
    const itsModel = index === 0 ? model : undefined;
    return { from, model: itsModel, bad: whyNot(name, from, itsModel) };
  });
  const [first, ...others] = named.filter(({ bad }) => !bad);
  const problems = named.flatMap(({ bad }) => bad ?? []).join(' ');
  if (!first) {
    return { bad: problems || 'AI_PROVIDER names no service.' };
  }
  return {
    from: first.from,
    model: first.model,
    others: others.map(({ from }) => from),
    ...(problems && { hint: `${problems} The others in AI_PROVIDER are used.` }),
  };
}

function whyNot(
  name: string | undefined,
  from: ProviderId,
  model: string | undefined,
): string | undefined {
  if (!(from in PROVIDERS)) {
    return `AI_PROVIDER is "${name}", which is unknown. Use one of: ${TEXT.join(', ')}.`;
  }
  if (from !== 'other') {
    return keyOf(from) ? undefined : `AI_PROVIDER is ${from}, but ${PROVIDERS[from].env} is empty.`;
  }
  if (!own()) {
    const state = env('AI_BASE_URL') ? 'not a web address' : 'empty';
    return `AI_BASE_URL is ${state}, but AI_PROVIDER is other.`;
  }
  return model ? undefined : 'AI_MODEL is empty. An address of your own needs the name of a model.';
}
