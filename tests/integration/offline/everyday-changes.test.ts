// A change without a connection is shown at once by the browser and made later by the server. Both must come to the same wardrobe.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { State } from '../../../shared/types.ts';
import {
  applyChange,
  applyChanges,
  type Method,
  type SentChange,
} from '../../../web/src/lib/offline/everyday-changes.ts';
import type { TestDresser } from '../../fixtures/dresser.ts';
import { CLOTHES, startWithNothingOn } from '../../fixtures/nothing-on.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const { whiteTee, stripedTee, cableJumper, indigoJeans, sweatpants, trainers } = CLOTHES;

let dresser: TestDresser;
let keyCount = 0;
beforeEach(async () => {
  dresser = await startWithNothingOn({ modules: ['outfits'] });
});
afterEach(() => dresser.close());

/** Something somebody does, `ago` milliseconds before the server hears of it. */
const change = (method: Method, url: string, body?: unknown, ago = 0): SentChange => ({
  key: `test-change-${++keyCount}`,
  at: Date.now() - ago,
  method,
  url,
  body,
});
const send = ({ method, url, body, key, at }: SentChange) =>
  dresser.call(method, url, body, {
    'x-dresser-change': key,
    'x-dresser-ago': String(Date.now() - at),
  });
const statusOf = async (id: string) => (await dresser.item(id)).status;

/** The clock runs on between the two, so moments are compared by the minute. */
function withoutMoments(state: State) {
  const { rev, now, rates, forecast, ...rest } = state;
  const text = JSON.stringify({
    ...rest,
    items: rest.items.toSorted((a, b) => a.id.localeCompare(b.id)),
  });
  return JSON.parse(text, (_key, value) =>
    typeof value === 'number' && value > 1e12 ? Math.round(value / MINUTE) : value,
  );
}

describe('the browser shows what the server will make of it', () => {
  const outfit = [whiteTee, indigoJeans, trainers];
  const scenarios: Record<string, () => SentChange[]> = {
    'an outfit goes on': () => [change('POST', '/api/wear', { ids: outfit, occ: 'casual' })],
    'one piece of it is changed': () => [
      change('POST', '/api/wear', { ids: outfit, occ: 'casual' }),
      change('POST', '/api/wear', {
        ids: [stripedTee, indigoJeans, trainers],
        occ: 'casual',
        change: true,
      }),
    ],
    'an outfit is taken back': () => [
      change('POST', '/api/wear', { ids: outfit, occ: 'casual' }),
      change('POST', '/api/wear/cancel'),
    ],
    'somebody comes home': () => [
      change('POST', '/api/home', { ids: [sweatpants], set: [sweatpants] }),
      change('POST', '/api/wear', { ids: outfit, occ: 'smart' }),
      change('POST', '/api/return', { to: { [indigoJeans]: 'basket' }, feel: 'cold' }),
    ],
    'the laundry is washed': () => [
      change('POST', '/api/piece', { id: whiteTee, to: 'basket' }),
      change('POST', '/api/laundry/basket', { ids: [cableJumper, stripedTee], on: true }),
      change('POST', '/api/laundry/basket', { ids: [cableJumper], on: false }),
      change('POST', '/api/laundry/start', { ids: [whiteTee, stripedTee], minutes: 60 }),
      change('POST', '/api/laundry/dry', { ids: [whiteTee] }),
    ],
    'a stain is marked, and another one is gone': () => [
      change('POST', '/api/laundry/stain', { id: whiteTee, stain: 'drink', basket: true }),
      change('POST', '/api/laundry/stain', { id: cableJumper, stain: 'mud', basket: true }),
      change('POST', '/api/laundry/stain', { id: cableJumper, stain: null }),
    ],
    'an outfit is saved and planned': () => [
      change('POST', '/api/outfits', { name: 'Friday', ids: [whiteTee, indigoJeans] }),
      change('POST', '/api/plans', { title: 'Casual', occ: 'casual', at: Date.now() + DAY }),
    ],
  };

  it.each(Object.entries(scenarios))('%s', async (_name, listChanges) => {
    const before = await dresser.state();
    const changes = listChanges();

    const shown = applyChanges(before, changes);
    for (const one of changes) {
      expect((await send(one)).status).toBe(200);
    }

    expect(withoutMoments(shown)).toEqual(withoutMoments(await dresser.state()));
  });

  it('a suitcase is packed, taken along and unpacked', async () => {
    const { body } = await dresser.post('/api/trips', {
      place: 'Lisbon',
      from: Date.now() + HOUR,
      days: 3,
    });
    const url = `/api/trips/${body.data.id}`;
    const before = await dresser.state();
    const changes = [
      change('PATCH', url, { packed: [whiteTee, indigoJeans] }),
      change('PATCH', url, { state: 'away' }),
      change('PATCH', url, { state: 'done' }),
    ];

    const shown = applyChanges(before, changes);
    for (const one of changes) {
      await send(one);
    }

    expect(shown.items.find(({ id }) => id === whiteTee)!.status).toBe('basket');
    expect(withoutMoments(shown)).toEqual(withoutMoments(await dresser.state()));
  });

  it('says what cannot be done, and leaves the state as it was', async () => {
    const before = await dresser.state();
    const copy = structuredClone(before);

    expect(() =>
      applyChange(before, change('POST', '/api/laundry/start', { ids: ['gone'] })),
    ).toThrow('There is nothing in that load.');
    applyChange(before, change('POST', '/api/wear', { ids: outfit, occ: 'casual' }));

    expect(before).toEqual(copy);
  });
});

