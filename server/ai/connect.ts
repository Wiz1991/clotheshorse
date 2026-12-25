// The model of each service, with everything that is said differently there.
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { LanguageModel, ProviderMetadata, ToolSet } from 'ai';
import { safeFetch } from '../core/safe-fetch.ts';
import type { Ask } from './ask.ts';
import { fetchInTurn } from './in-flight.ts';
import { BASE, type Chosen, keyOf, type Own, type TextProvider } from './models.ts';

// what a model does not support is decided in text-models.ts
(globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false;

type Effort = 'low' | 'medium' | 'high';
export interface Connection {
  model: LanguageModel;
  tools?: ToolSet;
  options?: ProviderMetadata;
  reasoning?: Effort;
  /** What this service has to be told in words, because it has no setting for it. */
  words?: string;
}
interface Search {
  maxUses: number;
  /** Look only on these. */
  sites?: string[];
  country?: string;
  /** The country, as Anthropic and OpenAI take it. */
  location?: { userLocation: { type: 'approximate'; country: string } };
}

export function connect(
  chosen: Chosen,
  question: Pick<Ask<unknown>, 'effort' | 'job' | 'model' | 'web'>,
): Connection {
  const isThinking = question.model === 'think' || question.job === 'think';
  const effort = question.effort ?? (isThinking ? 'medium' : 'low');
  const search = question.web && searchSettings(question.web);
  switch (chosen.from) {
    case 'anthropic':
      return connectAnthropic(chosen.model, effort, search);
    case 'openai':
      return connectOpenAI(chosen.model, effort, search);
    case 'gemini':
      return connectGemini(chosen.model, effort, search);
    case 'openrouter':
      return connectOpenRouter(chosen.model, effort, search);
    case 'other':
      return { model: ownServer(chosen.own!)(chosen.model) };
  }
}
function searchSettings(web: NonNullable<Ask<unknown>['web']>): Search {
  const country = web.country?.toUpperCase();
  return {
    maxUses: web.maxUses,
    sites: web.domains?.length ? web.domains : undefined,
    country,
    location: country ? { userLocation: { type: 'approximate', country } } : undefined,
  };
}

function connectAnthropic(model: string, effort: Effort, search?: Search): Connection {
  const provider = createAnthropic({ apiKey: keyOf('anthropic'), baseURL: BASE.anthropic() });
  const isRecent = claudeVersion(model) >= 4.6;
  const settings = search && {
    maxUses: search.maxUses,
    ...(search.sites && { allowedDomains: search.sites }),
    ...search.location,
  };
  return {
    model: provider(model),
    tools: settings && {
      web_search: isRecent
        ? provider.tools.webSearch_20260318(settings)
        : provider.tools.webSearch_20250305(settings),
    },
    options: {
      anthropic: {
        structuredOutputMode: 'outputFormat',
        ...(isRecent && { effort }),
        // a declined request is tried once more on the model the API picks
        fallbacks: 'default',
      },
    },
  };
}
/** 5.6 for claude-sonnet-5-6. A name without a number counts as the newest. */
export const claudeVersion = (model: string) => {
  const match = /-(\d+)(?:-(\d{1,2}))?(?:-|$)/.exec(model);
  return match ? Number(match[1]) + Number(match[2] ?? 0) / 10 : 9;
};

function connectOpenAI(model: string, effort: Effort, search?: Search): Connection {
  const provider = createOpenAI({ apiKey: keyOf('openai'), baseURL: BASE.openai() });
  return {
    model: provider.responses(model),
    reasoning: effort,
    tools: search && {
      web_search: provider.tools.webSearch({
        ...(search.sites && { filters: { allowedDomains: search.sites } }),
        ...search.location,
      }),
    },
    options: {
      openai: {
        // nothing is kept there, and no summary of the thinking is asked for: that needs a verified account
        store: false,
        reasoningSummary: null,
        ...(search && { maxToolCalls: search.maxUses }),
      },
    },
  };
}

function connectGemini(model: string, effort: Effort, search?: Search): Connection {
  const provider = createGoogle({ apiKey: keyOf('gemini'), baseURL: BASE.gemini() });
  const isOld = /gemini-[12]\b/.test(model);
  return {
    model: provider(model),
    reasoning: effort,
    tools: search && { google_search: provider.tools.googleSearch({}) },
    words: search && geminiSearchWords(search),
    options: isOld && search ? { google: { structuredOutputs: false } } : undefined,
  };
}
/** Its search cannot be limited to sites or a country, so both are said in words. */
const geminiSearchWords = ({ maxUses, sites, country }: Search) =>
  [
    `Search at most ${maxUses} times.`,
    sites && `Search only on ${sites.join(', ')}.`,
    country && `The person is in ${country}.`,
  ]
    .filter(Boolean)
    .join(' ');

export const openRouter = () =>
  createOpenRouter({
    apiKey: keyOf('openrouter'),
    baseURL: BASE.openrouter(),
    fetch: fetchInTurn,
  });
function connectOpenRouter(model: string, effort: Effort, search?: Search): Connection {
  const provider = openRouter();
  // not everything OpenRouter takes is in the type of its package
  const settings = search && {
    parameters: {
      max_results: 8,
      max_total_results: 8 * search.maxUses,
      ...(search.sites && { allowed_domains: search.sites }),
      ...(search.country && {
        user_location: { type: 'approximate', country: search.country },
      }),
    },
  };
  return {
    model: provider.chat(model, { usage: { include: true }, reasoning: { effort } }),
    tools: settings && {
      web_search: provider.tools.webSearch(
        settings as Parameters<typeof provider.tools.webSearch>[0],
      ),
    },
    words: search && `Search at most ${search.maxUses} times.`,
  };
}

/** For a run of several steps: each one sends everything again, and Claude only keeps it when asked to. */
export function optionsWithCache(
  { from, model }: Chosen,
  options: Connection['options'],
): Connection['options'] {
  if (from === 'anthropic') {
    return {
      ...options,
      anthropic: { ...options?.anthropic, cacheControl: { type: 'ephemeral' } },
    };
  }
  if (from === 'openrouter' && model.startsWith('anthropic/')) {
    return {
      ...options,
      openrouter: { ...options?.openrouter, cache_control: { type: 'ephemeral' } },
    };
  }
  return options;
}

/* ---------- a server of one's own ---------- */
export const ownServer = (server: Own) =>
  createOpenAICompatible({
    name: 'other',
    baseURL: server.url,
    ...(server.key && { apiKey: server.key }),
    supportsStructuredOutputs: true,
    fetch: only(server.url) as typeof fetch,
  });
const MOST_BYTES = 60 * 2 ** 20;
/** The address typed under "Other" is often a private one, so it is opened as it stands. It leads nowhere else: a redirect is refused, and a picture it keeps elsewhere has to be on the public web. */
export const only = (url: string) => {
  const home = new URL(url).origin;
  return async (target: string | URL | Request, options?: RequestInit) => {
    const address = typeof target === 'object' && 'url' in target ? target.url : String(target);
    if (new URL(address).origin === home) {
      return fetch(target, { ...options, redirect: 'error' });
    }
    const picture = await safeFetch(address, {
      max: MOST_BYTES,
      timeout: 90_000,
      accept: 'image/*',
    });
    return new Response(new Uint8Array(picture.body), {
      status: picture.status,
      headers: { 'content-type': picture.type },
    });
  };
};

/* ---------- the stand-ins ---------- */
const TEST_ADDRESS: Record<Exclude<TextProvider, 'other'>, string> = {
  anthropic: 'ANTHROPIC_BASE_URL',
  openai: 'OPENAI_BASE_URL',
  gemini: 'GEMINI_BASE_URL',
  openrouter: 'OPENROUTER_BASE_URL',
};
/** The tag of a question only goes to the test servers. */
export function tagForTests(from: TextProvider, what: string) {
  const isTest = process.env[from === 'other' ? 'DRESSER_FAKES' : TEST_ADDRESS[from]];
  return isTest ? { headers: { 'x-dresser-what': what } } : {};
}
