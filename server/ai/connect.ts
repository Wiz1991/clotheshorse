// The model of each service in the AI SDK, with everything that is said differently there.
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { LanguageModel, ProviderMetadata, ToolSet } from 'ai';
import { IN_FLIGHT } from './failures.ts';
import type { Chosen, Job } from './models.ts';
import { access, own } from './services.ts';

// what a model does not support is decided in models.ts
(globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false;

export type Effort = 'low' | 'medium' | 'high';
export interface Web {
  maxUses: number;
  country?: string;
  /** Look only on these sites. */
  domains?: string[];
}
interface Question {
  job?: Job;
  effort?: Effort;
  web?: Web;
  /** Each step sends everything again, and Claude only keeps it when asked to. */
  hasManySteps?: boolean;
}
interface Connection {
  model: LanguageModel;
  tools?: ToolSet;
  providerOptions?: ProviderMetadata;
  reasoning?: Effort;
  /** What this service has to be told in words, because it has no setting for it. */
  words?: string;
}

export function connect({ from, model }: Chosen, question: Question): Connection {
  const { job, web, hasManySteps, effort = job === 'think' ? 'medium' : 'low' } = question;
  const sites = web?.domains?.length ? web.domains : undefined;
  const country = web?.country?.toUpperCase();
  const place = country ? { type: 'approximate' as const, country } : undefined;

  switch (from) {
    case 'anthropic': {
      const provider = createAnthropic(access(from));
      const isRecent = claudeVersion(model) >= 4.6;
      const search = isRecent
        ? provider.tools.webSearch_20260318
        : provider.tools.webSearch_20250305;
      return {
        model: provider(model),
        tools: web && {
          web_search: search({
            maxUses: web.maxUses,
            allowedDomains: sites,
            userLocation: place,
          }),
        },
        providerOptions: {
          anthropic: {
            structuredOutputMode: 'outputFormat',
            ...(isRecent && { effort }),
            // a declined request is tried once more on the model the API picks
            fallbacks: 'default',
            ...(hasManySteps && { cacheControl: { type: 'ephemeral' } }),
          },
        },
      };
    }
    case 'openai': {
      const provider = createOpenAI(access(from));
      return {
        model: provider.responses(model),
        reasoning: effort,
        tools: web && {
          web_search: provider.tools.webSearch({
            filters: sites && { allowedDomains: sites },
            userLocation: place,
          }),
        },
        providerOptions: {
          openai: {
            // nothing is kept there, and no summary of the thinking is asked for: that needs a verified account
            store: false,
            reasoningSummary: null,
            ...(web && { maxToolCalls: web.maxUses }),
          },
        },
      };
    }
    case 'gemini': {
      const provider = createGoogle(access(from));
      // its search cannot be limited, so that is said in words
      const limits = [
        `Search at most ${web?.maxUses} times.`,
        sites && `Search only on ${sites.join(', ')}.`,
        country && `The person is in ${country}.`,
      ];
      return {
        model: provider(model),
        reasoning: effort,
        tools: web && { google_search: provider.tools.googleSearch({}) },
        words: web && limits.filter(Boolean).join(' '),
        // the old ones take a schema or a search, not both
        ...(web &&
          /gemini-[12]\b/.test(model) && {
            providerOptions: { google: { structuredOutputs: false } },
          }),
      };
    }
    case 'openrouter': {
      const provider = openRouter();
      // not everything OpenRouter takes is in the type of its package
      const parameters = web && {
        max_results: 8,
        max_total_results: 8 * web.maxUses,
        ...(sites && { allowed_domains: sites }),
        ...(place && { user_location: place }),
      };
      return {
        model: provider.chat(model, { reasoning: { effort } }),
        tools: web && { web_search: provider.tools.webSearch({ parameters } as object) },
        words: web && `Search at most ${web.maxUses} times.`,
        ...(hasManySteps &&
          model.startsWith('anthropic/') && {
            providerOptions: { openrouter: { cache_control: { type: 'ephemeral' } } },
          }),
      };
    }
    case 'other': {
      const { url, key } = own()!;
      const provider = createOpenAICompatible({
        name: 'other',
        baseURL: url,
        apiKey: key,
        supportsStructuredOutputs: true,
        fetch: fetchHere,
      });
      return { model: provider(model) };
    }
  }
}
/** 5.6 for claude-sonnet-5-6. A name without a number counts as the newest. */
const claudeVersion = (model: string) => {
  const match = /-(\d+)(?:-(\d{1,2}))?(?:-|$)/.exec(model);
  return match ? Number(match[1]) + Number(match[2] ?? 0) / 10 : 9;
};

export const openRouter = () => createOpenRouter({ ...access('openrouter'), fetch: fetchInTurn });
/** With several requests at once OpenRouter can answer 402 although there is credit. The AI SDK waits and comes back when it is told that the service is busy. */
const fetchInTurn: typeof fetch = async (target, options) => {
  const response = await fetch(target, options);
  if (response.status !== 402) {
    return response;
  }
  const body = await response.text();
  const status = body.includes(IN_FLIGHT) ? 429 : 402;
  return new Response(body, { status, headers: response.headers });
};
/** For the server of one's own, often a private address: it leads nowhere else. */
export const fetchHere: typeof fetch = (target, options) =>
  fetch(target, { ...options, redirect: 'error' });

/** The tag of a question only goes to the stand-ins of the tests. */
export const tagForTests = ({ from }: Chosen, what: string) =>
  process.env.DRESSER_FAKES || process.env[`${from.toUpperCase()}_BASE_URL`]
    ? { 'x-dresser-what': what }
    : undefined;
