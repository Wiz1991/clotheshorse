// When a service refuses or stays away: what it said, and what that means for the person.
import { APICallError, RetryError } from 'ai';
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import { type Chosen, rememberTurnedDown } from './models.ts';

/** Said to people wherever something needs a service that this deployment does not have. */
export const NOT_HERE = 'Not set up on this server.';
/** The account at the service is empty, or its key reached the limit set there. */
export const USED_UP = 'The AI credit or limit of this server is used up.';
const AWAY = 'Not available right now. Try again in a few minutes.';
const OFF = 'Not available right now.';
/** Said when there is a model, but it lacks what is needed. */
const CANNOT = {
  images: 'Photos cannot be read on this server.',
  pdf: 'PDFs cannot be read on this server. Take photos of the pages instead.',
  web: NOT_HERE,
  tools: NOT_HERE,
} as const;
/** For a model that lacks what a question needs. */
export function cannot(r: Dresser, { from, model }: Chosen, what: keyof typeof CANNOT) {
  r.log.warn({ from, model, what }, 'this model cannot do that');
  return new Fail(409, 'ai_cannot', CANNOT[what]);
}

/* ---------- what the service said ---------- */
interface Refusal {
  status: number;
  text: string;
  code: string;
}
/** The error behind the last of several tries. */
const rootOf = (error: unknown) => (RetryError.isInstance(error) ? error.lastError : error);
/** What a service said when it refused, for deciding and never for showing: some repeat the key or the question. */
export function refusal(error: unknown): Refusal | null {
  const cause = rootOf(error);
  if (!APICallError.isInstance(cause) || !cause.statusCode) {
    return null;
  }
  const { statusCode: status, message, responseBody = '' } = cause;
  const code = codeIn(responseBody);
  return { status, code, text: `${code} ${message} ${responseBody.slice(0, 2000)}` };
}
function codeIn(body: string): string {
  try {
    const answer = [JSON.parse(body)].flat()[0];
    const { code, type, status } = answer.error ?? answer;
    const words = [code, type, status].filter(value => typeof value === 'string');
    return words.join(' ').slice(0, 80);
  } catch {
    // an error page
    return '';
  }
}

/** OpenRouter's word for credit that is there, but set aside for others that have to finish first. */
export const IN_FLIGHT = 'in_flight_budget_exhausted';
export const isOutOfCredit = ({ status, text }: Pick<Refusal, 'status' | 'text'>) =>
  !text.includes(IN_FLIGHT) &&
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
export const isSchemaRefused = (error: unknown) => {
  const refused = refusal(error);
  return (
    refused?.status === 400 &&
    /schema|output_config|format|citation|json|grammar|invalid argument/i.test(refused.text)
  );
};
/** What the models of these two can do is not always known beforehand. */
const isOpenEnded = ({ from }: Chosen) => from === 'other' || from === 'openrouter';
export function areToolsRefused(error: unknown, model: Chosen) {
  const refused = refusal(error);
  return (
    !!refused &&
    isOpenEnded(model) &&
    [400, 404, 422, 501].includes(refused.status) &&
    /\btools?\b|function.?call/i.test(refused.text)
  );
}

/* ---------- what it means ---------- */
/** For the person, in words that hold for any service. Whoever runs the server finds the reason in the log. */
export function failure(r: Dresser, error: unknown, model: Chosen, hadImages = false): Fail {
  const cause = rootOf(error);
  if (cause instanceof Fail) {
    return cause;
  }
  const refused = refusal(error);
  const name = String((cause as Error)?.name ?? 'error');
  const [status, code, sentence, reason] = refused
    ? explain(refused, hadImages && isOpenEnded(model))
    : away(/^(Timeout|Abort)Error$/.test(name) ? 'took too long' : 'could not be reached');
  const details = refused ? { status: refused.status, code: refused.code } : { err: name };
  r.log[code === 'unreadable' ? 'warn' : 'error'](
    { from: model.from, model: model.model, ...details },
    `the AI service ${reason}`,
  );
  return new Fail(status, code, sentence);
}
type Explanation = [status: number, code: string, sentence: string, reason: string];
const away = (reason: string): Explanation => [502, 'ai_down', AWAY, reason];

function explain(refused: Refusal, mayBeBlind: boolean): Explanation {
  if (isOutOfCredit(refused)) {
    return [402, 'ai_used_up', USED_UP, 'has no credit left, or the key reached its limit'];
  }
  if (isUnknownModel(refused)) {
    return [409, 'ai_off', OFF, 'says this model is not offered to this key, see AI_MODEL'];
  }
  if (isWrongKey(refused)) {
    return [409, 'ai_off', OFF, 'did not accept the key'];
  }
  if (refused.status >= 500) {
    return away('failed');
  }
  if (mayBeBlind && /image|vision|multimodal/i.test(refused.text)) {
    return [409, 'ai_cannot', CANNOT.images, 'has no pictures with this model'];
  }
  if (refused.status === 429) {
    return away('is busy');
  }
  const sentence = 'This could not be read. Try a smaller file or less text.';
  return [422, 'unreadable', sentence, 'did not take the request'];
}

/** Whether the next service in AI_PROVIDER can be asked: this one did nothing, and will not soon. */
export function mayAskNext(
  r: Dresser,
  what: string,
  { code }: Fail,
  { from }: Chosen,
  models: Chosen[],
): boolean {
  if (code !== 'ai_off' && code !== 'ai_used_up') {
    return false;
  }
  rememberTurnedDown(from);
  const hasNext = models.at(-1)?.from !== from;
  if (hasNext) {
    r.log.warn({ what, from }, 'the next service in AI_PROVIDER is asked');
  }
  return hasNext;
}
