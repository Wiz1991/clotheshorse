// Which AI service does what, from the environment of this deployment alone: nobody chooses or sees one in the app. Also what the models can do and cost. ai.ts asks the questions, pictures.ts orders the pictures.

import { isIP } from 'node:net';
import { googleModelCapabilities } from '@ai-sdk/google';
import { openaiModelCapabilities } from '@ai-sdk/openai';
import { isPublic } from '../core/safe-fetch.ts';

export type ProviderId =
  'anthropic' | 'openai' | 'gemini' | 'openrouter' | 'fal' | 'fashn' | 'other';
/** text: the model that reads and thinks when AI_MODEL is empty. */
export interface Provider {
  name: string;
  env: string;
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
  fal: { name: 'fal.ai', env: 'FAL_KEY' },
  fashn: { name: 'FASHN', env: 'FASHN_API_KEY' },
  other: { name: 'the address in AI_BASE_URL', env: 'AI_BASE_URL' },
};
export type TextProvider = 'anthropic' | 'openai' | 'gemini' | 'openrouter' | 'other';
/** The order when none is named. A key that can only do text goes first, so an OpenAI key added for pictures does not take over. Then those that return the real address of every search result: Google hands out links that only lead there. */
export const TEXT: TextProvider[] = ['anthropic', 'openai', 'gemini', 'openrouter', 'other'],
  DRAW: ProviderId[] = ['openai', 'gemini', 'fal', 'fashn', 'openrouter', 'other'];
export const env = (k: string) => process.env[k]?.trim() || undefined;
export const keyOf = (p: ProviderId) => (p === 'other' ? undefined : env(PROVIDERS[p].env));

/* ---------- addresses ---------- */
const at = (env: string, usual: string, version: string) => {
  const u = (process.env[env] || usual).replace(/\/+$/, '');
  return /\/v\d+\w*$/.test(u) ? u : u + version;
};
/** Where each one answers. The variables are for tests. */
export const BASE = {
  anthropic: () => at('ANTHROPIC_BASE_URL', 'https://api.anthropic.com', '/v1'),
  openai: () => at('OPENAI_BASE_URL', 'https://api.openai.com', '/v1'),
  gemini: () => at('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com', '/v1beta'),
  openrouter: () => at('OPENROUTER_BASE_URL', 'https://openrouter.ai/api', '/v1'),
};
/** Any address that speaks like OpenAI. Pictures use the same one unless they have their own. */
export interface Own {
  url: string;
  key?: string;
}
export function own(kind: 'AI' | 'IMAGE'): Own | null {
  const mine = env(kind + '_BASE_URL') ? kind : 'AI';
  const url = env(mine + '_BASE_URL');
  const key = env(mine + '_API_KEY');
  if (!url) {
    return null;
  }
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) {
      return null;
    }
    if (u.pathname === '/') {
      u.pathname = '/v1';
    }
    return { url: u.href.replace(/\/+$/, ''), ...(key && { key }) };
  } catch {
    return null;
  }
}
/** On this machine or in the home network: nobody sends a bill for that. */
export const atHome = (url: string) => {
  const h = new URL(url).hostname.replace(/^\[|\]$/g, '');
  return isIP(h)
    ? !isPublic(h)
    : !h.includes('.') || /\.(localhost|local|internal|lan|home|arpa)$/i.test(h);
};
/* ---------- what the environment asks for ---------- */
const ALIAS: Record<string, ProviderId> = {
  claude: 'anthropic',
  chatgpt: 'openai',
  google: 'gemini',
};
export interface Wanted {
  from?: ProviderId;
  model?: string /** why this part stays off */;
  bad?: string /** worth a word, but it works */;
  hint?: string;
}
/** AI_PROVIDER and AI_MODEL for text, IMAGE_PROVIDER and IMAGE_MODEL for pictures. One that is named is the only one used, so that nothing goes to a service nobody chose. */
export function wanted(kind: 'AI' | 'IMAGE'): Wanted {
  const list = kind === 'AI' ? TEXT : DRAW;
  const name = env(kind + '_PROVIDER')?.toLowerCase();
  const model = env(kind + '_MODEL');
  const from = name
    ? (ALIAS[name] ?? (name as ProviderId))
    : env(kind + '_BASE_URL')
      ? 'other'
      : undefined;
  if (!from) {
    return model
      ? {
          hint: `${kind}_MODEL is ignored, because ${kind}_PROVIDER does not say whose model it is.`,
        }
      : {};
  }
  if (!list.includes(from)) {
    return {
      bad: `${kind}_PROVIDER is "${name}", which ${from in PROVIDERS ? 'cannot do this' : 'is unknown'}. Use one of: ${list.join(', ')}.`,
    };
  }
  if (from !== 'other') {
    return keyOf(from)
      ? { from, model }
      : { bad: `${kind}_PROVIDER is ${from}, but ${PROVIDERS[from].env} is empty.` };
  }
  if (!own(kind)) {
    return {
      bad: `${kind}_BASE_URL is ${env(kind + '_BASE_URL') ? 'not a web address' : 'empty'}, but ${kind}_PROVIDER is other.`,
    };
  }
  return model
    ? { from, model }
    : { bad: `${kind}_MODEL is empty. An address of your own needs the name of a model.` };
}

