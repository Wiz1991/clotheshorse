// Today: several outfits in one day, and one tap per piece.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { dayOf } from '../../../server/modules/wardrobe/day.ts';
import { wday } from '../../../shared/logic.ts';
import type { Did, Item, Outing, Trip } from '../../../shared/types.ts';
import { type Answer, startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { CLOTHES, startWithNothingOn } from '../../fixtures/nothing-on.ts';

const DAY = 864e5;
const { whiteTee, blackTee, stripedTee, oldTee, cableJumper, indigoJeans, sweatpants, trainers } =
  CLOTHES;

let dresser: TestDresser;
beforeEach(async () => {
  dresser = await startWithNothingOn();
});
afterEach(() => dresser.close());

/* What somebody does. */
const wear = (...ids: string[]) => dresser.post('/api/wear', { ids });
const changeInto = (...ids: string[]) => dresser.post('/api/wear', { ids, change: true });
const cancelOutfit = () => dresser.post('/api/wear/cancel');
const putAway = (id: string, to: Did) => dresser.post('/api/piece', { id, to });
const comeHome = () => dresser.post('/api/home', { on: true });
const wearAtHome = (...ids: string[]) => dresser.post('/api/home', { ids });
const putInLaundry = (...ids: string[]) => dresser.post('/api/laundry/basket', { ids, on: true });
const undo = (answer: Answer) => dresser.post(`/api/undo/${answer.body.undo}`);

/* What there is to see. */
const outfitsToday = async () => (await dresser.state()).day;
const homeOutfit = async () =>
  (await outfitsToday()).findLast(outfit => outfit.home && !outfit.end);
const homeSet = async () => (await dresser.state()).settings.homeSet;
const wornNow = async () => (await dresser.state()).wearing?.ids;

/* Time, and what happens behind the back of the page. */
const changeDay = (change: (outfit: Outing) => Outing) => {
  const { store } = dresser.server;
  store.change(() => store.setKv('day', (store.kv<Outing[]>('day') ?? []).map(change)));
};
const aDayPasses = () => changeDay(outfit => ({ ...outfit, at: outfit.at - DAY }));
const turnTheDay = () => dayOf(dresser.server.store).turn();
const aNightPasses = () => {
  aDayPasses();
  turnTheDay();
};
/** In the laundry without anybody having said so on the page, where a clean one would go on. */
const becomesDirtyAtHome = (id: string) => {
  const { store } = dresser.server;
  store.change(() => store.put('item', { ...store.need('item', id), status: 'basket' }));
  changeDay(outfit =>
    outfit.home && outfit.ids.includes(id)
      ? { ...outfit, did: { ...outfit.did, [id]: 'basket' } }
      : outfit,
  );
};

describe('the sample wardrobe', () => {
  it('has the home clothes on at once', async () => {
    const fresh = await startDresser({ sample: true });

    const { day } = await fresh.state();
    await fresh.close();

    expect(day.map(outfit => outfit.home)).toEqual([true]);
  });
});

describe('two outfits in one day', () => {
  let teeBefore: Item;
  let trainersBefore: Item;
  beforeEach(async () => {
    teeBefore = await dresser.item(whiteTee);
    trainersBefore = await dresser.item(trainers);
    await dresser.post('/api/wear', {
      ids: [whiteTee, indigoJeans, trainers],
      occ: 'smartcasual',
    });
    await dresser.post('/api/wear', { ids: [stripedTee, trainers], occ: 'smartcasual' });
  });

  it('are both kept, and a piece worn in both moves to the second', async () => {
    const state = await dresser.state();

    expect(state.day).toHaveLength(2);
    expect(state.day[0].end).toBeTruthy();
    expect(state.day[0].did).toEqual({ [trainers]: 'worn' });
    expect(state.wearing!.ids).toEqual([stripedTee, trainers]);
    expect(state.log).toHaveLength(1);
  });

  it('count a piece once, also when somebody changes their mind about where it goes', async () => {
    await putAway(whiteTee, 'washing');

    const washing = await dresser.item(whiteTee);
    expect(washing.status).toBe('washing');
    expect(washing.total).toBe(teeBefore.total + 1);

    await putAway(whiteTee, 'worn');

    const worn = await dresser.item(whiteTee);
    expect(worn.status).toBe('ready');
    expect(worn.total).toBe(teeBefore.total + 1);
    expect(worn.wears).toBe(teeBefore.wears + 1);
  });

  it('end when every piece is dealt with', async () => {
    await putAway(whiteTee, 'worn');
    await putAway(stripedTee, 'basket');
    await putAway(trainers, 'again');

    const state = await dresser.state();
    expect(state.wearing).toBeNull();
    expect(state.again).toEqual([trainers]);
    expect((await dresser.item(trainers)).total).toBe(trainersBefore.total + 1);
    expect((await dresser.item(stripedTee)).status).toBe('basket');
  });
});

describe('one tap on a piece', () => {
  it('works for something not worn today, without counting it as worn, and can be undone', async () => {
    const before = await dresser.item(indigoJeans);

    const tap = await putAway(indigoJeans, 'basket');

    const after = await dresser.item(indigoJeans);
    expect(after.status).toBe('basket');
    expect(after.total).toBe(before.total);

    await undo(tap);

    expect((await dresser.item(indigoJeans)).status).toBe('ready');
  });

  it('says so when the piece is not there', async () => {
    expect((await putAway('nope', 'worn')).status).toBe(404);
  });
});

describe('changing, going out and coming back', () => {
  it('keeps the outfit when one piece is changed', async () => {
    await wear(whiteTee, indigoJeans, trainers);

    await changeInto(stripedTee, indigoJeans, trainers);

    const state = await dresser.state();
    expect(state.day).toHaveLength(1);
    expect(state.wearing!.ids[0]).toBe(stripedTee);
  });

  it('puts the home clothes on when somebody comes home', async () => {
    await wear(whiteTee, indigoJeans, trainers);
    await changeInto(stripedTee, indigoJeans, trainers);

    await dresser.post('/api/return', {});

    const { day, homeAt, settings } = await dresser.state();
    expect(homeAt).toBeTruthy();
    expect(day.map(outfit => !!outfit.home)).toEqual([false, true]);
    expect(day[1].ids).toEqual(settings.homeSet);
    expect(Object.keys(day[0].did)).toHaveLength(3);
  });

  it('does not add another set of home clothes when somebody goes out and back again', async () => {
    await wear(stripedTee, indigoJeans, trainers);
    await dresser.post('/api/return', {});
    const [homePiece] = await homeSet();
    const { wears } = await dresser.item(homePiece);

    await wear(whiteTee, indigoJeans, trainers);
    await comeHome();

    const state = await dresser.state();
    const homeOutfits = state.day.filter(outfit => outfit.home);
    expect(homeOutfits).toHaveLength(1);
    expect(homeOutfits[0].end).toBeUndefined();
    expect(state.wearing).toBeNull();
    expect((await dresser.item(homePiece)).wears).toBe(wears);
  });

  it('ends the outfit of yesterday when somebody goes out right after four, before anything has turned the day', async () => {
    await wear(whiteTee, indigoJeans);
    aDayPasses();

    await wear(stripedTee, indigoJeans);

    expect(await outfitsToday()).toHaveLength(1);
    expect(await wornNow()).toEqual([stripedTee, indigoJeans]);
    expect((await dresser.item(whiteTee)).status, 'yesterday is put away').toBe('basket');
  });
});

describe('what is worn at home', () => {
  it('is what somebody said last', async () => {
    await wearAtHome(indigoJeans, whiteTee);

    expect((await homeOutfit())?.ids).toEqual([indigoJeans, whiteTee]);
    expect(await homeSet()).toEqual([indigoJeans, whiteTee]);
  });

  it('stays on the next day, and is not washed by itself', async () => {
    await wearAtHome(indigoJeans, whiteTee);

    aNightPasses();

    const day = await outfitsToday();
    expect(day).toHaveLength(1);
    expect(day[0]).toMatchObject({ home: true, ids: [indigoJeans, whiteTee], did: {} });
    expect((await dresser.item(whiteTee)).status).toBe('ready');

    turnTheDay();

    expect(await outfitsToday(), 'the day turns only once').toHaveLength(1);
  });

  it('can be changed on a later day, without a second outfit', async () => {
    await wearAtHome(indigoJeans, whiteTee);
    aNightPasses();

    await wearAtHome(indigoJeans, blackTee);

    expect((await homeOutfit())?.ids).toEqual([indigoJeans, blackTee]);
    expect(await outfitsToday()).toHaveLength(1);
  });

  it('leaves out what is in the laundry until it is clean again', async () => {
    await wearAtHome(indigoJeans, blackTee);
    becomesDirtyAtHome(blackTee);

    aNightPasses();
    expect((await homeOutfit())?.ids).toEqual([indigoJeans]);

    await dresser.post('/api/laundry/dry', { ids: [blackTee] });
    aNightPasses();
    expect((await homeOutfit())?.ids).toEqual([indigoJeans, blackTee]);
  });

  it('is not in the laundry, whatever the list says', async () => {
    await putInLaundry(stripedTee);

    await wearAtHome(stripedTee, indigoJeans);

    expect((await dresser.item(stripedTee)).status).toBe('ready');
  });

  it('is not in the laundry the next morning either, when it was worn outside before', async () => {
    await dresser.post('/api/home', {});
    await wear(whiteTee, indigoJeans);

    await wearAtHome(whiteTee, indigoJeans);

    const outside = (await outfitsToday()).find(outfit => !outfit.home)!;
    expect(outside.did).toEqual({ [whiteTee]: 'worn', [indigoJeans]: 'worn' });

    aNightPasses();

    expect((await dresser.item(whiteTee)).status).toBe('ready');
    expect((await outfitsToday()).map(outfit => outfit.ids)).toEqual([[whiteTee, indigoJeans]]);
  });

  it('goes on the next morning when somebody never said that they were back', async () => {
    await wear(whiteTee, indigoJeans, trainers);

    aNightPasses();

    const state = await dresser.state();
    expect(state.wearing).toBeNull();
    expect(state.day.map(outfit => outfit.home)).toEqual([true]);
    expect(state.log.some(entry => entry.ids.includes(trainers))).toBe(true);
  });
});

describe('adding to what is worn at home', () => {
  beforeEach(async () => {
    await wearAtHome(sweatpants, oldTee);
    becomesDirtyAtHome(oldTee);
    await dresser.post('/api/home', { add: cableJumper });
  });

  it('keeps what is in the laundry as part of the set', async () => {
    const outfit = (await outfitsToday()).find(one => one.home)!;
    expect(await homeSet()).toEqual([sweatpants, oldTee, cableJumper]);
    expect(outfit.ids).toEqual([sweatpants, cableJumper]);
    expect((await dresser.item(oldTee)).status).toBe('basket');
  });

  it('can be set back, with a piece that is still in the laundry', async () => {
    await dresser.post('/api/home', { ids: [sweatpants], set: [sweatpants, oldTee] });

    expect(await homeSet()).toEqual([sweatpants, oldTee]);
    expect((await dresser.item(oldTee)).status).toBe('basket');
  });
});

describe('a T-shirt that goes in the laundry at home', () => {
  beforeEach(async () => {
    await wearAtHome(indigoJeans, oldTee);
  });

  it('makes room for a clean one, and the trousers stay on', async () => {
    await putAway(oldTee, 'basket');

    const { ids } = (await outfitsToday()).find(outfit => outfit.home)!;
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(indigoJeans);
    const replacement = await dresser.item(ids[1]);
    expect(replacement.type).toBe('tee');
    expect(replacement.id).not.toBe(oldTee);
    expect(replacement.status).toBe('ready');
    expect(await homeSet()).toEqual(ids);
    expect((await dresser.item(oldTee)).status).toBe('basket');
  });

  it('is on again after undo', async () => {
    const tap = await putAway(oldTee, 'basket');

    await undo(tap);

    expect(await homeSet()).toEqual([indigoJeans, oldTee]);
    expect((await homeOutfit())!.ids).toEqual([indigoJeans, oldTee]);
  });

  it('stays part of the set when there is no other clean one, so it comes back when it is clean', async () => {
    const { items } = await dresser.state();
    const otherTees = items.filter(item => item.type === 'tee' && item.id !== oldTee);
    await putInLaundry(...otherTees.map(item => item.id));

    await putAway(oldTee, 'basket');

    expect(await homeSet()).toEqual([indigoJeans, oldTee]);
    const outfit = (await outfitsToday()).find(one => one.home)!;
    expect(outfit.did).toEqual({ [oldTee]: 'basket' });
  });
});

describe('on a trip', () => {
  let trip: Trip;
  beforeEach(async () => {
    [trip] = (await dresser.state()).trips;
  });
  const changeTrip = (change: Partial<Trip>) => dresser.patch(`/api/trips/${trip.id}`, change);

  it('nobody has the home clothes on, until the trip is over', async () => {
    await comeHome();

    await changeTrip({ state: 'away', packed: [whiteTee] });
    expect(await homeOutfit()).toBeUndefined();

    dresser.server.store.setKv('day', null);
    turnTheDay();
    expect(await outfitsToday(), 'a new day does not put them on').toEqual([]);

    await changeTrip({ state: 'done' });
    expect(await homeOutfit()).toBeDefined();
  });

  it('nobody is put at home when the last piece is put away, or by saying so', async () => {
    await changeTrip({ state: 'away', packed: [whiteTee], from: Date.now() - DAY });
    await wear(whiteTee);

    await putAway(whiteTee, 'basket');
    expect((await dresser.state()).wearing).toBeNull();
    expect(await homeOutfit()).toBeUndefined();

    await dresser.post('/api/home', {});
    expect(await homeOutfit()).toBeUndefined();
  });

  it('that is long over, the day starts at home again', async () => {
    await changeTrip({ state: 'away', packed: [whiteTee], from: Date.now() - DAY });
    await changeTrip({ from: Date.now() - 20 * DAY });
    dresser.server.store.setKv('day', null);

    turnTheDay();

    expect(await homeOutfit()).toBeDefined();
  });
});

describe('taking an outfit back', () => {
  it('leaves the home clothes on', async () => {
    await comeHome();
    await wear(whiteTee, indigoJeans);

    await cancelOutfit();

    expect(await wornNow()).toBeUndefined();
    const stillOn = (await outfitsToday()).filter(outfit => !outfit.end);
    expect(stillOn.map(outfit => outfit.home)).toEqual([true]);
  });

  it('puts its pieces back in the wash, and the outfit before it on', async () => {
    await wear(whiteTee, indigoJeans);
    await putInLaundry(blackTee, stripedTee);
    await dresser.post('/api/laundry/start', { ids: [blackTee] });
    const inTheWash = await dresser.item(blackTee);
    await wear(blackTee, stripedTee, indigoJeans);
    expect((await dresser.item(blackTee)).status).toBe('ready');

    await cancelOutfit();

    expect(await dresser.item(blackTee)).toMatchObject({
      status: 'washing',
      washAt: inTheWash.washAt,
      load: inTheWash.load,
    });
    expect((await dresser.item(stripedTee)).status).toBe('basket');
    expect(await wornNow()).toEqual([whiteTee, indigoJeans]);
  });
});

describe('a piece that is gone', () => {
  it('does not stop the day when it was worn at home and its arrival is undone', async () => {
    const added = await dresser.post('/api/items', { type: 'hoodie', name: 'New hoodie' });
    const hoodie = added.body.data.id;
    await wearAtHome(hoodie, indigoJeans);

    await undo(added);
    expect((await dresser.state()).items.some(item => item.id === hoodie)).toBe(false);

    expect(aNightPasses).not.toThrow();
    expect((await outfitsToday()).map(outfit => outfit.ids)).toEqual([[indigoJeans]]);
    expect((await dresser.post('/api/home', { on: false })).status).toBe(200);
  });

  it('leaves the outfit when it is deleted', async () => {
    await wear(whiteTee, indigoJeans);

    await dresser.delete(`/api/items/${whiteTee}`);

    expect(await wornNow()).toEqual([indigoJeans]);
  });

  it('leaves the clothes for at home when it is deleted', async () => {
    await wearAtHome(blackTee, indigoJeans);

    await dresser.delete(`/api/items/${blackTee}`);

    expect(await homeSet()).toEqual([indigoJeans]);
  });
});

describe('the clock', () => {
  it('turns the day at four', () => {
    const lateAtNight = new Date(2026, 5, 2, 3, 59).getTime();
    const noonBefore = new Date(2026, 5, 1, 12).getTime();

    expect(wday(lateAtNight)).toBe(wday(noonBefore));
  });
});
