// The sentence that says what a garment looks like, and the styles it fits. Both are written from its picture after it was added.
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { lookOf } from '../../../shared/logic.ts';
import type { Item } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { pause, until } from '../../fixtures/wait.ts';

/** Longer than Dresser waits after a change before it describes garments. */
const AFTER_A_CHANGE = 3000;

let dresser: TestDresser;
let ai: FakeAI;

beforeEach(async () => {
  ai = await startFakeAI();
  withEnv({
    OPENAI_API_KEY: undefined,
    GEMINI_API_KEY: undefined,
    ...ai.env,
    ANTHROPIC_API_KEY: 'fake',
    AI_PROVIDER: 'anthropic',
  });
  dresser = await startDresser({ modules: ['describe'] });
});
afterEach(async () => {
  await dresser.close();
  await ai.close();
});

const aPicture = async () => {
  const jpeg = await sharp({
    create: { width: 500, height: 600, channels: 3, background: '#555' },
  })
    .jpeg()
    .toBuffer();
  return (await dresser.server.media.save(jpeg, 'photo')).id;
};
const add = async (details: Partial<Item> = {}): Promise<Item> =>
  (await dresser.post('/api/items', { type: 'tee', name: 'Band tee', ...details })).body.data;
const addWithPicture = async (details: Partial<Item> = {}) =>
  add({ ...details, photos: { front: await aPicture() } });
const change = (item: Item, changes: Partial<Item>) =>
  dresser.patch('/api/items/' + item.id, changes);
const describedAs = (item: Item, look: string) =>
  until(async () => (await dresser.item(item.id)).look === look);
const modelSays = (look: string, styles: string[]) => {
  ai.answers.look = { garments: [{ n: 1, look, styles, labels: null }] };
};
const questions = () => ai.calls.filter(call => call.what === 'look');

describe('a description', () => {
  it('is written from the picture, with the styles it fits', async () => {
    modelSays(' Washed-out dark grey T-shirt  with a white band print on the chest ', [
      'street',
      'casual',
    ]);

    const tee = await addWithPicture();
    await describedAs(tee, 'Washed-out dark grey T-shirt with a white band print on the chest');

    expect((await dresser.item(tee.id)).styles).toEqual(['casual', 'street']);
  });

  it('is not written without a picture', async () => {
    modelSays('Grey tee', ['casual']);
    const withoutPicture = await add({ name: 'No picture' });
    const tee = await addWithPicture();

    await describedAs(tee, 'Grey tee');

    expect((await dresser.item(withoutPicture.id)).look).toBeUndefined();
    expect(questions()).toHaveLength(1);
  });

  it('is not written again after a change that has nothing to do with it', async () => {
    modelSays('Grey tee', ['casual']);
    const tee = await addWithPicture();
    await describedAs(tee, 'Grey tee');

    await change(tee, { notes: 'x' });
    await pause(AFTER_A_CHANGE);

    expect(questions()).toHaveLength(1);
  });

  it('is written again for another picture, and the styles stay as they are', async () => {
    modelSays('Grey tee', ['street', 'casual']);
    const tee = await addWithPicture();
    await describedAs(tee, 'Grey tee');

    modelSays('Green T-shirt', ['smart']);
    await change(tee, { photos: { front: await aPicture() } });
    await describedAs(tee, 'Green T-shirt');

    expect((await dresser.item(tee.id)).styles).toEqual(['casual', 'street']);
  });

  it('stays when the words are the person’s own', async () => {
    modelSays('Grey tee', ['casual']);
    const tee = await addWithPicture();
    await describedAs(tee, 'Grey tee');

    await change(tee, { look: 'My favourite', src: { look: 'you' } });
    await change(tee, { photos: { front: await aPicture() } });

    expect((await dresser.item(tee.id)).look).toBe('My favourite');
  });

  it('stays when a cut-out comes later', async () => {
    modelSays('Grey tee', ['casual']);
    const tee = await addWithPicture();
    await describedAs(tee, 'Grey tee');

    await change(tee, { photos: { cut: await aPicture() } });

    expect((await dresser.item(tee.id)).look).toBe('Grey tee');
  });
});

describe('a garment the model has nothing to say about', () => {
  it('is not asked about for ever, and is described from what is known', async () => {
    ai.answers.look = { garments: [] };
    const tee = await addWithPicture({ colour: 'Faded blue', brand: 'Uniqlo', pattern: 'print' });
    await describedAs(tee, '');

    await change(tee, { notes: 'x' });
    await pause(AFTER_A_CHANGE);

    expect(questions()).toHaveLength(1);
    expect(lookOf(await dresser.item(tee.id))).toBe('Printed faded blue T-shirt by Uniqlo');
  });

  it('does not hold up the others, and does not cost again', async () => {
    const unreadable = 7;
    ai.answers.look = ({ text }: { text: string }) => ({
      garments: text.split('\n').map((line, index) => ({
        n: index + 1,
        look: line.includes('Broken') ? unreadable : 'Fine',
        styles: ['casual'],
        labels: null,
      })),
    });
    const broken = await addWithPicture({ name: 'Broken' });
    const others = [await addWithPicture({ name: 'A' }), await addWithPicture({ name: 'B' })];
    await until(async () => (await dresser.state()).items.every(item => item.look !== undefined));

    expect((await dresser.item(broken.id)).look).toBe('');
    for (const item of others) {
      expect((await dresser.item(item.id)).look).toBe('Fine');
    }

    const questionsBefore = questions().length;
    await change(others[0], { notes: 'x' });
    await pause(AFTER_A_CHANGE);
    expect(questions()).toHaveLength(questionsBefore);
  });
});

describe('styles, when a garment turns out to be of another kind', () => {
  it('go when they were guessed', async () => {
    modelSays('Grey tee', ['casual']);
    const tee = await addWithPicture();
    await describedAs(tee, 'Grey tee');

    await change(tee, { type: 'blazer' });

    expect((await dresser.item(tee.id)).styles).toBeUndefined();
  });

  it('stay when the person chose them', async () => {
    modelSays('Grey tee', ['casual']);
    const blazer = await addWithPicture({ type: 'blazer' });
    await describedAs(blazer, 'Grey tee');
    await change(blazer, { styles: ['smart'], src: { styles: 'you' } });

    await change(blazer, { type: 'shirt' });

    expect((await dresser.item(blazer.id)).styles).toEqual(['smart']);
  });
});
