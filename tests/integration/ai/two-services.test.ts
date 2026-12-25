// Several services in AI_PROVIDER: who is asked for what, and what happens when the account of one of them is empty.
import { tool } from 'ai';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { abilities, report, where } from '../../../server/ai/abilities.ts';
import type { Job } from '../../../server/ai/jobs.ts';
import { budget, defineAgent, talk } from '../../../server/ai/language.ts';
import { wanted } from '../../../server/ai/models.ts';
import type { Odd } from '../../fakes/ai.ts';
import { type AgentService, answers, startAgentService, uses } from '../../fixtures/agents.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';

const NO_CREDIT: Odd = {
  status: 400,
  type: 'invalid_request_error',
  message:
    'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.',
};

let service: AgentService;
let dresser: TestDresser;
let keys = 0;

beforeEach(async () => {
  service = await startAgentService('anthropic');
  dresser = await startDresser();
  withEnv({
    // an account that turned us down is remembered by its key
    ANTHROPIC_API_KEY: `fake-${++keys}`,
    OPENROUTER_API_KEY: `fake-${keys}`,
    AI_PROVIDER: 'anthropic, openrouter',
  });
});
afterEach(async () => {
  await dresser.close();
  await service.close();
});

const anAgent = (job: Job, isWeb = false) =>
  defineAgent({
    name: 'some-job',
    job,
    instructions: '',
    prompt: (text: string) => ({ text }),
    output: z.object({ name: z.string() }),
    ...(isWeb && { web: { maxUses: 1 } }),
    limits: { usd: 1, steps: 3 },
  });
const run = async (job: Job, isWeb?: boolean) => {
  const agent = anAgent(job, isWeb);
  service.script(agent, answers({ name: 'Shirt' }));
  return agent.run(dresser.server, 'Hello');
};
const asked = () => service.fake.calls.map(({ from, model }) => `${from}:${model}`);
const chat = async () => {
  service.fake.answers.chat = { say: 'Hello.' };
  let said = '';
  const pieces = talk(dresser.server, {
    what: 'chat',
    system: 'Be brief.',
    messages: [{ role: 'user', content: 'Hello' }],
    tools: {},
    limits: { usd: 1, steps: 12 },
    signal: new AbortController().signal,
  });
  for await (const { text } of pieces) {
    said += text;
  }
  return said;
};

describe('Anthropic with OpenRouter behind it', () => {
  it.each<[Job, string]>([
    ['label', 'anthropic:claude-haiku-5-5'],
    ['look', 'anthropic:claude-sonnet-5-6'],
    ['find', 'anthropic:claude-sonnet-5-6'],
    ['think', 'anthropic:claude-sonnet-5-6'],
    ['search', 'openrouter:google/gemini-3.5-flash-lite'],
  ])('gives %s to %s', async (job, model) => {
    await run(job, job === 'search');

    expect(asked()).toEqual([model]);
  });

  it('talks on Anthropic', async () => {
    expect(await chat()).toBe('Hello.');
    expect(asked()).toEqual(['anthropic:claude-sonnet-5-6']);
  });

  it('names both before a photo is sent', () => {
    expect(where().read).toBe('Anthropic or OpenRouter');
    expect(abilities()).toMatchObject({ read: true, search: true });
  });

  it('is OpenRouter alone without the key for Anthropic', async () => {
    withEnv({ ANTHROPIC_API_KEY: undefined });
    const warnings: string[] = [];

    await run('think');
    report({ info: () => {}, warn: (text: string) => warnings.push(text) });

    expect(asked()).toEqual(['openrouter:anthropic/claude-sonnet-5.6']);
    expect(where().read).toBe('OpenRouter');
    expect(warnings.join()).toMatch(/ANTHROPIC_API_KEY is empty\. The others/);
  });

  it('uses AI_MODEL for everything, as a model of the first one', async () => {
    withEnv({ AI_MODEL: 'claude-opus-5-6' });

    await run('search', true);

    expect(asked()).toEqual(['anthropic:claude-opus-5-6']);
  });

  it('is off when none of them has a key', () => {
    withEnv({ ANTHROPIC_API_KEY: undefined, OPENROUTER_API_KEY: undefined });

    expect(wanted('AI').bad).toMatch(/ANTHROPIC_API_KEY is empty.*OPENROUTER_API_KEY is empty/);
    expect(abilities()).toMatchObject({ read: false });
  });
});

describe('an account that is empty', () => {
  it.each<[string, Odd]>([
    ['no credit is left', NO_CREDIT],
    [
      'its own limit is reached',
      { status: 400, message: 'You have reached your specified API usage limits.' },
    ],
    ['the key is wrong', { status: 401, message: 'invalid x-api-key' }],
  ])('hands the question on when %s, and is left alone for a while', async (_why, odd) => {
    service.failNext(odd);

    expect(await run('think')).toEqual({ name: 'Shirt' });
    await run('think');

    expect(asked()).toEqual([
      'anthropic:claude-sonnet-5-6',
      'openrouter:anthropic/claude-sonnet-5.6',
      'openrouter:anthropic/claude-sonnet-5.6',
    ]);
  });

  it('hands a conversation on', async () => {
    service.failNext(NO_CREDIT);

    expect(await chat()).toBe('Hello.');
    expect(asked()).toEqual([
      'anthropic:claude-sonnet-5-6',
      'openrouter:anthropic/claude-sonnet-5.6',
    ]);
  });

  it('hands a search on to Anthropic when it is the one at OpenRouter', async () => {
    service.failNext({ status: 402, message: 'Insufficient credits' });

    await run('search', true);

    expect(asked()).toEqual([
      'openrouter:google/gemini-3.5-flash-lite',
      'anthropic:claude-sonnet-5-6',
    ]);
  });

  it('is said when all of them are empty', async () => {
    service.failNext(NO_CREDIT, { status: 402, message: 'Insufficient credits' });

    await expect(run('think')).rejects.toMatchObject({ code: 'ai_off' });
  });

  it('does not start again after a tool was used', async () => {
    let used = 0;
    const agent = defineAgent({
      name: 'with-tools',
      job: 'think',
      instructions: '',
      prompt: (text: string) => ({ text }),
      output: z.object({ name: z.string() }),
      tools: () => ({
        look: tool({
          description: 'Looks',
          inputSchema: z.object({}),
          execute: () => {
            used++;
            service.failNext(NO_CREDIT);
            return 'nothing';
          },
        }),
      }),
      limits: { usd: 1, steps: 4 },
    });
    service.script(agent, uses('look', {}), answers({ name: 'Shirt' }));

    await expect(agent.run(dresser.server, 'Hello')).rejects.toMatchObject({ code: 'ai_off' });
    expect(used).toBe(1);
  });

  it('is not what a busy service is', async () => {
    service.failNext({ status: 422, message: 'too long' });

    await expect(run('think')).rejects.toMatchObject({ code: 'unreadable' });
    expect(asked()).toEqual(['anthropic:claude-sonnet-5-6']);
  });
});

describe('the monthly limit', () => {
  it('counts both services together, and stops both', async () => {
    await run('think');
    const afterClaude = budget(dresser.server).spent;
    await run('search', true);
    const afterBoth = budget(dresser.server).spent;

    expect(afterClaude).toBeGreaterThan(0);
    expect(afterBoth).toBeGreaterThan(afterClaude);

    withEnv({ DRESSER_MONTHLY_BUDGET_USD: String(afterBoth) });
    await expect(run('think')).rejects.toMatchObject({ code: 'budget' });
    await expect(run('search', true)).rejects.toMatchObject({ code: 'budget' });
  });
});
