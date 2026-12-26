// Faults that were found and fixed once: what was chosen, paid for or typed stays.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  after,
  answer,
  type Ctx,
  DAY,
  loadOf,
  outfits,
  pieces,
  slot,
} from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { Item, Occasion } from '../../../shared/types.ts';
import type { TestDresser } from '../../fixtures/dresser.ts';
import { CLOTHES, startWithNothingOn } from '../../fixtures/nothing-on.ts';

const { whiteTee, stripedTee, navyJumper, indigoJeans, blackJeans, chinos, trainers, loafers } =
  CLOTHES;

let dresser: TestDresser;
beforeEach(async () => {
  dresser = await startWithNothingOn();
});
afterEach(() => dresser.close());

const wear = (...ids: string[]) => dresser.post('/api/wear', { ids });
const changeInto = (...ids: string[]) => dresser.post('/api/wear', { ids, change: true });
const comeBack = (details: object = {}) => dresser.post('/api/return', details);
const outfitsToday = async () => (await dresser.state()).day;
const statusOf = async (id: string) => (await dresser.item(id)).status;

describe('putting away', () => {
  it('leaves alone what was already put in the laundry, in a wash or aside', async () => {
    await wear(indigoJeans, chinos, navyJumper, trainers);
    await dresser.post('/api/laundry/basket', { ids: [indigoJeans], on: true });
    await dresser.patch(`/api/items/${chinos}`, { status: 'repair' });
    await dresser.post('/api/laundry/start', { ids: [navyJumper] });

    await comeBack();

    expect(await statusOf(indigoJeans)).toBe('basket');
    expect(await statusOf(chinos)).toBe('repair');
    expect(await statusOf(navyJumper)).toBe('washing');
    expect(await statusOf(trainers)).toBe('ready');
  });

  it('works for an earlier outfit too, and leaves the one that is on alone', async () => {
    await wear(whiteTee, indigoJeans, trainers);
    await wear(stripedTee, chinos, trainers);
    const [first] = await outfitsToday();

    await comeBack({ outing: first.id });

    const state = await dresser.state();
    expect(state.day[0].did).toEqual({
      [whiteTee]: 'basket',
      [indigoJeans]: 'worn',
      [trainers]: 'worn',
    });
    expect(state.wearing!.ids).toEqual([stripedTee, chinos, trainers]);
    expect(state.day[1].did).toEqual({});
    expect(state.homeAt).toBeNull();
  });

  it('puts the clothes for at home on after coming home, and they can be put away', async () => {
    await wear(whiteTee, indigoJeans);

    await comeBack();
    const { day, settings } = await dresser.state();
    expect(day.at(-1)).toMatchObject({ home: true, ids: settings.homeSet });

    await dresser.post('/api/home', { on: false });
    const atHome = (await outfitsToday()).at(-1)!;
    expect(Object.values(atHome.did)).toEqual(settings.homeSet.map(() => 'worn'));
    expect(atHome.end).toBeTruthy();
  });
});

describe('a piece that was put on again', () => {
  beforeEach(async () => {
    await wear(whiteTee, indigoJeans);
    await wear(whiteTee, chinos);
  });

  it('is back with the first outfit when it is taken out of the second', async () => {
    expect((await outfitsToday())[0].did).toEqual({ [whiteTee]: 'worn' });

    await changeInto(stripedTee, chinos);

    expect((await outfitsToday())[0].did).toEqual({});
  });

  it('is back with the first outfit when the second is cancelled, and is put away with it', async () => {
    await changeInto(stripedTee, chinos);
    await changeInto(whiteTee, chinos);

    await dresser.post('/api/wear/cancel');
    const [first] = await outfitsToday();
    expect(first.did[whiteTee]).toBeUndefined();

    await comeBack({ outing: first.id });
    expect(await statusOf(whiteTee)).toBe('basket');
  });
});

describe('how a day felt', () => {
  it('is kept by a later tap, and by undoing that tap', async () => {
    await wear(whiteTee, indigoJeans);
    await comeBack({ feel: 'cold', like: 1 });
    const [entry] = (await dresser.state()).log;
    expect(entry).toMatchObject({ feel: 'cold', like: 1 });

    const tap = await dresser.post('/api/piece', { id: indigoJeans, to: 'basket' });
    expect((await dresser.state()).log).toEqual([entry]);

    await dresser.post(`/api/undo/${tap.body.undo}`);
    expect((await dresser.state()).log).toEqual([entry]);
  });
});