/* ---------- names of picture models in orders: "provider:model" ---------- */
export const split = (v: string): { from: ProviderId; model: string } | null => {
  const i = v.indexOf(':');
  const from = v.slice(0, i) as ProviderId;
  return i > 0 && from in PROVIDERS && v.length > i + 1 ? { from, model: v.slice(i + 1) } : null;
};
/** Orders from before there were several services hold bare names. */
export const modern = (v: string) =>
  split(v)
    ? v
    : /^gemini-/.test(v)
      ? 'gemini:' + v
      : /^fashn\//.test(v)
        ? 'fashn:' + v.slice(6)
        : 'fal:' + v;

/* ---------- what a model can do ---------- */
export interface Can {
  /** pictures as input */ images: boolean;
  pdf: boolean;
  web: boolean /** keeps to a JSON schema by itself */;
  schema: boolean;
}
const ALL: Can = { images: true, pdf: true, web: true, schema: true };
/** Only what is known to be missing is ruled out, so that a model of tomorrow is tried. */
export function can(from: TextProvider, model: string): Can {
  if (from === 'openai') {
    const c = openaiModelCapabilities(model)?.endpoints.responses?.capabilities as any;
    if (!c) {
      return /^(gpt-3|o1-mini|o3-mini|gpt-4$|gpt-4-)/.test(model)
        ? { images: false, pdf: false, web: false, schema: false }
        : ALL;
    }
    const eye = c.inputs?.image !== false;
    return {
      images: eye,
      pdf: eye,
      web: c.tools?.usage !== false && !/4\.1-nano/.test(model),
      schema: c.objectGeneration !== false,
    };
  }
  if (from === 'gemini') {
    const c = googleModelCapabilities(model)?.endpoints.generateContent?.capabilities as any;
    return !c
      ? ALL
      : {
          images: c.inputs?.image !== false,
          pdf: c.inputs?.image !== false,
          web: c.tools?.googleSearch !== false,
          schema: c.objectGeneration !== false,
        };
  }
  if (from === 'openrouter') {
    const f = router?.all.get(model.replace(/:\w+$/, ''));
    return f ? f.can : { ...ALL, pdf: false };
  }
  // there is no way to ask a server of one's own, so pictures are tried and a refusal is put into words
  return from === 'other' ? { images: true, pdf: false, web: false, schema: true } : ALL;
}
/** OpenRouter says for each of its models what goes in and what it costs. Nothing personal, so it is kept for everybody. */
let router: { until: number; all: Map<string, { can: Can; price: Price }> } | null = null;
export async function learn(from: ProviderId) {
  if (from !== 'openrouter' || (router && router.until > Date.now())) {
    return;
  }
  const old = router?.all;
  try {
    const x = await fetch(BASE.openrouter() + '/models', {
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    });
    const j: any = x.ok ? await x.json() : null;
    if (!Array.isArray(j?.data)) {
      throw new Error('no list');
    }
    const usd = (v: unknown, or: number) => {
      const n = Number(v) * 1e6;
      return v !== undefined && Number.isFinite(n) && n >= 0 ? n : or;
    };
    router = {
      until: Date.now() + 864e5,
      all: new Map(
        j.data.map((m: any) => {
          const ins: string[] = m.architecture?.input_modalities ?? ['text'];
          const does: string[] = m.supported_parameters ?? [];
          const p = m.pricing ?? {};
          const i = usd(p.prompt, HIGH[0]);
          return [
            m.id,
            {
              can: {
                images: ins.includes('image'),
                pdf: ins.includes('file'),
                web: does.includes('tools'),
                schema: does.includes('structured_outputs'),
              },
              price: [
                i,
                usd(p.completion, HIGH[1]),
                usd(p.input_cache_read, i),
                usd(p.input_cache_write, i * 1.25),
              ],
            },
          ];
        }),
      ),
    };
  } catch {
    router = { until: Date.now() + 3e5, all: old ?? new Map() };
  }
}

