// For the tests of a whole conversation: the services behind the assistant as stand-ins, and an answer taken apart the way the page does it.
import type { ChatAsk, ChatCard, ChatDone, ChatMessage } from '../../shared/types.ts';
import { type Call, type Say, startFakeAI } from '../fakes/ai.ts';
import { startFakeWeather } from '../fakes/weather.ts';
import { setClock } from './december.ts';
import { withEnv } from './environment.ts';
import { NOW } from './wardrobe.ts';

const NO_MODEL = {
  ANTHROPIC_API_KEY: undefined,
  OPENAI_API_KEY: undefined,
  GEMINI_API_KEY: undefined,
  OPENROUTER_API_KEY: undefined,
  AI_PROVIDER: undefined,
  AI_MODEL: undefined,
  AI_BASE_URL: undefined,
  DRESSER_MONTHLY_BUDGET_USD: undefined,
  ALLOWED_EMAILS: undefined,
};

/** Starts the stand-ins for the model and the weather. Call prepare() in beforeEach, before startDresser(), and close() in afterAll. */
export async function startAssistantServices() {
  const weather = await startFakeWeather();
  const ai = await startFakeAI();
  return {
    ai,
    sky: weather.sky,
    /** No key, no limit, 14 degrees and dry, and the clock at NOW, until the end of the test. */
    prepare: () => {
      withEnv({
        ...NO_MODEL,
        ...ai.env,
        OPEN_METEO_BASE_URL: weather.url,
        GEOCODE_BASE_URL: weather.url,
      });
      setClock(NOW);
      ai.calls.length = 0;
      ai.odd.length = 0;
      ai.seen.length = 0;
      ai.slow = 0;
      Object.assign(weather.sky, { temp: 14, rain: 0, past: 15, pastRain: 0, down: false });
    },
    /** What the model does at each step of an answer. */
    script: (step: (call: Call) => Say | string) => {
      ai.answers.chat = step;
    },
    /** The model uses these tools at once, and then says this. */
    usesThenSays: (tools: ToolUse[], words: string) => {
      ai.answers.chat = (call: Call) => (call.results.length ? words : { use: tools });
    },
    close: async () => {
      await weather.close();
      await ai.close();
    },
  };
}
export type AssistantServices = Awaited<ReturnType<typeof startAssistantServices>>;
export interface ToolUse {
  name: string;
  input: unknown;
}

/** One piece of an answer, as it travels. */
export interface Chunk {
  type: string;
  [detail: string]: any;
}
export interface FullReply {
  status: number;
  /** The code of a refusal. */
  code?: string;
  /** What came over the wire, letter for letter. */
  raw: string;
  chunks: Chunk[];
  text: string;
  /** The sentences about what is being done right now. */
  steps: string[];
  cards: ChatCard[];
  done?: ChatDone;
  ask?: ChatAsk;
  error: string;
}

export const chunksIn = (raw: string): Chunk[] =>
  raw
    .split('\n\n')
    .filter(line => line.startsWith('data: {'))
    .map(line => JSON.parse(line.slice('data: '.length)));

/** Whoever is signed in: startDresser(), or somebody else from clientWith(). */
interface Speaker {
  post: (url: string, body?: unknown) => Promise<{ status: number; body: any; text?: string }>;
}

/** Says something and reads the whole answer. */
export async function converse(
  speaker: Speaker,
  text: string,
  more: { about?: string } = {},
): Promise<FullReply> {
  const response = await speaker.post('/api/chat', { text, ...more });
  const { body } = response;
  const raw = response.text ?? (typeof body === 'string' ? body : JSON.stringify(body));
  const chunks = response.status === 200 ? chunksIn(raw) : [];
  const dataOf = (type: string) => chunks.filter(one => one.type === type).map(one => one.data);
  return {
    status: response.status,
    code: body?.code,
    raw,
    chunks,
    text: chunks.flatMap(one => (one.type === 'text-delta' ? [one.delta] : [])).join(''),
    steps: dataOf('data-step').map(step => step.text),
    cards: dataOf('data-card'),
    done: dataOf('data-done')[0],
    ask: dataOf('data-ask')[0],
    error: chunks.find(one => one.type === 'error')?.errorText ?? '',
  };
}

/** What a kept message says was done. */
export const doneIn = (message: ChatMessage): ChatDone => {
  const part = message.parts.find(one => one.type === 'data-done');
  if (part?.type !== 'data-done') {
    throw new Error('Nothing was done in this message');
  }
  return part.data;
};
