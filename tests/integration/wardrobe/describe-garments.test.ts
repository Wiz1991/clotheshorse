// Every garment with a picture gets a sentence and labels to find it by, once, and never over the person's own words.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { shirt } from '../../fakes/drawn.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { anItem } from '../../fixtures/wardrobe.ts';

let dresser: TestDresser;
let ai: FakeAI;
const EMPTY = {
  says: [],
  logos: [],
  shows: [],
  shade: [],
  surface: [],
  wear: [],
  details: [],
  kinds: [],
};
const google = {
  n: 1,
  look: 'White tee with Google across the chest',
  styles: ['casual'],
  labels: { ...EMPTY, says: [{ text: 'Google', where: 'chest' }], kinds: ['company merch'] },
};

beforeEach(async () => {
  ai = await startFakeAI({ look: { garments: [google] } });
  withEnv({ ANTHROPIC_BASE_URL: ai.url, ANTHROPIC_API_KEY: 'fake' });
  dresser = await startDresser({ modules: ['describe'], jobs: true });
});
afterEach(async () => {
  await dresser.close();
  await ai.close();
});

async function described(details: Parameters<typeof anItem>[0] = {}) {
  const { store, media, jobs } = dresser.server;
  const front = (await media.save(await shirt(), 'front')).id;
  const item = anItem({ photos: { front }, ...details });
  store.change(() => store.put('item', item));
  jobs.add('item.look', {}, { key: 'item.look' });
  await dresser.jobsDone();
  return dresser.item(item.id);
}

describe('describing garments', () => {
  it('writes down the lettering, so that "the shirt that says Google" can be found', async () => {
    expect(await described()).toMatchObject({
      look: 'White tee with Google across the chest',
      labels: { says: [{ text: 'Google', where: 'chest' }], kinds: ['company merch'] },
    });
  });
  it('adds labels to a garment from before there were any, and keeps its sentence', async () => {
    const item = await described({ look: 'My favourite tee' });
    expect(item.look).toBe('My favourite tee');
    expect(item.labels?.says).toHaveLength(1);
  });
  it('does not ask twice, also when nothing was seen', async () => {
    ai.answers.look = { garments: [] };
    const item = await described();
    dresser.server.jobs.add('item.look', {}, { key: 'item.look' });
    await dresser.jobsDone();
    expect(item.labels).toEqual({});
    expect(ai.calls.filter(call => call.what === 'look')).toHaveLength(1);
  });
});
