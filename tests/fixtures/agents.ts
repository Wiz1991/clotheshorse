// For the test of an agent: a stand-in service on this machine, what it answers to each agent, and what it was sent.
import type { Agent } from '../../server/ai/language.ts';
import { type Call, type Odd, type Say, type Service, startFakeAI } from '../fakes/ai.ts';
import { withEnv } from './environment.ts';

type AnyAgent = Pick<Agent<never, unknown>, 'name'>;
/** What the model does in one step: it answers, or it uses tools first. */
export type ModelStep = Say & { toJSON?: () => unknown };

/** The model answers with this. */
export const answers = (answer: unknown): ModelStep => ({
  // the stand-in takes words from a run with tools, and the answer itself from one without
  say: JSON.stringify(answer),
  toJSON: () => answer,
});
/** The model uses a tool of the agent. */
export const uses = (name: string, input: unknown): ModelStep => ({ use: [{ name, input }] });

const NOTHING_SET_UP = {
  AI_PROVIDER: undefined,
  AI_MODEL: undefined,
  AI_BASE_URL: undefined,
  AI_API_KEY: undefined,
  ANTHROPIC_API_KEY: undefined,
  OPENAI_API_KEY: undefined,
  GEMINI_API_KEY: undefined,
  OPENROUTER_API_KEY: undefined,
  DRESSER_MONTHLY_BUDGET_USD: undefined,
};

/** Starts the stand-in and sets the environment up for this service alone, until the end of the test. Call it before startDresser(), and close() in afterEach. */
export async function startAgentService(service: Service = 'anthropic') {
  const fake = await startFakeAI();
  withEnv({ ...NOTHING_SET_UP, ...fake.env });
  withEnv(
    service === 'other'
      ? { AI_BASE_URL: fake.home, AI_MODEL: 'llama-4' }
      : { [`${service.toUpperCase()}_API_KEY`]: 'fake' },
  );
  const sentTo = (agent: AnyAgent): Call[] => fake.calls.filter(call => call.what === agent.name);

  return {
    fake,
    /** What the model does at each step of this agent. The last one is repeated. */
    script: (agent: AnyAgent, ...steps: ModelStep[]) => {
      let next = 0;
      fake.answers[agent.name] = () => steps[Math.min(next++, steps.length - 1)];
    },
    /** The next request gets this instead, whichever agent sends it: an error, another way to stop, or raw text. */
    failNext: (...failures: Odd[]) => fake.odd.push(...failures),
    /** Everything this agent sent, oldest first: model, text, system, images, pdfs, web, and in `results` what its tools returned. */
    sentTo,
    close: fake.close,
  };
}
export type AgentService = Awaited<ReturnType<typeof startAgentService>>;