/* ---------- money ---------- */
/** USD per million tokens: in, out, read from the cache, written to it. */
export type Price = [number, number, number, number];
/** What an unknown model is counted as. */
const HIGH: Price = [10, 50, 1, 12.5];
// First match wins. 22 Dec 2026: platform.claude.com/docs/en/about-claude/pricing, developers.openai.com/api/docs/pricing, aistudio.google.com/docs/pricing (3.6 and 3.8 Flash at their price from January 2027)
const PRICES: Partial<Record<TextProvider, [RegExp, ...Price][]>> = {
  anthropic: [
    [/fable-5-2|mythos-5-2/, 8, 40, 0.2, 10],
    [/fable|mythos/, 10, 50, 1, 12.5],
    [/opus-5-[56]/, 4, 20, 0.2, 5],
    [/opus-(5|4-[5-8])/, 5, 25, 0.5, 6.25],
    [/opus/, 15, 75, 1.5, 18.75],
    [/sonnet-5-[56]/, 2, 10, 0.1, 2.5],
    [/sonnet-5/, 2, 10, 0.2, 2.5],
    [/sonnet/, 3, 15, 0.3, 3.75],
    [/haiku-5-5/, 0.1, 0.5, 0.01, 0.125],
    [/haiku/, 1, 5, 0.1, 1.25],
  ],
  openai: [
    [/-pro/, 30, 180, 30, 30],
    [/5\.6-luna/, 0.2, 1.2, 0.02, 0.25],
    [/luna/, 0.1, 0.5, 0.01, 0.125],
    [/6\.[23]-astra/, 8, 40, 0.4, 10],
    [/astra/, 10, 50, 1, 12.5],
    [/5\.6-terra/, 2, 12, 0.2, 2.5],
    [/terra/, 1, 5, 0.05, 1.25],
    [/gpt-6[\d.]*-sol/, 2, 10, 0.2, 2.5],
    [/gpt-5\.[56]/, 5, 30, 0.5, 6.25],
    [/5\.4-mini/, 0.75, 4.5, 0.075, 0.75],
    [/5\.4-nano/, 0.2, 1.25, 0.02, 0.2],
    [/gpt-5\.4/, 2.5, 15, 0.25, 2.5],
    [/gpt-5\.2/, 1.75, 14, 0.175, 1.75],
    [/gpt-5\.1/, 1.25, 10, 0.125, 1.25],
  ],
  gemini: [
    [/4-carbon/, 4, 20, 0.2, 5],
    [/4-neon/, 3, 15, 0.15, 3.75],
    [/hydrogen|helium/, 1.5, 7.5, 0.075, 1.875],
    [/3\.[68]-flash/, 1.5, 7.5, 0.15, 1.5],
    [/3\.5-flash-lite/, 0.3, 2.5, 0.03, 0.3],
    [/3\.1-flash-lite/, 0.25, 1.5, 0.025, 0.25],
    [/3\.1-pro/, 4, 18, 0.4, 4],
    [/3-flash/, 0.5, 3, 0.05, 0.5],
  ],
};
/** Per web search. OpenRouter puts it on its own bill, which is used when it comes. */
export const SEARCH: Record<TextProvider, number> = {
  anthropic: 0.01,
  openai: 0.01,
  gemini: 0.014,
  openrouter: 0.015,
  other: 0,
};
export function priceOf(from: TextProvider, model: string, url?: string): Price {
  if (from === 'other') {
    return url && atHome(url) ? [0, 0, 0, 0] : HIGH;
  }
  if (from === 'openrouter') {
    return router?.all.get(model.replace(/:\w+$/, ''))?.price ?? HIGH;
  }
  const p = PRICES[from]?.find(x => x[0].test(model));
  return p ? [p[1], p[2], p[3], p[4]] : HIGH;
}

