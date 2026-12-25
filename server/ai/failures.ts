// When a service refuses or stays away: what it said, and what that means for the person.
import { APICallError, RetryError } from 'ai';
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import { IN_FLIGHT } from './in-flight.ts';
import type { Chosen } from './models.ts';

/** Said to people wherever something needs a service that this deployment does not have. */
export const NOT_HERE = 'Not set up on this server.';
/** The account at the service is empty, or its key reached the limit set there. */
export const USED_UP = 'The AI credit or limit of this server is used up.';
export const AWAY = 'Not available right now. Try again in a few minutes.';
/** Said when there is a model, but it lacks what is needed. */
export const CANNOT = {
  images: 'Photos cannot be read on this server.',
  pdf: 'PDFs cannot be read on this server. Take photos of the pages instead.',
  web: NOT_HERE,
} as const;

/** For a model that lacks what a question needs. */
export function cannot(r: Dresser, model: Chosen, what: keyof typeof CANNOT) {
  r.log.warn({ from: model.from, model: model.model, what }, 'this model cannot do that');
  return new Fail(409, 'ai_cannot', CANNOT[what]);
}

/** The error behind the last of several tries. */
export const rootOf = (error: unknown) => (RetryError.isInstance(error) ? error.lastError : error);
const nameOf = (error: unknown) => (rootOf(error) as Error)?.name;
export const isLate = (error: unknown) => /^(TimeoutError|AbortError)$/.test(String(nameOf(error)));

export interface Refusal {
  status: number;
  text: string;
  code: string;
}
/** What a service said when it refused, for deciding and never for showing: some repeat the key or the question. */
export function refusal(error: unknown): Refusal | null {
  const cause = rootOf(error);
  if (!APICallError.isInstance(cause) || !cause.statusCode) {
    return null;
  }
  const code = codeIn(cause.responseBody ?? '');
  return {
    status: cause.statusCode,
    code,
    text: `${code} ${cause.message} ${(cause.responseBody ?? '').slice(0, 2000)}`,
  };
}
function codeIn(body: string): string {
  try {
    const answer = JSON.parse(body);
    const error = Array.isArray(answer) ? answer[0]?.error : (answer.error ?? answer);
    return [error?.code, error?.type, error?.status]
      .filter(value => typeof value === 'string')
      .join(' ')
      .slice(0, 80);
  } catch {
    // an error page
    return '';
  }
}

interface Explanation {
  status: number;
  code: string;
  /** For the person, in words that hold for any service. */
  sentence: string;
  /** For the log. */
  reason: string;
}
/** What it means for the person. Whoever runs the server finds the reason in the log. */
export function failure(r: Dresser, error: unknown, model: Chosen, hadImages: boolean): Fail {
  const refused = refusal(error);
  const { status, code, sentence, reason } = refused
    ? explainRefusal(refused, model, hadImages)
    : explainSilence(error);
  const details = refused
    ? { status: refused.status, code: refused.code }
    : { err: String(nameOf(error) ?? 'error') };
  const level = code === 'unreadable' ? 'warn' : 'error';
  r.log[level]({ from: model.from, model: model.model, ...details }, reason);
  return new Fail(status, code, sentence);
}

const away = (reason: string): Explanation => ({
  status: 502,
  code: 'ai_down',
  sentence: AWAY,
  reason,
});
const turnedDown = (reason: string): Explanation => ({
  status: 409,
  code: 'ai_off',
  sentence: 'Not available right now.',
  reason,
});
const usedUp: Explanation = {
  status: 402,
  code: 'ai_used_up',
  sentence: USED_UP,
  reason:
    'the account at the AI service has no credit left, or its key reached the limit set there',
};
/** The service did nothing and will not soon, so another one can be asked. */
export const isTurnedDown = (error: unknown) =>
  error instanceof Fail && ['ai_off', 'ai_used_up'].includes(error.code);
const explainSilence = (error: unknown) =>
  away(isLate(error) ? 'the AI service took too long' : 'the AI service could not be reached');

function explainRefusal(refused: Refusal, model: Chosen, hadImages: boolean): Explanation {
  if (isInFlight(refused)) {
    return away('too many questions at once for the credit at the AI service');
  }
  if (isOutOfCredit(refused)) {
    return usedUp;
  }
  if (isUnknownModel(refused)) {
    return turnedDown('this model is not offered to this key, see AI_MODEL');
  }
  if (isWrongKey(refused)) {
    return turnedDown('the AI service did not accept the key');
  }
  if (refused.status >= 500) {
    return away('the AI service failed');
  }
  if (hadImages && isBlind(refused, model)) {
    return blind;
  }
  if (refused.status === 429) {
    return away('the AI service is busy');
  }
  return {
    status: 422,
    code: 'unreadable',
    sentence: 'This could not be read. Try a smaller file or less text.',
    reason: 'the AI service did not take the request',
  };
}
const blind: Explanation = {
  status: 409,
  code: 'ai_cannot',
  sentence: CANNOT.images,
  reason: 'this model does not take pictures',
};
/** The credit is there, but others have to finish first. */
export const isInFlight = ({ status, text }: Pick<Refusal, 'status' | 'text'>) =>
  status === 402 && text.includes(IN_FLIGHT);
export const isOutOfCredit = ({ status, text }: Pick<Refusal, 'status' | 'text'>) =>
  !isInFlight({ status, text }) &&
  (status === 402 ||
    /insufficient_quota|credit balance|billing|exceeded your current quota|api usage limits|enforced_spend_limit_reached|spending cap|credits are depleted|key limit exceeded|openrouter_(key_limit|(guardrail|workspace)_budget)/i.test(
      text,
    ));
export const isUnknownModel = ({ status, text }: Refusal) =>
  status === 404 ||
  /model_not_found|model .{0,80}(does not exist|not found)|not a valid model/i.test(text);
export const isWrongKey = ({ status, text }: Refusal) =>
  status === 401 ||
  (status === 400 && /api.?key/i.test(text)) ||
  (status === 403 && !/moderation|flagged/i.test(text));
/** What these two can do is not always known beforehand. */
const isBlind = ({ text }: Refusal, { from }: Chosen) =>
  (from === 'other' || from === 'openrouter') && /image|vision|multimodal/i.test(text);
