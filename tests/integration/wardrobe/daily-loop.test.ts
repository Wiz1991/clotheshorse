// The loop of a day: wear something, come home, wash what is due. And who may see it.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  after,
  answer,
  ctxOf,
  gaps,
  isWorn,
  pack,
  parseAsk,
  upcoming,
  washTasks,
} from '../../../shared/logic.ts';
import { ideas, sample } from '../../../shared/sample.ts';
import type { Item, State } from '../../../shared/types.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { pairTablet } from '../../fixtures/tablet.ts';
import { NOW } from '../../fixtures/wardrobe.ts';

const DAY = 864e5;
const SIGNED_OUT = { cookie: '' };

let dresser: TestDresser;
beforeEach(async () => {
  dresser = await startDresser();
});
afterEach(() => dresser.close());

const addSampleClothes = () => dresser.post('/api/sample');

describe('who may come in', () => {
  it('shows nothing to somebody who is not signed in', async () => {
    const state = await dresser.call('GET', '/api/state', undefined, SIGNED_OUT);
    const picture = await dresser.call('GET', '/media/mabcdefgh', undefined, SIGNED_OUT);

    expect(state.status).toBe(401);
    expect(picture.status).toBe(401);
  });

  it('refuses a write without the header of the app', async () => {
    const response = await dresser.server.app.inject({
      method: 'POST',
      url: '/api/sample',
      headers: { cookie: dresser.cookie },
    });

    expect(response.statusCode).toBe(403);
  });

  it('lets a paired tablet see outfits, but not change settings', async () => {
    const tablet = await pairTablet(dresser, 'Bedroom');

    const state = await dresser.call('GET', '/api/state', undefined, { cookie: tablet.cookie });
    const change = await dresser.call(
      'PATCH',
      '/api/settings',
      { name: 'x' },
      { cookie: tablet.cookie },
    );

    expect(state.body.role).toBe('tablet');
    expect(change.status).toBe(403);
  });

  it('pairs only one tablet with a code', async () => {
    const { code } = await pairTablet(dresser, 'Bedroom');

    const second = await dresser.call('POST', '/api/tablets/pair', { code }, SIGNED_OUT);

    expect(second.status).toBe(403);
  });
});

describe('wearing something and coming home', () => {
  let before: State;
  let ids: string[];
  beforeEach(async () => {
    await addSampleClothes();
    before = await dresser.state();
    const context = ctxOf({ ...before, forecast: null }, 'smartcasual', undefined, {
      temp: 6,
      rain: true,
    });
    const { ready } = answer(before.items, context);
    expect(ready.length).toBeGreaterThan(2);
    ids = ready[0].ids;
  });

  it('starts with all the sample clothes', () => {
    expect(before.items).toHaveLength(sample().items.length);
  });

  it('counts every piece once, and only what is due goes to the wash', async () => {
    const worn = await dresser.post('/api/wear', { ids, occ: 'smartcasual' });
    const returned = await dresser.post('/api/return', {});

    expect(worn.status).toBe(200);
    expect(returned.status).toBe(200);
    const state = await dresser.state();
    expect(state.wearing).toBeNull();
    expect(state.homeAt).toBeTruthy();
    for (const id of ids) {
      const was = before.items.find(item => item.id === id)!;
      const item = await dresser.item(id);
      expect(item.total).toBe(was.total + 1);
      expect(item.status).toBe(after(was) === 'laundry' ? 'basket' : 'ready');
    }
  });

  it('puts the outfit on again when coming home is undone', async () => {
    await dresser.post('/api/wear', { ids, occ: 'smartcasual' });
    const returned = await dresser.post('/api/return', {});

    await dresser.post(`/api/undo/${returned.body.undo}`);

    const state = await dresser.state();
    expect(state.wearing!.ids).toEqual(ids);
    expect(state.log).toHaveLength(0);
  });
});

describe('washing', () => {
  it('puts a load in the machine, and cannot start the same one twice', async () => {
    await addSampleClothes();

    await dresser.post('/api/laundry/start', { load: 'dark' });
    const second = await dresser.post('/api/laundry/start', { load: 'dark' });

    const { items } = await dresser.state();
    expect(items.filter(item => item.status === 'washing').length).toBeGreaterThan(0);
    expect(second.status).toBe(409);
  });
});

describe('wash days', () => {
  const settings = async () => (await dresser.state()).settings;
  const setWashDays = (washDays: number[]) => dresser.patch('/api/settings', { washDays });

  it('are none at first', async () => {
    expect((await settings()).washDays).toEqual([]);
  });

  it('take over the one of an earlier version, and keep it when something else changes', async () => {
    const { store } = dresser.server;
    store.change(() => store.setKv('settings', { washDay: 0 }));

    const takenOver = await settings();
    expect(takenOver.washDays).toEqual([0]);
    expect(takenOver).not.toHaveProperty('washDay');

    await dresser.patch('/api/settings', { name: 'Ann' });
    expect(await settings()).toMatchObject({ name: 'Ann', washDays: [0] });
  });

  it('are sorted, each one once', async () => {
    await setWashDays([6, 2, 2]);

    expect((await settings()).washDays).toEqual([2, 6]);
  });

  it('can be cleared again', async () => {
    await setWashDays([6, 2]);

    await setWashDays([]);

    expect((await settings()).washDays).toEqual([]);
  });

  it('are days of the week', async () => {
    expect((await setWashDays([7])).status).toBe(400);
  });
});

