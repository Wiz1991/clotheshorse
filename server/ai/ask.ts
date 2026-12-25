// One question to a language model. The answer is JSON, checked against a schema.
import type { ZodType } from 'zod';
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import { parseAnswer, withoutNulls } from './answer-json.ts';
import {
  type Around,
  askInWords,
  firstMessages,
  firstTurn,
  prepare,
  type Request,
  type Turn,
} from './ask-request.ts';
import { type Reply, send } from './ask-service.ts';
import { cannot, failure, isTurnedDown, NOT_HERE, refusal, rootOf } from './failures.ts';
import { choicesFor, type Job, jobOf } from './jobs.ts';
import { type Chosen, canDo, learnTextModels } from './models.ts';
import { toolsRefused } from './tool-use.ts';
import { rememberTurnedDown } from './turned-down.ts';

export interface Ask<T> {
  /** Tag for the log, e.g. 'label', 'mail'. A part after ':' is only for telling questions apart. */
  what: string;
  system?: string;
  text: string;
  images?: Buffer[];
  /** PDF files, read page by page including pictures of text. A model that cannot open them gets the words on the pages. */
  pdfs?: Buffer[];
  schema: ZodType<T>;
  /** Which kind of work it is, see jobs.ts. Without one the usual model answers. */
  job?: Job;
  model?: 'read' | 'think';
  effort?: 'low' | 'medium' | 'high';
  maxTokens?: number;
  web?: {
    maxUses: number;
    country?: string;
    /** Look only on these sites. */
    domains?: string[];
    /** Told every address the search really returned. */
    listed?: (url: string) => void;
  };
}

const MOST_TRIES = 2;
const MOST_PAUSES = 6;

/** Throws Fail(409,'no_ai') when this deployment has no model, Fail(409,'ai_cannot') when its model lacks what is needed, Fail(502,'ai_down') when the service is away, Fail(402,'ai_used_up') when the credit or the limit of the key is used up there, Fail(409,'ai_off') when it turns this deployment down for another reason, Fail(422,'unreadable') when the answer never fits the schema. None of them names a service: that is in the log. With `around`, which is for agent.ts, also Fail(422,'too_much') after the most steps of the run, and the reason of the signal when that stops it. */
export async function ask<T>(r: Dresser, question: Ask<T>, around: Around = {}): Promise<T> {
  around.signal?.throwIfAborted();
  await learnTextModels();
  const models = modelsFor(r, question);
  for (const model of models.slice(0, -1)) {
    const outcome = await askModel(r, question, model, around);
    if (!('turnedDown' in outcome)) {
      return outcome.answer;
    }
    r.log.warn(
      { what: question.what, from: model.from },
      'the next service in AI_PROVIDER is asked',
    );
  }
  const outcome = await askModel(r, question, models.at(-1)!, around);
  if ('turnedDown' in outcome) {
    throw outcome.turnedDown;
  }
  return outcome.answer;
}

/** The answer, or how the service turned this deployment down before it did anything. Every other failure is thrown. */
async function askModel<T>(
  r: Dresser,
  question: Ask<T>,
  model: Chosen,
  around: Around,
): Promise<{ answer: T } | { turnedDown: Fail }> {
  const request = await prepare(r, question, model, around);
  try {
    return { answer: await askUntilItFits(request) };
  } catch (error) {
    around.signal?.throwIfAborted();
    const cause = rootOf(error);
    if (cause instanceof Fail) {
      throw cause;
    }
    const fail = failure(r, error, model, !!question.images?.length);
    if (!isTurnedDown(fail)) {
      throw fail;
    }
    rememberTurnedDown(model.from);
    // later on the tools may have changed something, so it does not start again
    if (request.steps.finished) {
      throw fail;
    }
    return { turnedDown: fail };
  }
}

/** Never empty. All of them can do what is needed. */
function modelsFor(r: Dresser, question: Ask<unknown>): Chosen[] {
  const need = {
    images: !!question.images?.length,
    pdf: !!question.pdfs?.length,
    web: !!question.web,
  };
  const all = choicesFor(question.job ?? jobOf(question.what), need);
  const [model] = all;
  if (!model) {
    throw new Fail(409, 'no_ai', NOT_HERE);
  }
  // PDFs are not among them: a model that cannot open one may still get its words
  if (need.images && !model.can.images) {
    throw cannot(r, model, 'images');
  }
  if (need.web && !model.can.web) {
    throw cannot(r, model, 'web');
  }
  return all.filter(each => canDo(each, { images: need.images, web: need.web }));
}