/* ---------- who reads and thinks ---------- */
export interface Chosen {
  from: TextProvider;
  model: string;
  can: Can /** only for "other" */;
  own?: Own;
}
const make = (from: TextProvider, model: string): Chosen => ({
  from,
  model,
  can: can(from, model),
  ...(from === 'other' && { own: own('AI')! }),
});
/** The model for text, or null when this deployment has none. Without a named provider the first key that can do all of what is needed. */
export function chosen(need: Partial<Can> = {}): Chosen | null {
  const w = wanted('AI');
  if (w.bad) {
    return null;
  }
  if (w.from) {
    return make(w.from as TextProvider, w.model ?? PROVIDERS[w.from].text!);
  }
  const all = TEXT.filter(p => keyOf(p)).map(p => make(p, PROVIDERS[p].text!));
  return (
    all.find(m => (Object.keys(need) as (keyof Can)[]).every(k => !need[k] || m.can[k])) ??
    all[0] ??
    null
  );
}

/** Questions that a small model of the same service answers as well as the big one, by their `what`. Each was compared on a real garment on 24 Dec 2026; the cheapest one without a mistake was taken. */
const SMALLER: Partial<Record<TextProvider, Record<string, string>>> = {
  openrouter: {
    label: 'anthropic/claude-haiku-5.5',
    look: 'google/gemini-3.5-flash-lite',
    find: 'google/gemini-3.5-flash-lite',
    'link:search': 'google/gemini-3.5-flash-lite',
  },
  anthropic: { label: 'claude-haiku-5-5' },
  gemini: {
    look: 'gemini-3.5-flash-lite',
    find: 'gemini-3.5-flash-lite',
    'link:search': 'gemini-3.5-flash-lite',
  },
};
/** The model for one question. A model that is named in AI_MODEL answers everything. */
export function chosenFor(what: string, need: Partial<Can> = {}): Chosen | null {
  const usual = chosen(need);
  const smaller = usual && SMALLER[usual.from]?.[what];
  return smaller && !wanted('AI').model ? make(usual.from, smaller) : usual;
}