describe('looking ahead', () => {
  let state: State;
  beforeEach(async () => {
    await addSampleClothes();
    state = await dresser.state();
  });

  it('picks an outfit for every plan', () => {
    const plans = upcoming(state);

    expect(plans).toHaveLength(2);
    expect(plans.every(plan => plan.pick)).toBe(true);
  });

  it('asks for a wash in time, and not at night', () => {
    for (const task of washTasks(state)) {
      expect(task.by).toBeLessThan(task.at);
      expect(new Date(task.by).getHours()).toBeGreaterThanOrEqual(8);
    }
  });

  it('packs an outfit for every day of a trip, and nothing that would be dirty by then', () => {
    const packing = pack(state, { ...state.trips[0], temp: 15 });

    expect(packing.days.every(day => day.outfit)).toBe(true);
    for (const item of packing.list) {
      const mostWears = after(item) === 'laundry' ? 1 : 9;
      expect(packing.worn[item.id]).toBeLessThanOrEqual(mostWears);
    }
  });

  it('knows what would go with a lot of the wardrobe', () => {
    expect(gaps(state, ideas()).ideas[0].total).toBeGreaterThan(5);
  });

  it('still answers fast with two hundred items', () => {
    const manyItems = Array.from({ length: 8 }, (_, copy) =>
      state.items.map(item => ({
        ...item,
        id: `${item.id}-${copy}`,
        last: item.last! - copy * 1e8,
      })),
    ).flat();
    const context = ctxOf(state, 'smartcasual', undefined, { temp: 6 });

    const start = performance.now();
    answer(manyItems, context);

    expect(performance.now() - start).toBeLessThan(900);
  });
});

describe('plain words', () => {
  it('become an occasion and a time', () => {
    const asked = parseAsk('dinner date on friday at 8', NOW);

    expect(asked.occ).toBe('smartcasual');
    expect(new Date(asked.at!).getDate()).toBe(25);
    expect(new Date(asked.at!).getHours()).toBe(20);
  });

  it('mean sport when they name the gym', () => {
    expect(parseAsk('gym tomorrow morning', NOW).occ).toBe('sporty');
  });

  it('stay open when they name neither', () => {
    expect(parseAsk('something nice', NOW)).toMatchObject({ occ: null, at: null });
  });
});

describe('where a piece goes after wearing', () => {
  let items: Item[];
  beforeEach(async () => {
    await addSampleClothes();
    ({ items } = await dresser.state());
  });

  const firstOf = (...types: Item['type'][]) =>
    items.find(item => types.includes(item.type) && !item.home)!;
  const makeClean = (id: string) =>
    dresser.patch(`/api/items/${id}`, { wears: 0, status: 'ready' });

  /** Wears one piece, comes home and lets the night pass. Gives the piece as it was after coming home. */
  const wearForADay = async (id: string, to?: 'again' | 'worn' | 'wash') => {
    await dresser.post('/api/wear', { ids: [id] });
    await dresser.post('/api/return', to ? { to: { [id]: to } } : {});
    const item = await dresser.item(id);
    const { store } = dresser.server;
    store.change(() => {
      store.put('item', { ...item, last: item.last! - DAY });
      store.setKv('day', null);
    });
    return item;
  };

  it('is the laundry for a T-shirt', async () => {
    const tee = firstOf('tee');
    await makeClean(tee.id);

    expect((await wearForADay(tee.id)).status).toBe('basket');
  });

  it('is the worn pile for jeans, however often they were worn', async () => {
    const jeans = firstOf('jeans');
    await makeClean(jeans.id);

    for (let wears = 1; wears < 12; wears++) {
      const worn = await wearForADay(jeans.id);
      expect(worn).toMatchObject({ status: 'ready', wears });
      expect(isWorn(worn)).toBe(true);
    }
  });

  it.each([
    ['a coat', ['coat']],
    ['shoes', ['sneaker', 'boot', 'loafer']],
  ] as [string, Item['type'][]][])(
    'is the wardrobe for %s, however often worn',
    async (_name, types) => {
      const item = firstOf(...types);
      await makeClean(item.id);

      for (let days = 1; days < 25; days++) {
        const worn = await wearForADay(item.id);
        expect(worn).toMatchObject({ status: 'ready', wears: 0, total: item.total + days });
        expect(isWorn(worn)).toBe(false);
      }
    },
  );

  it('is the laundry for a coat, too, when somebody says it needs cleaning', async () => {
    const coat = firstOf('coat');
    await makeClean(coat.id);
    await wearForADay(coat.id);

    await dresser.post('/api/piece', { id: coat.id, to: 'basket' });

    expect((await dresser.item(coat.id)).status).toBe('basket');
  });

  it('becomes the worn pile when a T-shirt is kept out of the laundry twice in a row', async () => {
    const tee = firstOf('tee');
    await makeClean(tee.id);

    expect((await wearForADay(tee.id, 'worn')).after).toBeUndefined();
    expect((await wearForADay(tee.id, 'again')).after).toBe('worn');
    expect((await wearForADay(tee.id)).status).toBe('ready');
  });

  it('does not change for jeans that are washed now and then', async () => {
    const jeans = items.find(item => item.type === 'jeans')!;

    for (let washes = 1; washes <= 2; washes++) {
      await dresser.patch(`/api/items/${jeans.id}`, { wears: 6, status: 'ready' });
      expect((await wearForADay(jeans.id, 'wash')).after).toBeUndefined();
    }
  });

  it('can be set by hand', async () => {
    const jeans = items.find(item => item.type === 'jeans')!;

    await dresser.patch(`/api/items/${jeans.id}`, { after: 'laundry', status: 'ready' });

    expect((await wearForADay(jeans.id)).status).toBe('basket');
  });
});