describe('a change that waited', () => {
  it('happens once, however often it is sent', async () => {
    const wear = change('POST', '/api/wear', { ids: [whiteTee], occ: 'casual' });

    await send(wear);
    const again = await send(wear);

    expect(again.status).toBe(200);
    expect((await dresser.state()).day).toHaveLength(1);
  });

  it('sent again, still gives the way back', async () => {
    const basket = change('POST', '/api/laundry/basket', { ids: [whiteTee], on: true });
    await send(basket);
    const { body } = await send(basket);

    await dresser.post(`/api/undo/${body.undo}`);

    expect(await statusOf(whiteTee)).toBe('ready');
  });

  it('is taken back by its key when nobody knows whether it arrived', async () => {
    const basket = change('POST', '/api/laundry/basket', { ids: [whiteTee], on: true });
    await send(basket);

    const takeBack = change('POST', `/api/undo/change/${basket.key}`);
    expect((await send(takeBack)).status).toBe(200);
    expect(await statusOf(whiteTee)).toBe('ready');
    expect((await send(takeBack)).status, 'sent twice').toBe(200);
  });

  it('taken back before it arrived is never made', async () => {
    const basket = change('POST', '/api/laundry/basket', { ids: [whiteTee], on: true });

    await send(change('POST', `/api/undo/change/${basket.key}`));
    await send(basket);

    expect(await statusOf(whiteTee)).toBe('ready');
  });

  it('can be sent again after it failed', async () => {
    const wear = change('POST', '/api/wear', { ids: ['not-here-yet'], occ: 'casual' });
    expect((await send(wear)).status).toBe(404);

    expect((await send(wear)).status).toBe(404);
  });

  it('counts from when it was done', async () => {
    await send(change('POST', '/api/wear', { ids: [whiteTee], occ: 'casual' }, 20 * MINUTE));

    const { day } = await dresser.state();
    expect(Math.round((Date.now() - day[0].at) / MINUTE)).toBe(20);
  });

  it('takes its place before an outfit that was put on since', async () => {
    await dresser.post('/api/wear', { ids: [stripedTee, trainers], occ: 'casual' });

    await send(
      change('POST', '/api/wear', { ids: [whiteTee, trainers], occ: 'smart' }, 20 * MINUTE),
    );

    const { day, wearing, log } = await dresser.state();
    expect(day.map(({ occ }) => occ)).toEqual(['smart', 'casual']);
    expect(wearing!.ids).toEqual([stripedTee, trainers]);
    expect(day[0].did).toEqual({ [trainers]: 'worn' });
    expect(log).toHaveLength(1);
  });

  it('from an earlier day only goes in the log, and its pieces where they usually go', async () => {
    await dresser.post('/api/home', { ids: [sweatpants] });
    const evening = change(
      'POST',
      '/api/wear',
      { ids: [whiteTee, indigoJeans], occ: 'smart' },
      2 * DAY,
    );
    const back = change('POST', '/api/return', { to: { [indigoJeans]: 'basket' } }, DAY);

    await send(evening);
    await send({ ...back, body: { ...(back.body as object), outing: `o${evening.key}` } });

    const { day, log } = await dresser.state();
    expect(day).toHaveLength(1);
    expect(day[0].home).toBe(true);
    expect(log.map(({ ids }) => ids)).toEqual([[whiteTee, indigoJeans]]);
    expect(await statusOf(whiteTee)).toBe('basket');
    expect(await statusOf(indigoJeans)).toBe('basket');
  });

  it('does not put a piece back in the laundry that was washed since', async () => {
    await dresser.post('/api/laundry/basket', { ids: [whiteTee], on: true });
    await dresser.post('/api/laundry/start', { ids: [whiteTee] });

    await send(change('POST', '/api/piece', { id: whiteTee, to: 'basket' }, HOUR));
    await send(change('POST', '/api/laundry/basket', { ids: [whiteTee], on: true }, HOUR));

    expect(await statusOf(whiteTee)).toBe('washing');
  });
});