/* ---------- speech ---------- */
export type VoiceProvider = 'openai' | 'gemini' | 'openrouter' | 'other';
/** Who turns speech into words when nothing is said, and for how much a minute at most. 22 Dec 2026, from the price pages above. */
const EARS: Record<VoiceProvider, { model?: string; perMinute: number }> = {
  openai: { model: 'gpt-transcribe', perMinute: 0.006 },
  gemini: { model: 'gemini-transcribe-1', perMinute: 0.005 },
  // $0.0000166625 a second; OpenRouter sends the bill with every answer, and that is what counts
  openrouter: { model: 'nvidia/nemotron-3.5-transcribe', perMinute: 0.001 },
  other: { perMinute: 0 },
};
export interface Voice {
  from?: VoiceProvider;
  model?: string;
  own?: Own;
  perMinute: number /** why it stays off although somebody asked for it */;
  bad?: string;
}
/** VOICE_PROVIDER and VOICE_MODEL, else a key that is there anyway. "other" is the address in AI_BASE_URL, for a speech server at home that speaks like OpenAI. A named provider is the only one used. */
export function voice(): Voice {
  const name = env('VOICE_PROVIDER')?.toLowerCase();
  const model = env('VOICE_MODEL');
  const off = (bad?: string): Voice => ({ perMinute: 0, ...(bad && { bad }) });
  const of = (from: VoiceProvider, m = model): Voice => ({
    from,
    model: m ?? EARS[from].model,
    perMinute: from === 'openrouter' && m && m !== EARS[from].model ? 0.01 : EARS[from].perMinute,
  });
  if (name === 'off' || name === 'none') {
    return off();
  }
  const from = name ? (ALIAS[name] ?? (name as ProviderId)) : undefined;
  if (!from) {
    const main = wanted('AI').from;
    const all = (['openai', 'gemini', 'openrouter'] as const).filter(p => keyOf(p));
    const p = all.find(x => x === main) ?? all[0];
    return p ? of(p, undefined) : off();
  }
  if (from === 'other') {
    const o = own('AI');
    return !o
      ? off('VOICE_PROVIDER is other, but AI_BASE_URL is empty.')
      : !model
        ? off('VOICE_MODEL is empty. An address of your own needs the name of a model.')
        : { ...of('other'), own: o, perMinute: atHome(o.url) ? 0 : 0.01 };
  }
  if (from !== 'openai' && from !== 'gemini' && from !== 'openrouter') {
    return off(
      `VOICE_PROVIDER is "${name}", which cannot do this. Use one of: openrouter, openai, gemini, other.`,
    );
  }
  return keyOf(from)
    ? of(from)
    : off(`VOICE_PROVIDER is ${from}, but ${PROVIDERS[from].env} is empty.`);
}
/** Which speech models of OpenRouter take names to listen for, how many, and where they run. Asked once a day, nothing personal. */
let terms: { until: number; all: Map<string, { most: number; at: string[] }> } | null = null;
export async function termsFor(model: string): Promise<{ most: number; at: string[] } | undefined> {
  if (!terms || terms.until < Date.now()) {
    try {
      const x = await fetch(BASE.openrouter() + '/audio/transcriptions/models', {
        signal: AbortSignal.timeout(5_000),
        redirect: 'error',
      });
      const j: any = x.ok ? await x.json() : null;
      if (!Array.isArray(j?.data)) {
        throw new Error('no list');
      }
      const most = (e: any): number =>
        Math.max(
          0,
          ...(e?.output_modalities ?? []).map(
            (o: any) => Number(o?.supported_parameters?.keyterms?.max_items) || 0,
          ),
        );
      terms = {
        until: Date.now() + 864e5,
        all: new Map(
          j.data.flatMap((m: any) => {
            const at = (m.endpoints ?? []).filter((e: any) => most(e) > 0);
            return at.length
              ? [
                  [
                    m.id,
                    {
                      most: Math.min(...at.map(most)),
                      at: at.map((e: any) => String(e.provider_slug)),
                    },
                  ] as const,
                ]
              : [];
          }),
        ),
      };
    } catch {
      terms = { until: Date.now() + 3e5, all: terms?.all ?? new Map() };
    }
  }
  return terms!.all.get(model);
}
/** For tests. */
export const forgetTerms = () => {
  terms = null;
};
