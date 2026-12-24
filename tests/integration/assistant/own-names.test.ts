// "I call it my concert shirt": the name goes on the garment, only when the person said it, and the garment is found by it.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { as } from '../../../server/core/user.ts';
import { find } from '../../../shared/find.ts';
import { type Call, type FakeAI, type Say, startFakeAI } from '../../fakes/ai.ts';
import { say } from '../../fixtures/conversation.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

let ai: FakeAI;
let dresser: TestDresser;

beforeAll(async () => {
  ai = await startFakeAI();
});
afterAll(() => ai.close());
beforeEach(async () => {
  withEnv({ ...ai.env, ANTHROPIC_API_KEY: 'fake' });
  ai.calls.length = 0;
  dresser = await startDresser({ modules: ['chat'] });
  as('owner', () => {
    dresser.server.store.put(
      'item',
      anItem({ id: 'band', type: 'tee', name: 'Band tee', colour: 'Black', hex: '#222222' }),
    );
    dresser.server.store.put('item', anItem({ id: 'plain', type: 'shirt', name: 'Oxford shirt' }));
  });
});
afterEach(() => dresser.close());

const changeBandTee = (message: string, change: object, words = ['black band tee']) => {
  ai.answers.chat = (call: Call): Say | string =>
    call.results.length
      ? 'Saved.'
      : {
          use: [
            {
              name: 'change_clothes',
              input: { pieces: words.map(w => ({ words: w })), ...change },
            },
          ],
        };
  return say(dresser, message);
};
const callsOf = async (id: string) => (await dresser.item(id)).calls ?? [];

describe('A name of their own', () => {
  it('is saved on the garment, which is then found by it', async () => {
    await changeBandTee('I call the black band tee my concert shirt', {
      they_call_it: 'my concert shirt',
    });

    const { items } = await dresser.state();
    expect(await callsOf('band')).toEqual(['my concert shirt']);
    expect(find('my concert shirt', items)).toMatchObject({
      sure: true,
      hits: [{ item: { id: 'band' } }],
    });
  });

  it('is saved once, however often it is said', async () => {
    await changeBandTee('I call it my concert shirt', { they_call_it: 'my concert shirt' });

    await changeBandTee('I call it My Concert Shirt', { they_call_it: 'My Concert Shirt' });

    expect(await callsOf('band')).toEqual(['My Concert Shirt']);
  });

  it('can be undone and taken away again', async () => {
    const first = await changeBandTee('I call it my concert shirt', {
      they_call_it: 'my concert shirt',
    });
    await dresser.post('/api/chat/undo', { done: first.done!.id });
    const afterUndo = await callsOf('band');
    await changeBandTee('I call it my rave shirt', { they_call_it: 'my rave shirt' });

    await changeBandTee('do not call it my rave shirt', { no_longer_called: 'my rave shirt' });

    expect(afterUndo).toEqual([]);
    expect(await callsOf('band')).toEqual([]);
  });

  it('is refused when the person did not say it', async () => {
    await changeBandTee('what is the black band tee made of', { they_call_it: 'lucky charm' });

    expect(ai.calls.at(-1)!.results[0].output.error).toMatch(/did not call it that/);
    expect(await callsOf('band')).toEqual([]);
  });

  it('belongs to one garment only', async () => {
    await changeBandTee('I call them my concert shirt', { they_call_it: 'my concert shirt' }, [
      'black band tee',
      'oxford shirt',
    ]);

    expect(await callsOf('band')).toEqual([]);
    expect(await callsOf('plain')).toEqual([]);
  });
});
