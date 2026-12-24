// "Dinner on Friday": what somebody asks for in their own words.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { december, setClock } from '../../fixtures/december.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { NOW } from '../../fixtures/wardrobe.ts';

let dresser: TestDresser;
let ai: FakeAI;

beforeEach(async () => {
  setClock(NOW);
  ai = await startFakeAI();
  ai.answers.ask = { occasion: 'smart', dayOffset: 2, hour: 20, feel: 'cold' };
  withEnv({ ANTHROPIC_BASE_URL: ai.url, ANTHROPIC_API_KEY: 'fake' });
  dresser = await startDresser({ modules: ['planner'] });
});
afterEach(async () => {
  await dresser.close();
  await ai.close();
});

describe('a request for an outfit', () => {
  const askFor = (text: string) => dresser.post('/api/ask', { text });

  it('is understood by the rules, without a model', async () => {
    const answer = await askFor('dinner on friday at 8, -2 degrees');

    expect(answer.body.data).toMatchObject({
      occ: 'smartcasual',
      at: december(25, 20),
      temp: -2,
    });
    expect(ai.calls).toHaveLength(0);
  });

  it('goes to the model when the rules find no occasion', async () => {
    const answer = await askFor('my cousin is getting married');

    expect(answer.body.data).toMatchObject({ occ: 'smart', at: december(24, 20), temp: 4 });
    expect(ai.calls).toHaveLength(1);
  });

  it('still gets the answer of the rules when the model fails', async () => {
    ai.odd.push({ status: 400 });

    const answer = await askFor('something nice');

    expect(answer.body.data).toMatchObject({ occ: null, at: null });
  });

  it('is refused when it is empty', async () => {
    expect((await askFor(' ')).status).toBe(400);
  });
});
