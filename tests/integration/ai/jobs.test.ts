// Which model a job goes to, and how it is asked.
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { chosenFor, type Job } from '../../../server/ai/jobs.ts';
import { ask, defineAgent, talk } from '../../../server/ai/language.ts';
import type { Service } from '../../fakes/ai.ts';
import { type AgentService, answers, startAgentService } from '../../fixtures/agents.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';

let service: AgentService;
let dresser: TestDresser;

async function start(name: Service) {
  service = await startAgentService(name);
  dresser = await startDresser();
}
afterEach(async () => {
  await dresser.close();
  await service.close();
});

const anAgent = (job: Job) =>
  defineAgent({
    name: 'some-job',
    job,
    instructions: '',
    prompt: (text: string) => ({ text }),
    output: z.object({ name: z.string(), size: z.string().optional() }),
    limits: { usd: 1, steps: 2 },
  });
async function modelFor(job: Job) {
  const agent = anAgent(job);
  service.script(agent, answers({ name: 'Shirt', size: null }));
  await agent.run(dresser.server, 'Hello');
  return service.sentTo(agent)[0];
}

describe('the model for a job', () => {
  it.each<[Service, Job, string]>([
    ['openrouter', 'label', 'anthropic/claude-haiku-5.5'],
    ['openrouter', 'look', 'google/gemini-3.5-flash-lite'],
    ['openrouter', 'find', 'google/gemini-3.5-flash-lite'],
    ['openrouter', 'search', 'google/gemini-3.5-flash-lite'],
    ['openrouter', 'think', 'anthropic/claude-sonnet-5.6'],
    ['anthropic', 'label', 'claude-haiku-5-5'],
    ['anthropic', 'look', 'claude-sonnet-5-6'],
    ['gemini', 'label', 'gemini-helium'],
    ['gemini', 'look', 'gemini-3.5-flash-lite'],
    ['gemini', 'find', 'gemini-3.5-flash-lite'],
    ['gemini', 'search', 'gemini-3.5-flash-lite'],
    ['openai', 'label', 'gpt-6.2-sol'],
  ])('of %s for %s is %s', async (name, job, model) => {
    await start(name);

    const call = await modelFor(job);

    expect(call.model).toBe(model);
  });

  it('is the one in AI_MODEL for everything', async () => {
    await start('anthropic');
    withEnv({ AI_PROVIDER: 'anthropic', AI_MODEL: 'claude-opus-5-6' });

    const call = await modelFor('label');

    expect(call.model).toBe('claude-opus-5-6');
  });

  it('stays the usual one when only that can do what is needed', async () => {
    await start('openrouter');
    // fills the list of OpenRouter, in which the smaller model is missing
    await modelFor('think');

    expect(chosenFor('label', { pdf: true })?.model).toBe('anthropic/claude-sonnet-5.6');
    expect(chosenFor('label')?.model).toBe('anthropic/claude-haiku-5.5');
  });

  it('is the usual one for a question without a job', async () => {
    await start('anthropic');
    service.fake.answers.mail = { name: 'Shirt' };

    await ask(dresser.server, {
      what: 'mail',
      text: 'Hello',
      schema: z.object({ name: z.string() }),
    });

    expect(service.fake.calls[0].model).toBe('claude-sonnet-5-6');
  });

  it('thinks harder when the job is to think', async () => {
    await start('openai');

    const thinking = await modelFor('think');
    const looking = await modelFor('look');

    expect(thinking.body.reasoning.effort).toBe('medium');
    expect(looking.model).toBe('gpt-6.2-sol');
  });
});

it('asks Claude 5.5 for every field, as newer ones', async () => {
  await start('anthropic');

  const call = await modelFor('label');

  expect(call.body.output_config.format.schema.required).toEqual(['name', 'size']);
});

describe('a run of several steps on Claude', () => {
  const CACHED = { type: 'ephemeral' };
  async function conversation() {
    const pieces = talk(dresser.server, {
      what: 'chat',
      system: 'Be brief.',
      messages: [{ role: 'user', content: 'Hello' }],
      tools: {},
      limits: { usd: 1, steps: 12 },
      signal: new AbortController().signal,
    });
    for await (const _piece of pieces) {
      // only what was sent matters
    }
    return service.fake.calls.find(call => call.what === 'chat')!.body;
  }

  it.each(['anthropic', 'openrouter'] as const)(
    'keeps what every step repeats, in a conversation on %s',
    async name => {
      await start(name);

      expect((await conversation()).cache_control).toEqual(CACHED);
    },
  );

  it('does not ask that of another maker behind OpenRouter', async () => {
    await start('openrouter');
    withEnv({ AI_PROVIDER: 'openrouter', AI_MODEL: 'openai/gpt-6-luna' });

    expect((await conversation()).cache_control).toBeUndefined();
  });
});
