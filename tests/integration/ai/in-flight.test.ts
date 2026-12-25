// OpenRouter answers 402 when several requests at once have set aside all the credit there is.
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ask } from '../../../server/ai/language.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { startHttpServer } from '../../fixtures/http-server.ts';

let dresser: TestDresser;
let router: Awaited<ReturnType<typeof startHttpServer>>;
let questions: number;

afterEach(async () => {
  await dresser.close();
  await router.close();
});

/** An OpenRouter that turns the first questions down, and answers after that. */
async function startRouter(refusals: number, reason: string, retryAfter: string) {
  questions = 0;
  router = await startHttpServer((request, response) => {
    request.resume();
    if (request.method === 'GET') {
      response.writeHead(404).end();
      return;
    }
    questions++;
    const isRefused = questions <= refusals;
    response.writeHead(isRefused ? 402 : 200, {
      'content-type': 'application/json',
      ...(isRefused && { 'retry-after': retryAfter }),
    });
    response.end(JSON.stringify(isRefused ? refusal(reason) : ANSWER));
  });
  withEnv({
    AI_PROVIDER: 'openrouter',
    AI_MODEL: undefined,
    OPENROUTER_API_KEY: 'fake',
    OPENROUTER_BASE_URL: `${router.url}/v1`,
  });
  dresser = await startDresser();
}
const refusal = (reason: string) => ({
  error: { code: 402, message: 'Insufficient credits', metadata: { reason } },
});
const ANSWER = {
  id: 'one',
  object: 'chat.completion',
  created: 1,
  model: 'some/model',
  choices: [
    {
      index: 0,
      finish_reason: 'stop',
      message: { role: 'assistant', content: '{"name":"Shirt"}' },
    },
  ],
  usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15, cost: 0.001 },
};
const askForName = () =>
  ask(dresser.server, { what: 'x', text: 'Hello', schema: z.object({ name: z.string() }) });

const IN_FLIGHT = 'in_flight_budget_exhausted';

describe('a refusal because of other requests that are running', () => {
  it('is tried again after the time OpenRouter names', async () => {
    await startRouter(1, IN_FLIGHT, '1');
    const startedAt = performance.now();

    const answer = await askForName();

    expect(answer).toEqual({ name: 'Shirt' });
    expect(questions).toBe(2);
    expect(performance.now() - startedAt).toBeGreaterThan(950);
  });

  it('is given up after four tries, as a busy service and not as one without credit', async () => {
    await startRouter(99, IN_FLIGHT, '0');

    await expect(askForName()).rejects.toMatchObject({ status: 502, code: 'ai_down' });

    expect(questions).toBe(4);
  });

  it('is not waited for when that takes too long', async () => {
    await startRouter(99, IN_FLIGHT, '3600');

    await expect(askForName()).rejects.toMatchObject({ status: 502, code: 'ai_down' });

    expect(questions).toBe(1);
  });
});

it('does not try again when the account has no credit', async () => {
  await startRouter(99, 'insufficient_credits', '0');

  await expect(askForName()).rejects.toMatchObject({ status: 402, code: 'ai_used_up' });

  expect(questions).toBe(1);
});