describe('laundry only for what is washed', () => {
  const LEATHER = [{ fibre: 'leather', pct: 100 }];
  const sampleItem = (id: string, changes: Partial<Item>): Item => ({
    ...sample().items.find(item => item.id === id)!,
    ...changes,
  });

  it('never takes blazers, caps and leather by itself, also when they are for sport', () => {
    expect(after(sampleItem(whiteTee, { type: 'blazer', sport: true }))).toBe('wardrobe');
    expect(after(sampleItem(whiteTee, { type: 'cap', sport: true }))).toBe('wardrobe');
    expect(after(sampleItem(blackJeans, { texture: 'twill', comp: LEATHER }))).toBe('wardrobe');
  });

  it('takes a T-shirt for sport', () => {
    expect(after(sampleItem(whiteTee, { sport: true }))).toBe('laundry');
  });

  it('wipes leather shoes', () => {
    expect(loadOf(sampleItem(loafers, { comp: LEATHER }))).toBe('wipe');
  });

  it('takes only what is washed after wearing when a trip is over', async () => {
    const packed = [whiteTee, indigoJeans, navyJumper, trainers];
    await dresser.post('/api/trips', { place: 'Oslo', from: Date.now() - DAY, days: 2 });
    const trip = (await dresser.state()).trips.find(one => one.place === 'Oslo')!;
    await dresser.patch(`/api/trips/${trip.id}`, { state: 'away', packed });

    await dresser.patch(`/api/trips/${trip.id}`, { state: 'done' });

    const statuses = await Promise.all(packed.map(statusOf));
    expect(statuses).toEqual(['basket', 'ready', 'ready', 'ready']);
    expect((await dresser.item(indigoJeans)).wears).toBeGreaterThan(0);
    expect((await dresser.item(trainers)).wears).toBe(0);
  });
});

describe('what is suggested', () => {
  const now = new Date(2026, 11, 22, 9).getTime();
  const wardrobe = sample(now).items.map(item => ({ ...item, status: 'ready' as const }));
  const forStyle = (occ: Occasion, details: Partial<Ctx> = {}): Ctx => ({
    occ,
    now,
    temp: 8,
    rain: false,
    ...details,
  });

  it('takes jeans from the worn pile before a clean pair', () => {
    const jeans = wardrobe.find(item => item.id === indigoJeans)!;
    const twoPairs = [
      ...wardrobe.filter(item => slot(item) !== 'bottom'),
      { ...jeans, id: 'clean', wears: 0, last: now - 30 * DAY },
      { ...jeans, id: 'pile', wears: 1, last: now - 3 * DAY },
    ];

    const [best] = outfits(twoPairs, forStyle('casual'), { n: 1 });

    expect(best.o.bottom!.id).toBe('pile');
  });

  it.each([indigoJeans, chinos])('takes what is to be worn again before everything (%s)', id => {
    const [best] = outfits(wardrobe, forStyle('casual', { again: new Set([id]) }), { n: 1 });

    expect(best.ids).toContain(id);
  });

  it('is never jeans, a shirt or a coat for sport', () => {
    const notForSport = ['jeans', 'chinos', 'trousers', 'shirt', 'knit', 'boot', 'loafer', 'coat'];

    for (const { o: outfit } of outfits(wardrobe, forStyle('sporty'), { n: 12 })) {
      const wrong = pieces(outfit).filter(item => !item.sport && notForSport.includes(item.type));
      expect(wrong).toEqual([]);
    }
  });

  it('says that trousers are missing when there are none for sport', () => {
    const withoutSportswear = wardrobe.filter(item => !item.sport);

    expect(answer(withoutSportswear, forStyle('sporty')).missing).toContain('bottom');
  });

  it('is never jeans for a wedding while there are trousers', () => {
    for (const { o: outfit } of outfits(wardrobe, forStyle('smart'), { n: 12 })) {
      expect(outfit.bottom!.type).not.toBe('jeans');
    }
  });

  it('is jeans for a wedding when there is nothing else', () => {
    const onlyJeans = wardrobe.filter(item => slot(item) !== 'bottom' || item.type === 'jeans');

    expect(outfits(onlyJeans, forStyle('smart'), { n: 1 })).toHaveLength(1);
  });

  it('is a rain jacket when it rains, and a coat when it does not', () => {
    const outerLayers = (rain: boolean) =>
      outfits(wardrobe, forStyle('casual', { rain }), { n: 5 }).map(({ o }) => o.outer?.type);

    expect(outerLayers(true)[0]).toBe('shell');
    expect(outerLayers(false)).toContain('coat');
  });
});

describe('the measurements of the sample wardrobe', () => {
  const body = async () => (await dresser.state()).settings.body;

  it('leave alone what the person typed, when it is removed and when it is added', async () => {
    const typed = { height: 171, chest: 90, waist: 70 };
    await dresser.patch('/api/settings', { body: typed });

    await dresser.delete('/api/sample');
    expect(await body()).toEqual(typed);

    await dresser.post('/api/sample');
    expect(await body()).toMatchObject(typed);
  });

  it('go with it', async () => {
    await dresser.delete('/api/sample');

    expect(await body()).toEqual({});
  });
});

describe('a form that is not right', () => {
  const change = async (details: object) => {
    const { status, body } = await dresser.patch(`/api/items/${whiteTee}`, details);
    return { status, error: body.error };
  };

  it('says which limit was passed, in words for people', async () => {
    expect(await change({ price: -1 })).toEqual({
      status: 400,
      error: 'That is too little. The least is 0.',
    });
    expect((await change({ name: 'x'.repeat(5000) })).error).toMatch(
      /^That is too long\. The most/,
    );
    expect((await change({ name: 5 })).error).toBe('Something in that form is not right.');
  });
});
