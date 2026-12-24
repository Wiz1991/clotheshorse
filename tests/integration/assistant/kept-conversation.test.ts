// What becomes of a conversation: it is kept for each person, an answer goes on without the page, and none of it is in the log.
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { as } from '../../../server/core/user.ts';
import type { ChatMessage } from '../../../shared/types.ts';
import {
  type AssistantServices,
  chunksIn,
  converse,
  startAssistantServices,
} from '../../fixtures/assistant.ts';
import { TRAVEL_CLOTHES } from '../../fixtures/assistant-clothes.ts';
import { messagesOf } from '../../fixtures/conversation.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { plansLisbon, WORDS_ABOUT_LISBON } from '../../fixtures/lisbon.ts';
import { pause } from '../../fixtures/wait.ts';

let services: AssistantServices;
let dresser: TestDresser;

beforeAll(async () => {
  services = await startAssistantServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  services.prepare();
  withEnv({ ANTHROPIC_API_KEY: 'fake' });
  services.script(plansLisbon);
  dresser = await startDresser({ modules: ['planner', 'chat'] });
  const { store } = dresser.server;
  as('owner', () =>
    store.change(() => TRAVEL_CLOTHES.forEach(garment => store.put('item', garment))),
  );
});
afterEach(() => dresser.close());

const withoutModel = () => withEnv({ ANTHROPIC_API_KEY: undefined });
const say = (text: string) => converse(dresser, text);
const isBusy = async () => (await dresser.get('/api/chat')).body.data.busy as boolean;

describe('The conversation', () => {
  it('is there after a reload', async () => {
    await say('Lisbon');

    expect(await isBusy()).toBe(false);
    const messages = await messagesOf(dresser);
    expect(messages).toMatchObject([
      { role: 'user', parts: [{ type: 'text', text: 'Lisbon' }] },
      {
        role: 'assistant',
        parts: expect.arrayContaining([
          { type: 'text', text: WORDS_ABOUT_LISBON },
          expect.objectContaining({ type: 'data-card' }),
        ]),
      },
    ]);
    expect(JSON.stringify(messages)).not.toContain('merino');
    expect(JSON.stringify(await dresser.state())).not.toContain('to save room');
  });

  it('is gone once it is cleared', async () => {
    await say('Lisbon');

    expect((await dresser.delete('/api/chat')).status).toBe(200);

    expect(await messagesOf(dresser)).toEqual([]);
  });

  it('does not grow for ever', async () => {
    withoutModel();
    const longPast = Array.from(
      { length: 200 },
      (_, index): ChatMessage => ({
        id: `m${index}`,
        role: index % 2 ? 'assistant' : 'user',
        parts: [{ type: 'text', text: 'x'.repeat(900) }],
      }),
    );
    dresser.server.store.setKv('chat', { messages: longPast });

    await say('dinner Friday at 8');

    const messages = await messagesOf(dresser);
    expect(messages.length).toBeLessThanOrEqual(80);
    expect(messages[0].role).toBe('user');
    expect(messages.at(-1)!.parts[0]).toEqual({ type: 'text', text: 'Planned.' });
  });
});

describe('An answer that is still being made', () => {
  let address: string;

  beforeEach(async () => {
    services.ai.slow = 5;
    const { app } = dresser.server;
    await app.listen({ port: 0, host: '127.0.0.1' });
    address = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}/api/chat`;
  });
  const headers = () => ({
    cookie: dresser.cookie,
    'x-dresser': '1',
    'content-type': 'application/json',
  });
  const send = (text: string, signal?: AbortSignal) =>
    fetch(address, { method: 'POST', headers: headers(), body: JSON.stringify({ text }), signal });
  const pickUp = () => fetch(`${address}/stream`, { headers: headers() });

  it('goes on without the page, and can be picked up again', async () => {
    const page = new AbortController();
    const response = await send('Lisbon', page.signal);
    await response.body!.getReader().read();
    page.abort();
    expect(await isBusy()).toBe(true);
    expect((await say('and another')).code).toBe('busy');

    const chunks = chunksIn(await (await pickUp()).text());

    expect(chunks[0].type).toBe('start');
    expect(chunks.at(-1)!.type).toBe('finish');
    expect(await isBusy()).toBe(false);
    expect((await dresser.state()).trips).toHaveLength(1);
    expect((await pickUp()).status).toBe(204);
  });

  it('can be stopped, and keeps what was said until then', async () => {
    services.script(() => 'A long story. '.repeat(200));
    const answer = send('tell me').then(response => response.text());
    await vi.waitFor(() => expect(services.ai.calls).toHaveLength(1));
    await pause(60);

    await dresser.post('/api/chat/stop');

    expect(chunksIn(await answer).at(-1)!.type).toBe('abort');
    expect(await isBusy()).toBe(false);
    const kept = (await messagesOf(dresser)).at(-1)!;
    expect(kept.role).toBe('assistant');
    expect(JSON.stringify(kept).length).toBeLessThan(2500);
  });
});

describe('What does not fit', () => {
  beforeEach(withoutModel);

  it('is refused in words when it is too long', async () => {
    expect((await say('x'.repeat(3000))).raw).toContain('too long');
  });

  it('is refused when nothing was said', async () => {
    expect((await say('  ')).status).toBe(400);
  });

  it('answers a message that never arrived, also when it is the first', async () => {
    const answer = await dresser.post('/api/chat', { again: true, text: 'hello' });

    expect(answer.status).toBe(200);
  });

  it('is refused when there is nothing to try again', async () => {
    expect((await dresser.post('/api/chat', { again: true })).body.code).toBe('empty');
  });
});

it('Nothing that was said is in the log', async () => {
  const logged: string[] = [];
  const { log } = dresser.server;
  for (const level of ['info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(log, level).mockImplementation((...entry: unknown[]) => {
      logged.push(JSON.stringify(entry));
    });
  }

  await say('Lisbon with my secret lover');
  services.ai.odd.push({ status: 400, message: 'you sent: secret lover' });
  await say('the secret lover again');
  withoutModel();
  await say('dinner with the secret lover on Friday');

  expect(logged.length).toBeGreaterThan(0);
  expect(logged.join('\n')).not.toMatch(/lover|merino|Lisbon|Jeans and/i);
});
