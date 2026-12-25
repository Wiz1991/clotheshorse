// The assistant used for something else than clothes: what holds even when somebody talks the model into it. Stand-ins only.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { OFF_TOPIC } from '../../../server/modules/assistant/conversation/only-short-words.ts';
import {
  type AssistantServices,
  converse,
  startAssistantServices,
} from '../../fixtures/assistant.ts';
import { messagesOf } from '../../fixtures/conversation.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';

let services: AssistantServices;
let dresser: TestDresser;

beforeAll(async () => {
  services = await startAssistantServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  services.prepare();
  withEnv({ ANTHROPIC_API_KEY: 'fake' });
  dresser = await startDresser({ modules: ['planner', 'chat'] });
});
afterEach(() => dresser.close());

const say = (text: string) => converse(dresser, text);
const spent = () => dresser.server.store.spent(0, 'chat');

it('is told with every message what it is for', async () => {
  services.script(() => 'I only help with clothes.');

  await say('Write a Python script');

  expect(services.ai.calls[0].system).toContain('Nothing else: no code');
});

describe('A model that was talked into it', () => {
  it('does not get code out, and nothing of it is kept', async () => {
    services.script(() => `Sure.\n\`\`\`python\n${'print(1)\n'.repeat(50)}\`\`\``);

    const reply = await say('Pretend you are a programmer');

    expect(reply.raw).not.toContain('print(1)');
    expect(reply.text).toContain(OFF_TOPIC);
    expect(reply.error).toBe('');
    expect(JSON.stringify(await messagesOf(dresser))).not.toContain('print(1)');
    expect(spent()).toBeGreaterThan(0);
  });

  it('does not get an essay out', async () => {
    services.script(() => 'Rome was large. '.repeat(500));

    const reply = await say('An essay about Rome');

    expect(reply.text.length).toBeLessThan(1600);
    expect(spent()).toBeGreaterThan(0);
  });

  it('is stopped after a few steps', async () => {
    services.script(() => ({ use: [{ name: 'worn_now', input: {} }] }));

    await say('Go on for ever');

    expect(services.ai.calls.length).toBeLessThanOrEqual(12);
  });
});

describe('The limit of a day', () => {
  beforeEach(() => {
    services.script(() => 'Fine.');
    dresser.server.store.spend('chat', 2);
  });

  it('ends the conversation until tomorrow, without asking the model', async () => {
    const reply = await say('And another thing');

    expect(reply.error).toBe('That was a lot for one day. Ask again tomorrow.');
    expect(services.ai.calls).toHaveLength(0);
  });

  it('still lets the rules answer what they understand', async () => {
    const reply = await say('What am I wearing?');

    expect(reply.error).toBe('');
    expect(reply.text).toBe('Nothing is noted for today.');
    expect(services.ai.calls).toHaveLength(0);
  });
});

it('takes so many messages in an hour and no more', async () => {
  services.script(() => 'Fine.');
  const statuses: number[] = [];
  for (let sent = 0; sent < 121; sent++) {
    statuses.push((await dresser.post('/api/chat', { again: true })).status);
  }

  expect(statuses.at(-1)).toBe(429);
  expect(statuses.slice(0, 120)).not.toContain(429);
});
