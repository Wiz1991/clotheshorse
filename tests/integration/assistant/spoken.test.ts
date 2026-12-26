// Talking without looking at the screen: what the model is told, answering "Which one?" in words, and taking something back.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { as } from '../../../server/core/user.ts';
import type { ChatMessage } from '../../../shared/types.ts';
import {
  type AssistantServices,
  converse,
  startAssistantServices,
} from '../../fixtures/assistant.ts';
import { DESCRIBED_CLOTHES } from '../../fixtures/assistant-clothes.ts';
import { messagesOf } from '../../fixtures/conversation.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';

let services: AssistantServices;
let dresser: TestDresser;

const TEES = [
  { id: 'spoken-black', name: 'Boxy tee', colour: 'Black', hex: '#111111' },
  { id: 'spoken-white', name: 'Boxy tee', colour: 'White', hex: '#fafafa' },
];

beforeAll(async () => {
  services = await startAssistantServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  services.prepare();
  withEnv({ ANTHROPIC_API_KEY: 'fake' });
  dresser = await startDresser({ modules: ['chat'] });
  const { store } = dresser.server;
  const [example] = DESCRIBED_CLOTHES;
  as('owner', () =>
    store.change(() => {
      for (const tee of TEES) {
        store.put('item', { ...example, type: 'tee', brand: 'Acme', look: '', labels: {}, ...tee });
      }
    }),
  );
});
afterEach(() => dresser.close());

const speak = (text: string) => converse(dresser, text, { spoken: true });
const isThere = async (id: string) => (await dresser.state()).items.some(item => item.id === id);
const lastContext = () => JSON.stringify(services.ai.calls.at(-1)!.text);
const lastResult = () => services.ai.calls.at(-1)!.results.at(-1)!.output;

/** "Delete the boxy tee", of which there are two. */
async function askWhichToDelete() {
  const pieces = [{ words: 'the boxy tee', ids: TEES.map(tee => tee.id) }];
  services.usesThenSays([{ name: 'delete_clothes', input: { pieces } }], 'The black or the white?');
  return speak('I threw away the boxy tee');
}
const answer = (garment: string | null) =>
  services.usesThenSays([{ name: 'answer_which_one', input: { garment } }], 'Done.');

describe('What the model is told', () => {
  it('knows that it is heard, only when it was spoken', async () => {
    services.script(() => 'Fine.');
    await speak('What is clean?');
    expect(lastContext()).toContain('said this out loud');

    await converse(dresser, 'What is clean?');
    expect(lastContext()).not.toContain('said this out loud');
  });

  it('gets the names to read out instead of pointing at pictures', async () => {
    await askWhichToDelete();

    expect(
      lastResult()
        .garments.map((one: { id: string }) => one.id)
        .sort(),
    ).toEqual(TEES.map(tee => tee.id).sort());
    expect(await isThere('spoken-black')).toBe(true);
  });
});

describe('"Which one?" answered in words', () => {
  it('does what was asked for, and the question is closed', async () => {
    await askWhichToDelete();
    answer('spoken-black');

    const reply = await speak('the black one');

    expect(lastContext()).toContain('Still waiting to hear which one');
    expect(reply.done?.text).toBe('Deleted');
    expect(await isThere('spoken-black')).toBe(false);
    expect(await isThere('spoken-white')).toBe(true);
    const changed = reply.chunks.find(chunk => chunk.type === 'data-changed')!.data as ChatMessage;
    expect(changed.parts.find(part => part.type === 'data-ask')).toMatchObject({
      data: { state: 'done' },
    });
    const kept = await messagesOf(dresser);
    expect(JSON.stringify(kept)).not.toContain('"state":"open"');
  });

  it('takes the place in the row as an answer', async () => {
    const { ask } = await askWhichToDelete();
    const second = ask!.groups[0].ids[1];
    answer(second);

    await speak('the second one');

    expect(await isThere(second)).toBe(false);
  });

  it('deletes nothing on the word of the model alone', async () => {
    await askWhichToDelete();
    answer('spoken-white');

    await speak('the black one');

    expect(lastResult().not_done).toContain('not certain');
    expect(await isThere('spoken-white')).toBe(true);
    expect(await isThere('spoken-black')).toBe(true);
  });

  it('none of them changes nothing', async () => {
    await askWhichToDelete();
    answer(null);

    await speak('neither');

    expect(lastResult()).toEqual({ nothing_was_changed: true });
    expect(await isThere('spoken-black')).toBe(true);
  });
});

describe('Undo in words', () => {
  it('takes back what was done last', async () => {
    await askWhichToDelete();
    answer('spoken-black');
    await speak('the black one');
    services.usesThenSays([{ name: 'undo', input: { done: null } }], 'The black tee is back.');

    const reply = await speak('no, undo that');

    expect(await isThere('spoken-black')).toBe(true);
    expect(reply.chunks.some(chunk => chunk.type === 'data-changed')).toBe(true);
    expect(JSON.stringify(await messagesOf(dresser))).toContain('"undone":true');
  });

  it('says so when there is nothing', async () => {
    services.usesThenSays([{ name: 'undo', input: { done: null } }], 'There is nothing to undo.');

    await speak('undo');

    expect(lastResult().error).toContain('nothing to undo');
  });
});

it('stops listening when the person is done', async () => {
  services.usesThenSays([{ name: 'stop_listening', input: {} }], 'Okay.');

  const reply = await speak("that's all");

  expect(reply.chunks.some(chunk => chunk.type === 'data-end')).toBe(true);
});
