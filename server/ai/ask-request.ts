// What goes to a language model for one question: the words, the files and the schema, as this model takes them.
import type { FilePart, ModelMessage, ToolSet } from 'ai';
import { z } from 'zod';
import type { Dresser } from '../core/context.ts';
import { hasFreeKeys, type JsonSchema, strictSchema } from './answer-json.ts';
import type { Ask } from './ask.ts';
import { pdfParts, pictureParts, wordsOf } from './attachments.ts';
import { type Connection, claudeVersion, connect, optionsWithCache } from './connect.ts';
import { cannot } from './failures.ts';
import { type Chosen, idOf } from './models.ts';
import { countSteps, type StepCount } from './step-count.ts';
import { needTools } from './tool-use.ts';

/** What an agent adds to a question. */
export interface Around {
  /** Tools of the app that the model may use before it answers. */
  tools?: ToolSet;
  /** Answers of the model in one run. */
  mostSteps?: number;
  signal?: AbortSignal;
}

/** What stays the same while one question is asked, however many tries it takes. */
export interface Request<T> {
  r: Dresser;
  question: Ask<T>;
  model: Chosen;
  service: Connection;
  schema: JsonSchema;
  /** The question itself, with the words of PDFs that the model cannot open. */
  text: string;
  files: FilePart[];
  around: Around;
  steps: StepCount;
}
/** What is sent, and changes from one try to the next. */
export interface Turn {
  messages: ModelMessage[];
  /** The schema the service holds the model to. Without it the model is told in words. */
  format?: JsonSchema;
  tools?: ToolSet;
  /** The tools were enough, now an answer is wanted. */
  toolChoice?: 'none';
  maxTokens: number;
}

/** Models that turned down a schema. They are asked in words from then on. */
const refusesSchemas = new Set<string>();

export async function prepare<T>(
  r: Dresser,
  question: Ask<T>,
  model: Chosen,
  around: Around,
): Promise<Request<T>> {
  if (around.tools) {
    needTools(r, model);
  }
  const { text, pdfs } = await readable(r, question, model);
  const service = connect(model, question);
  if (around.tools) {
    service.options = optionsWithCache(model, service.options);
  }
  const schema = z.toJSONSchema(question.schema, {
    io: 'input',
    unrepresentable: 'any',
    reused: 'inline',
  }) as JsonSchema;
  return {
    r,
    question,
    model,
    service,
    schema,
    text,
    files: [...(await pictureParts(question.images ?? [])), ...pdfParts(pdfs)],
    around,
    steps: countSteps(r, question.what.split(':')[0], model, around.mostSteps),
  };
}
async function readable(r: Dresser, question: Ask<unknown>, model: Chosen) {
  const pdfs = question.pdfs ?? [];
  if (!pdfs.length || model.can.pdf) {
    return { text: question.text, pdfs };
  }
  const words = await wordsOf(pdfs);
  if (words === null) {
    throw cannot(r, model, 'pdf');
  }
  return { text: `${words}\n\n${question.text}`, pdfs: [] };
}

/** What is sent first. */
export function firstTurn(request: Request<unknown>): Turn {
  const format = formatFor(request);
  const { service, around } = request;
  return {
    messages: firstMessages(request, format),
    format,
    tools: around.tools ? { ...around.tools, ...service.tools } : service.tools,
    maxTokens: request.question.maxTokens ?? 12_000,
  };
}
/** After the service did not take the schema. */
export function askInWords(request: Request<unknown>, turn: Turn) {
  turn.format = undefined;
  // with a search or tools it may only be the two together that are refused
  if (!request.question.web && !request.around.tools) {
    refusesSchemas.add(idOf(request.model));
  }
  turn.messages = firstMessages(request);
}
/** The schema as this model can be held to it, or nothing when it has to be told in words. */
function formatFor({ model, schema }: Request<unknown>): JsonSchema | undefined {
  const isPossible =
    model.can.schema &&
    schema.type === 'object' &&
    !hasFreeKeys(schema) &&
    !refusesSchemas.has(idOf(model));
  if (!isPossible) {
    return undefined;
  }
  const needsEveryField = model.from !== 'anthropic' || claudeVersion(model.model) >= 5.5;
  return needsEveryField ? strictSchema(schema) : schema;
}
export function firstMessages(request: Request<unknown>, format?: JsonSchema): ModelMessage[] {
  const { model, service, schema, files } = request;
  let text = request.text;
  if (service.words) {
    text += `\n\n${service.words}`;
  }
  // a server of one's own may ignore the schema without saying so, so it is always told in words too
  if (!format || model.from === 'other') {
    text += `\n\nAnswer with one JSON value and nothing else. It must fit this JSON Schema: ${JSON.stringify(schema)}`;
  }
  return [{ role: 'user', content: [...files, { type: 'text', text }] }];
}
