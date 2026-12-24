// What answers cost, and the monthly limit for everybody together.
import type { ProviderMetadata } from 'ai';
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import { month } from '../core/time.ts';
import { SPENT } from './failures.ts';
import { atHome, type Chosen, chosen, priceOf, SEARCH, type TextProvider } from './models.ts';

type Priced = Pick<Chosen, 'from' | 'model' | 'own'>;

/* ---------- what an answer costs ---------- */
interface Tokens {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}
const usdFor = ({ from, model, own }: Priced, tokens: Tokens) => {
  const [input, output, cacheRead, cacheWrite] = priceOf(from, model, own?.url);
  return (
    (tokens.input * input +
      tokens.output * output +
      tokens.cacheRead * cacheRead +
      tokens.cacheWrite * cacheWrite) /
    1e6
  );
};
/** Very long questions cost more at some services. */
const longQuestionFactor = (from: TextProvider, model: string, tokens: Tokens) => {
  const sent = tokens.input + tokens.cacheRead + tokens.cacheWrite;
  if (from === 'anthropic' && /haiku-5-5/.test(model) && sent > 1e5) {
    return 5;
  }
  return from === 'openai' && sent > 272_000 ? 2 : 1;
};
const priceTokens = (priced: Priced, tokens: Tokens) =>
  usdFor(priced, tokens) * longQuestionFactor(priced.from, priced.model, tokens);

const withoutCache = (tokens: { input: number; output: number }): Tokens => ({
  input: tokens.input,
  output: tokens.output,
  cacheRead: 0,
  cacheWrite: 0,
});
/** Roughly what an answer will cost, before anybody was asked. */
export const estimate = (model: Priced, tokens: { input: number; output: number }) =>
  priceTokens(model, withoutCache(tokens));
/** How many tokens an answer to a question of this size may have, for this much money. */
export function outputFor(model: Priced, input: number, usd: number): number {
  const question = estimate(model, { input, output: 0 });
  const perToken = estimate(model, { input, output: 1 }) - question;
  return perToken > 0 ? Math.floor((usd - question) / perToken) : Number.POSITIVE_INFINITY;
}

interface Answer {
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    inputTokenDetails?: { cacheReadTokens?: number; cacheWriteTokens?: number };
    /** As the service sent it, see RawUsage. */
    raw?: object;
  };
  providerMetadata?: ProviderMetadata;
  /** Searches seen in the answer. */
  searches?: number;
}
/** What Anthropic adds to the usual figures. */
interface RawUsage {
  iterations?: Iteration[];
  server_tool_use?: { web_search_requests?: number };
}
interface Iteration {
  type: string;
  model?: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}
/** What one answer cost: the bill of the service where it sends one, else its tokens and searches at the prices in text-models.ts. */
export function costOf(model: Priced, answer: Answer): number {
  const bill = answer.providerMetadata?.openrouter?.usage as { cost?: unknown } | undefined;
  if (model.from === 'openrouter' && typeof bill?.cost === 'number') {
    return bill.cost;
  }
  const raw = (answer.usage.raw ?? {}) as RawUsage;
  const searches = raw.server_tool_use?.web_search_requests ?? answer.searches ?? 0;
  return costOfTokens(model, answer.usage, raw) + searches * SEARCH[model.from];
}
function costOfTokens(asked: Priced, usage: Answer['usage'], raw: RawUsage): number {
  // when a second model answered after a refusal, each part has its own price
  const iterations = raw.iterations ?? [];
  if (iterations.some(part => part.type === 'fallback_message')) {
    return iterations
      .filter(part => part.type === 'message' || part.type === 'fallback_message')
      .reduce(
        (sum, part) =>
          sum +
          priceTokens(
            { ...asked, model: part.model || asked.model },
            {
              input: part.input_tokens,
              output: part.output_tokens,
              cacheRead: part.cache_read_input_tokens ?? 0,
              cacheWrite: part.cache_creation_input_tokens ?? 0,
            },
          ),
        0,
      );
  }

  const cacheRead = usage.inputTokenDetails?.cacheReadTokens ?? 0;
  const cacheWrite = usage.inputTokenDetails?.cacheWriteTokens ?? 0;
  return priceTokens(asked, {
    input: Math.max(0, (usage.inputTokens ?? 0) - cacheRead - cacheWrite),
    output: usage.outputTokens ?? 0,
    cacheRead,
    cacheWrite,
  });
}

/* ---------- the limit ---------- */
/** Money set aside for what is being made at the moment. */
let held = 0;
/** Sets money aside for something that is being made, so that orders running side by side cannot pass the limit together. Call the answer to let go of it. */
export function hold(_r: Dresser, usd: number) {
  let isHeld = true;
  held += usd;
  return () => {
    if (isHeld) {
      held = Math.max(0, held - usd);
    }
    isHeld = false;
  };
}
/** What everybody together has cost this calendar month, and the limit from DRESSER_MONTHLY_BUDGET_USD (default 20, 0 switches paid services off). */
export function budget(r: Dresser) {
  const wanted = Number(process.env.DRESSER_MONTHLY_BUDGET_USD ?? 20);
  const limit = Number.isFinite(wanted) && wanted >= 0 ? wanted : 20;
  const spent = r.people.spent(month());
  const taken = spent + held;
  return { limit, spent, left: Math.max(0, limit - taken), reached: taken >= limit };
}
/** Call before anything that costs money. People read when it goes on, the amounts are in the log. */
export function needBudget(r: Dresser) {
  const model = chosen();
  if (model && isFree(model)) {
    return;
  }
  const now = budget(r);
  if (now.reached) {
    throw noMoney(r, now);
  }
}
/** Sets aside what one answer will cost, or refuses when that is more than what is left. */
export function holdForAnswer(r: Dresser, model: Chosen, usd: number) {
  if (!isFree(model)) {
    const now = budget(r);
    if (now.left < usd) {
      throw noMoney(r, now);
    }
  }
  return hold(r, usd);
}
export const noMoney = (r: Dresser, now: ReturnType<typeof budget>) => {
  r.log.warn(
    { spent: +now.spent.toFixed(2), limit: now.limit },
    'DRESSER_MONTHLY_BUDGET_USD is used up',
  );
  return new Fail(402, 'budget', SPENT);
};
/** A server at home sends no bill. */
export const isFree = ({ from, own }: Pick<Chosen, 'from' | 'own'>) =>
  from === 'other' && !!own && atHome(own.url);
