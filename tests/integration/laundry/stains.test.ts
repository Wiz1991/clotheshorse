// A stain from the moment it is marked until the piece is clean again.
import { afterEach, beforeEach, expect, it } from 'vitest';
import { HOUR } from '../../../shared/logic.ts';
import { type Stain, stainOf } from '../../../shared/washing.ts';
import type { TestDresser } from '../../fixtures/dresser.ts';
import { CLOTHES, startWithNothingOn } from '../../fixtures/nothing-on.ts';

const { whiteTee, cableJumper, indigoJeans, trainers } = CLOTHES;

let dresser: TestDresser;
beforeEach(async () => {
  dresser = await startWithNothingOn();
});
afterEach(() => dresser.close());

const mark = (id: string, stain: Stain | null, basket?: boolean) =>
  dresser.post('/api/laundry/stain', { id, stain, basket });
const stainOn = async (id: string) => stainOf(await dresser.item(id));

it('it goes in the laundry with the piece, and Undo takes back both', async () => {
  const { status } = await dresser.item(whiteTee);

  const answer = await mark(whiteTee, 'drink', true);

  expect(await dresser.item(whiteTee)).toMatchObject({ status: 'basket' });
  expect(await stainOn(whiteTee)).toBe('drink');

  await dresser.post(`/api/undo/${answer.body.undo}`);
  expect((await dresser.item(whiteTee)).status).toBe(status);
  expect(await stainOn(whiteTee)).toBeUndefined();
});

it('it is taken off again without moving the piece', async () => {
  await mark(whiteTee, 'drink', true);
  await mark(whiteTee, null);

  expect(await stainOn(whiteTee)).toBeUndefined();
  expect((await dresser.item(whiteTee)).status).toBe('basket');
});

it('it is gone once the piece is put away clean', async () => {
  await mark(whiteTee, 'drink', true);
  await dresser.post('/api/laundry/start', { ids: [whiteTee] });
  expect(await stainOn(whiteTee), 'it is still there in the wash').toBe('drink');

  await dresser.post('/api/laundry/dry', { ids: [whiteTee] });

  expect(await stainOn(whiteTee)).toBeUndefined();
});

it('it is gone when the clock makes the piece clean', async () => {
  await mark(whiteTee, 'drink', true);
  const { store } = dresser.server;
  store.change(() =>
    store.put('item', {
      ...store.need('item', whiteTee),
      status: 'washing',
      washAt: Date.now() - 200 * HOUR,
    }),
  );

  const { items } = await dresser.state();
  const shown = items.find(({ id }) => id === whiteTee)!;
  expect(stainOf(shown), 'before anything saves the piece again').toBeUndefined();

  await mark(whiteTee, 'drink');
  expect(await stainOn(whiteTee), 'the same one can be marked again').toBe('drink');
});

it('the app does not learn from it that a jumper is always washed after one day', async () => {
  const wearJumper = async () => {
    await dresser.post('/api/wear', { ids: [cableJumper, indigoJeans, trainers] });
    await mark(cableJumper, 'food');
    await dresser.post('/api/return', { to: { [cableJumper]: 'basket' } });
    await dresser.post('/api/laundry/dry', { ids: [cableJumper] });
  };
  const before = await dresser.item(cableJumper);

  await wearJumper();
  await wearJumper();
  await wearJumper();

  const { swing, after } = await dresser.item(cableJumper);
  expect({ swing, after }).toEqual({ swing: before.swing, after: before.after });
});

it('an unknown kind is refused', async () => {
  const answer = await dresser.post('/api/laundry/stain', { id: whiteTee, stain: 'lava' });

  expect(answer.status).toBe(400);
});
