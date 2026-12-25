// The AI services there are, and which of them the environment of this deployment asks for. Nobody chooses or sees one in the app.

export type Service = 'anthropic' | 'openai' | 'gemini' | 'openrouter' | 'other';

interface Facts {
  name: string;
  /** The variable that turns it on. */
  env: string;
  address?: string;
  /** The model that reads and thinks when AI_MODEL is empty. */
  text?: string;
  /** The model that turns speech into words when VOICE_MODEL is empty. */
  hears?: string;
}
/** In the order they are taken when none is named: those that return the real address of every search result go first, Google hands out links that only lead there. */
export const SERVICES: Record<Service, Facts> = {
  anthropic: {
    name: 'Anthropic',
    env: 'ANTHROPIC_API_KEY',
    address: 'https://api.anthropic.com/v1',
    text: 'claude-sonnet-5-6',
  },
  openai: {
    name: 'OpenAI',
    env: 'OPENAI_API_KEY',
    address: 'https://api.openai.com/v1',
    text: 'gpt-6.2-sol',
    hears: 'gpt-transcribe',
  },
  gemini: {
    name: 'Google',
    env: 'GEMINI_API_KEY',
    address: 'https://generativelanguage.googleapis.com/v1beta',
    text: 'gemini-helium',
    hears: 'gemini-transcribe-1',
  },
  openrouter: {
    name: 'OpenRouter',
    env: 'OPENROUTER_API_KEY',
    address: 'https://openrouter.ai/api/v1',
    text: 'anthropic/claude-sonnet-5.6',
    hears: 'nvidia/nemotron-3.5-transcribe',
  },
  other: { name: 'the address in AI_BASE_URL', env: 'AI_BASE_URL' },
};
const ALL = Object.keys(SERVICES) as Service[];
const HEARING: Service[] = ['openai', 'gemini', 'openrouter', 'other'];

export const env = (name: string) => process.env[name]?.trim() || undefined;
export const keyOf = (service: Service) =>
  service === 'other' ? undefined : env(SERVICES[service].env);
export const withKey = () => ALL.filter(keyOf);

/** What each package of the AI SDK is set up with. ANTHROPIC_BASE_URL and its like are for tests. */
export function access(service: Exclude<Service, 'other'>) {
  const usual = SERVICES[service].address!;
  const address = env(`${service.toUpperCase()}_BASE_URL`)?.replace(/\/+$/, '') ?? usual;
  const hasVersion = /\/v\d+\w*$/.test(address);
  return {
    apiKey: keyOf(service),
    baseURL: hasVersion ? address : address + usual.slice(usual.lastIndexOf('/')),
  };
}

/** The server of one's own: any address that speaks like OpenAI. */
export function own(): { url: string; key?: string } | null {
  const url = URL.parse(env('AI_BASE_URL') ?? '');
  if (!url || !/^https?:$/.test(url.protocol)) {
    return null;
  }
  if (url.pathname === '/') {
    url.pathname = '/v1';
  }
  return { url: url.href.replace(/\/+$/, ''), key: env('AI_API_KEY') };
}

/* ---------- what the environment asks for ---------- */
const ALIAS: Record<string, Service> = { claude: 'anthropic', chatgpt: 'openai', google: 'gemini' };
/** It may be one that does not exist. */
const serviceNamed = (name: string) => ALIAS[name] ?? (name as Service);

function whyNot(part: 'AI' | 'VOICE', name: string, model?: string): string | undefined {
  const able = part === 'AI' ? ALL : HEARING;
  const from = serviceNamed(name);
  if (!able.includes(from)) {
    const why = part === 'AI' ? 'is unknown' : 'cannot do this';
    return `${part}_PROVIDER is "${name}", which ${why}. Use one of: ${able.join(', ')}.`;
  }
  if (from !== 'other') {
    const { env } = SERVICES[from];
    return keyOf(from) ? undefined : `${part}_PROVIDER is ${from}, but ${env} is empty.`;
  }
  if (!own()) {
    const state = env('AI_BASE_URL') ? 'not a web address' : 'empty';
    return `AI_BASE_URL is ${state}, but ${part}_PROVIDER is other.`;
  }
  return model
    ? undefined
    : `${part}_MODEL is empty. An address of your own needs the name of a model.`;
}

interface Wanted {
  /** Who may answer, in this order. Empty when nobody is named. */
  named: { from: Service; model?: string }[];
  /** Why this part stays off. */
  bad?: string;
  /** Worth a word, but it works. */
  hint?: string;
}
/** AI_PROVIDER, which may name several, separated by commas, and AI_MODEL, a model of the first one. What is named is all that is used, so that nothing goes to a service nobody chose. One that cannot be used is left out. */
export function wanted(): Wanted {
  const model = env('AI_MODEL');
  // an address of one's own is enough to say that it is meant
  const text = env('AI_PROVIDER')?.toLowerCase() ?? (env('AI_BASE_URL') && 'other');
  if (!text) {
    const hint = 'AI_MODEL is ignored, because AI_PROVIDER does not say whose model it is.';
    return { named: [], hint: model && hint };
  }
  const names = new Set(text.split(',').flatMap(name => name.trim() || []));
  const all = [...names].map((name, index) => {
    const one = { from: serviceNamed(name), model: index ? undefined : model };
    return { ...one, bad: whyNot('AI', name, one.model) };
  });
  const named = all.filter(({ bad }) => !bad);
  const problems = all.flatMap(({ bad }) => bad ?? []).join(' ');
  if (!named.length) {
    return { named, bad: problems || 'AI_PROVIDER names no service.' };
  }
  return { named, hint: problems && `${problems} The others in AI_PROVIDER are used.` };
}

/** Who turns speech into words: VOICE_PROVIDER and VOICE_MODEL, else the service for text when it can hear as well, else the first key in order. */
export function voice(): { from?: Service; model?: string; bad?: string } {
  const name = env('VOICE_PROVIDER')?.toLowerCase();
  const model = env('VOICE_MODEL');
  if (name === 'off' || name === 'none') {
    return {};
  }
  const bad = name && whyNot('VOICE', name, model);
  if (bad) {
    return { bad };
  }
  const able = withKey().filter(service => SERVICES[service].hears);
  const forText = wanted().named[0]?.from;
  const from = name ? serviceNamed(name) : (able.find(one => one === forText) ?? able[0]);
  return from ? { from, model: model ?? SERVICES[from].hears } : {};
}