async function askUntilItFits<T>(request: Request<T>): Promise<T> {
  const { r, question, model, around, steps } = request;
  const turn = firstTurn(request);
  let problem = '';
  let pauses = 0;
  for (let tries = 0; tries < MOST_TRIES && !steps.isOut(); ) {
    const reply = await sendWithin(request, turn);
    if (!reply) {
      askInWords(request, turn);
      continue;
    }
    if (reply.rawFinishReason === 'pause_turn' && pauses++ < MOST_PAUSES) {
      turn.messages = [...reply.asked, ...reply.messages];
      continue;
    }
    tries++;
    if (reply.finishReason === 'tool-calls') {
      throw steps.tooMany();
    }
    if (reply.finishReason === 'content-filter') {
      throw new Fail(422, 'unreadable', 'This could not be read. Fill it in by hand.');
    }
    if (reply.finishReason !== 'stop') {
      problem = String(reply.rawFinishReason ?? reply.finishReason);
      if (reply.finishReason === 'length') {
        turn.maxTokens = Math.min(turn.maxTokens * 2, 20_000);
      }
      // what the tools have done is not done again
      turn.messages = around.tools ? reply.asked : firstMessages(request, turn.format);
      continue;
    }
    const checked = check(request, reply);
    if (checked.fits) {
      r.log.info(
        {
          what: question.what,
          from: model.from,
          model: model.model,
          ...(around.tools && { steps: steps.finished }),
        },
        'ai',
      );
      return checked.data;
    }
    problem = checked.problem;
    askForCorrection(request, turn, reply, problem);
  }
  if (!problem) {
    throw steps.tooMany();
  }
  r.log.warn(
    { what: question.what, model: model.model, bad: problem.slice(0, 300) },
    'the answer did not fit',
  );
  throw new Fail(
    422,
    'unreadable',
    'This could not be made out. Try a clearer picture, or fill it in by hand.',
  );
}

/** The reply, or null when the service did not take the schema. */
async function sendWithin<T>(request: Request<T>, turn: Turn): Promise<Reply | null> {
  const { r, model, around, steps } = request;
  try {
    return await send(request, turn);
  } catch (error) {
    // later on the tools may have changed something, so it does not start again
    const mayStartAgain = !around.tools || !steps.finished;
    if (turn.format && mayStartAgain && isSchemaRefused(error)) {
      return null;
    }
    const noTools = around.tools && !steps.finished && toolsRefused(r, error, model);
    if (noTools) {
      throw noTools;
    }
    throw error;
  }
}
function isSchemaRefused(error: unknown) {
  const refused = refusal(error);
  return (
    refused?.status === 400 &&
    /schema|output_config|response_format|format|citation|json|grammar|invalid argument/i.test(
      refused.text,
    )
  );
}
/** Only the shape is wrong, so it does not search again. */
function askForCorrection(request: Request<unknown>, turn: Turn, reply: Reply, problem: string) {
  const { tools } = request.around;
  turn.messages = [
    // the answer to a run with tools stands on what they returned
    ...(tools ? reply.asked : firstMessages(request, turn.format)),
    { role: 'assistant', content: reply.lastText || reply.allText || '{}' },
    {
      role: 'user',
      content: `That answer could not be used: ${problem}. Send the whole corrected JSON again.`,
    },
  ];
  if (tools) {
    turn.toolChoice = 'none';
  } else {
    turn.tools = undefined;
  }
}

type Checked<T> = { fits: true; data: T } | { fits: false; problem: string };
function check<T>({ question, schema }: Request<T>, reply: Reply): Checked<T> {
  try {
    const result = question.schema.safeParse(withoutNulls(schema, jsonIn(reply)));
    if (result.success) {
      return { fits: true, data: result.data };
    }
    const problems = result.error.issues
      .slice(0, 8)
      .map(issue => `${issue.path.join('.') || 'answer'}: ${issue.message}`);
    return { fits: false, problem: problems.join('; ') };
  } catch {
    return { fits: false, problem: 'it was not valid JSON' };
  }
}
/** The last block of text is the answer, what stands before it is talk. Some services cut the answer in pieces, so all of it together is the second guess. */
function jsonIn(reply: Reply) {
  try {
    return parseAnswer(reply.lastText);
  } catch {
    return parseAnswer(reply.allText);
  }
}
