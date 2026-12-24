// One question to a language model. The answer is JSON, checked against a schema.
import type { ZodType } from 'zod';
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import { parseAnswer, withoutNulls } from './answer-json.ts';
import {
  askInWords,
  firstMessages,
  firstTurn,
  prepare,
  type Request,
  type Turn,
} from './ask-request.ts';
import { type Reply, send } from './ask-service.ts';
import { cannot, failure, NOT_HERE, refusal } from './failures.ts';
import { type Chosen, chosenFor, learnTextModels } from './models.ts';

export interface Ask<T> {
  /** Tag for the spend log, e.g. 'label', 'mail'. A part after ':' is only for telling questions apart. */
  what: string;
  system?: string;
  text: string;
  images?: Buffer[];
  /** PDF files, read page by page including pictures of text. A model that cannot open them gets the words on the pages. */
  pdfs?: Buffer[];
  schema: ZodType<T>;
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

/** Throws Fail(409,'no_ai') when this deployment has no model, Fail(409,'ai_cannot') when its model lacks what is needed, Fail(402,'budget') at the monthly limit, Fail(502,'ai_down') when the service is away, Fail(409,'ai_off') when it turns this deployment down, Fail(422,'unreadable') when the answer never fits the schema. None of them names a service: that is in the log. */
export async function ask<T>(r: Dresser, question: Ask<T>): Promise<T> {
  await learnTextModels();
  const model = modelFor(r, question);
  const request = await prepare(r, question, model);
  try {
    return await askUntilItFits(request);
  } catch (error) {
    throw error instanceof Fail ? error : failure(r, error, model, !!question.images?.length);
  }
}

function modelFor(r: Dresser, question: Ask<unknown>): Chosen {
  const need = {
    images: !!question.images?.length,
    pdf: !!question.pdfs?.length,
    web: !!question.web,
  };
  const model = chosenFor(question.what, need);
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
  return model;
}

async function askUntilItFits<T>(request: Request<T>): Promise<T> {
  const { r, question, model } = request;
  const turn = firstTurn(request);
  let problem = '';
  let pauses = 0;
  let usd = 0;
  for (let tries = 0; tries < MOST_TRIES; ) {
    const reply = await sendWithin(request, turn);
    if (!reply) {
      askInWords(request, turn);
      continue;
    }
    usd += reply.usd;
    if (reply.rawFinishReason === 'pause_turn' && pauses++ < MOST_PAUSES) {
      turn.messages = [...turn.messages, ...reply.messages];
      continue;
    }
    tries++;
    if (reply.finishReason === 'content-filter') {
      throw new Fail(422, 'unreadable', 'This could not be read. Fill it in by hand.');
    }
    if (reply.finishReason !== 'stop') {
      problem = String(reply.rawFinishReason ?? reply.finishReason);
      if (reply.finishReason === 'length') {
        turn.maxTokens = Math.min(turn.maxTokens * 2, 20_000);
      }
      turn.messages = firstMessages(request, turn.format);
      continue;
    }
    const checked = check(request, reply);
    if (checked.fits) {
      r.log.info(
        { what: question.what, from: model.from, model: model.model, usd: +usd.toFixed(5) },
        'ai',
      );
      return checked.data;
    }
    problem = checked.problem;
    askForCorrection(request, turn, reply, problem);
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
  try {
    return await send(request, turn);
  } catch (error) {
    if (turn.format && isSchemaRefused(error)) {
      return null;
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
  turn.messages = [
    ...firstMessages(request, turn.format),
    { role: 'assistant', content: reply.lastText || reply.allText || '{}' },
    {
      role: 'user',
      content: `That answer could not be used: ${problem}. Send the whole corrected JSON again.`,
    },
  ];
  turn.tools = undefined;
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
