// What a model for text can do and what it costs.
import { googleModelCapabilities } from '@ai-sdk/google';
import { openaiModelCapabilities } from '@ai-sdk/openai';
import { atHome, BASE, type ProviderId, type TextProvider } from './providers.ts';

const DAY = 864e5;
const FIVE_MINUTES = 3e5;

export interface Can {
  /** Pictures as input. */
  images: boolean;
  pdf: boolean;
  web: boolean;
  /** Keeps to a JSON schema by itself. */
  schema: boolean;
}
/** USD per million tokens: in, out, read from the cache, written to it. */
export type Price = [number, number, number, number];

/* ---------- what OpenRouter says about its models ---------- */
interface RouterModel {
  can: Can;
  price: Price;
}
interface RouterEntry {
  id: string;
  architecture?: { input_modalities?: string[] };
  supported_parameters?: string[];
  pricing?: {
    prompt?: unknown;
    completion?: unknown;
    input_cache_read?: unknown;
    input_cache_write?: unknown;
  };
}
/** Nothing personal, so it is kept for everybody. */
let routerList: { until: number; models: Map<string, RouterModel> } | null = null;

/** OpenRouter says for each of its models what goes in and what it costs. */
export async function learn(from: ProviderId) {
  if (from !== 'openrouter' || (routerList && routerList.until > Date.now())) {
    return;
  }
  const known = routerList?.models;
  try {
    const response = await fetch(`${BASE.openrouter()}/models`, {
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    });
    const list = response.ok ? ((await response.json()) as { data?: RouterEntry[] }) : null;
    if (!Array.isArray(list?.data)) {
      throw new Error('no list');
    }
    routerList = {
      until: Date.now() + DAY,
      models: new Map(list.data.map(entry => [entry.id, routerModel(entry)])),
    };
  } catch {
    routerList = { until: Date.now() + FIVE_MINUTES, models: known ?? new Map() };
  }
}

function routerModel(entry: RouterEntry): RouterModel {
  const inputs = entry.architecture?.input_modalities ?? ['text'];
  const parameters = entry.supported_parameters ?? [];
  const pricing = entry.pricing ?? {};
  const input = perMillion(pricing.prompt, HIGH[0]);
  return {
    can: {
      images: inputs.includes('image'),
      pdf: inputs.includes('file'),
      web: parameters.includes('tools'),
      schema: parameters.includes('structured_outputs'),
    },
    price: [
      input,
      perMillion(pricing.completion, HIGH[1]),
      perMillion(pricing.input_cache_read, input),
      perMillion(pricing.input_cache_write, input * 1.25),
    ],
  };
}
const perMillion = (perToken: unknown, otherwise: number) => {
  const usd = Number(perToken) * 1e6;
  return perToken !== undefined && Number.isFinite(usd) && usd >= 0 ? usd : otherwise;
};
/** An ending such as ":free" is a way to run the model, not another model. */
const onRouter = (model: string) => routerList?.models.get(model.replace(/:\w+$/, ''));

/* ---------- what a model can do ---------- */
const ALL: Can = { images: true, pdf: true, web: true, schema: true };
const NOTHING: Can = { images: false, pdf: false, web: false, schema: false };

/** Only what is known to be missing is ruled out, so that a model of tomorrow is tried. */
export function can(from: TextProvider, model: string): Can {
  switch (from) {
    case 'anthropic':
      return ALL;
    case 'openai':
      return openaiCan(model);
    case 'gemini':
      return geminiCan(model);
    case 'openrouter':
      return onRouter(model)?.can ?? { ...ALL, pdf: false };
    case 'other':
      // there is no way to ask a server of one's own, so pictures are tried and a refusal is put into words
      return { images: true, pdf: false, web: false, schema: true };
  }
}
function openaiCan(model: string): Can {
  const known = openaiModelCapabilities(model)?.endpoints.responses?.capabilities;
  if (!known) {
    return /^(gpt-3|o1-mini|o3-mini|gpt-4$|gpt-4-)/.test(model) ? NOTHING : ALL;
  }
  const seesPictures = known.inputs?.image !== false;
  return {
    images: seesPictures,
    pdf: seesPictures,
    web: known.tools?.usage !== false && !/4\.1-nano/.test(model),
    schema: known.objectGeneration !== false,
  };
}
function geminiCan(model: string): Can {
  const known = googleModelCapabilities(model)?.endpoints.generateContent?.capabilities;
  if (!known) {
    return ALL;
  }
  const seesPictures = known.inputs?.image !== false;
  return {
    images: seesPictures,
    pdf: seesPictures,
    web: known.tools?.googleSearch !== false,
    schema: known.objectGeneration !== false,
  };
}

/* ---------- what it costs ---------- */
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
    return onRouter(model)?.price ?? priceAtMaker(model);
  }
  return listedPrice(from, model);
}
function listedPrice(from: TextProvider, model: string): Price {
  const match = PRICES[from]?.find(([name]) => name.test(model));
  if (!match) {
    return HIGH;
  }
  const [, ...price] = match;
  return price;
}
/** While OpenRouter's list is away: it asks the same as the maker of the model. */
function priceAtMaker(model: string): Price {
  const [maker, name = ''] = model.split('/');
  switch (maker) {
    case 'anthropic':
      return listedPrice('anthropic', name.replaceAll('.', '-'));
    case 'openai':
      return listedPrice('openai', name);
    case 'google':
      return listedPrice('gemini', name);
    default:
      return HIGH;
  }
}
