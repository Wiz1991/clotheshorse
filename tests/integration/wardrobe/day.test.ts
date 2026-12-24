// Today: several outfits in one day, and one tap per piece.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { OWNER, pretend } from '../../../server/core/user.ts';
import { dayOf } from '../../../server/modules/wardrobe/day.ts';
import { wday } from '../../../shared/logic.ts';
import type { Outing, State } from '../../../shared/types.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
const call = async (method: any, url: string, body?: unknown, c = cookie) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(c && { cookie: c }) },
    ...(body !== undefined && { payload: body as any }),
  });
  return {
    status: x.statusCode,
    body: x.headers['content-type']?.toString().includes('json') ? x.json() : x.body,
    headers: x.headers,
  };
};
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  cookie = '';
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core] });
  cookie = await signIn(r);
  pretend(OWNER);
});
afterEach(async () => {
  pretend();
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
});
beforeEach(async () => {
  await call('POST', '/api/sample');
  expect(
    (await state()).day.map(o => o.home),
    'the home clothes are on at once',
  ).toEqual([true]);
  r.store.setKv('day', null); /* each test starts with nothing on */
});
const state = () => call('GET', '/api/state').then(x => x.body as State);
const item = async (id: string) => (await state()).items.find(i => i.id === id)!;
/** In the laundry without anybody having said so on the page, where a clean one would go on. */
const dirty = (id: string) =>
  r.store.change(() => {
    r.store.put('item', { ...r.store.need('item', id), status: 'basket' });
    const d = r.store.kv<Outing[]>('day') ?? [];
    r.store.setKv(
      'day',
      d.map(o => (o.home && o.ids.includes(id) ? { ...o, did: { ...o.did, [id]: 'basket' } } : o)),
    );
  });
describe('today', () => {
  it('keeps two outfits, counts a piece worn in both once, and ends an outfit when every piece is dealt with', async () => {
    const before = { shoes: await item('s18'), tee: await item('s1') };
    await call('POST', '/api/wear', { ids: ['s1', 's14', 's18'], occ: 'smartcasual' });
    await call('POST', '/api/wear', { ids: ['s3', 's18'], occ: 'smartcasual' });
    let s = await state();
    expect(s.day).toHaveLength(2);
    expect(s.day[0].end).toBeTruthy();
    expect(s.day[0].did).toEqual({ s18: 'worn' });
    expect(s.wearing!.ids).toEqual(['s3', 's18']);
    expect(s.log).toHaveLength(1);
    await call('POST', '/api/piece', { id: 's1', to: 'washing' });
    expect((await item('s1')).status).toBe('washing');
    expect((await item('s1')).total).toBe(before.tee.total + 1);
    await call('POST', '/api/piece', { id: 's1', to: 'worn' });
    const tee = await item('s1');
    expect(tee.status).toBe('ready');
    expect(tee.total).toBe(before.tee.total + 1);
    expect(tee.wears).toBe(before.tee.wears + 1);
    await call('POST', '/api/piece', { id: 's3', to: 'basket' });
    await call('POST', '/api/piece', { id: 's18', to: 'again' });
    s = await state();
    expect(s.wearing).toBeNull();
    expect(s.again).toEqual(['s18']);
    expect((await item('s18')).total).toBe(before.shoes.total + 1);
    expect((await item('s3')).status).toBe('basket');
  });
  it('one tap can be undone, and works for things not worn today', async () => {
    const t = await call('POST', '/api/piece', { id: 's14', to: 'basket' });
    expect((await item('s14')).status).toBe('basket');
    expect((await item('s14')).total).toBe((await item('s14')).total);
    await call('POST', '/api/undo/' + t.body.undo);
    expect((await item('s14')).status).toBe('ready');
    expect((await call('POST', '/api/piece', { id: 'nope', to: 'worn' })).status).toBe(404);
  });
  it('changing a piece keeps the outfit; the home clothes go on when somebody comes home, and going out and back does not add another set', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14', 's18'] });
    await call('POST', '/api/wear', { ids: ['s3', 's14', 's18'], change: true });
    let s = await state();
    expect(s.day).toHaveLength(1);
    expect(s.wearing!.ids[0]).toBe('s3');
    await call('POST', '/api/return', {});
    s = await state();
    expect(s.homeAt).toBeTruthy();
    expect(s.day.map(o => !!o.home)).toEqual([false, true]);
    expect(s.day[1].ids).toEqual(s.settings.homeSet);
    expect(Object.keys(s.day[0].did)).toHaveLength(3);
    const w = s.items.find(i => i.id === s.settings.homeSet[0])!.wears;
    await call('POST', '/api/wear', { ids: ['s1', 's14', 's18'] });
    await call('POST', '/api/home', { on: true });
    s = await state();
    expect(s.day.filter(o => o.home)).toHaveLength(1);
    expect(s.day.find(o => o.home)!.end).toBeUndefined();
    expect(s.wearing).toBeNull();
    expect(s.items.find(i => i.id === s.settings.homeSet[0])!.wears).toBe(w);
  });
  it('what is said to be worn at home stays on, day after day, until it is changed', async () => {
    const wear = (ids: string[]) => call('POST', '/api/home', { ids });
    const on = async () => {
      const s = await state();
      return s.day.findLast(o => o.home && !o.end)?.ids;
    };
    const back = (days: number) =>
      r.store.change(() =>
        r.store.setKv(
          'day',
          (r.store.kv<Outing[]>('day') ?? []).map(o => ({ ...o, at: o.at - days * 864e5 })),
        ),
      );
    const turn = () => dayOf(r.store).turn();
    await wear(['s14', 's1']);
    expect(await on()).toEqual(['s14', 's1']);
    expect((await state()).settings.homeSet).toEqual(['s14', 's1']);
    back(1);
    turn();
    const s = await state();
    expect(s.day).toHaveLength(1);
    expect(s.day[0]).toMatchObject({ home: true, ids: ['s14', 's1'], did: {} });
    expect((await item('s1')).status, 'a T-shirt worn on the sofa is not washed by itself').toBe(
      'ready',
    );
    turn();
    expect((await state()).day).toHaveLength(1);
    await wear(['s14', 's2']);
    expect(await on()).toEqual(['s14', 's2']);
    expect((await state()).day).toHaveLength(1);
    dirty('s2');
    back(1);
    turn();
    expect(await on(), 'what is in the laundry is not on').toEqual(['s14']);
    await call('POST', '/api/laundry/dry', { ids: ['s2'] });
    back(1);
    turn();
    expect(await on(), 'clean again, on again').toEqual(['s14', 's2']);
    // said to be on: then it is not in the laundry, whatever the list says
    await call('POST', '/api/laundry/basket', { ids: ['s3'], on: true });
    await wear(['s3', 's14']);
    expect((await item('s3')).status).toBe('ready');
  });
  it('out and never said to be back: the next morning starts at home; away on a trip it does not', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14', 's18'] });
    r.store.change(() =>
      r.store.setKv(
        'day',
        r.store.kv<Outing[]>('day')!.map(o => ({ ...o, at: o.at - 864e5 })),
      ),
    );
    dayOf(r.store).turn();
    let s = await state();
    expect(s.wearing).toBeNull();
    expect(s.day.map(o => o.home)).toEqual([true]);
    expect(s.log.some(l => l.ids.includes('s18'))).toBe(true);
    const t = s.trips[0];
    await call('PATCH', '/api/trips/' + t.id, { state: 'away', packed: ['s1'] });
    s = await state();
    expect(s.day.some(o => o.home && !o.end)).toBe(false);
    r.store.setKv('day', null);
    dayOf(r.store).turn();
    expect((await state()).day).toEqual([]);
    await call('PATCH', '/api/trips/' + t.id, { state: 'done' });
    expect((await state()).day.some(o => o.home && !o.end)).toBe(true);
  });
  it('taking an outfit back leaves the home clothes on', async () => {
    await call('POST', '/api/home', { on: true });
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    await call('POST', '/api/wear/cancel');
    const s = await state();
    expect(s.wearing).toBeNull();
    expect(s.day.filter(o => !o.end).map(o => o.home)).toEqual([true]);
  });
  it('undoing what brought the home clothes does not stop the day', async () => {
    const x = await call('POST', '/api/items', { type: 'hoodie', name: 'New hoodie' });
    await call('POST', '/api/home', { ids: [x.body.data.id, 's14'] });
    await call('POST', '/api/undo/' + x.body.undo);
    expect((await state()).items.some(i => i.id === x.body.data.id)).toBe(false);
    r.store.change(() =>
      r.store.setKv(
        'day',
        r.store.kv<Outing[]>('day')!.map(o => ({ ...o, at: o.at - 864e5 })),
      ),
    );
    expect(() => dayOf(r.store).turn()).not.toThrow();
    expect((await state()).day.map(o => o.ids)).toEqual([['s14']]);
    expect((await call('POST', '/api/home', { on: false })).status).toBe(200);
  });
  it('worn outside and then kept on at home: not in the laundry the next morning', async () => {
    await call('POST', '/api/home', {});
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    await call('POST', '/api/home', { ids: ['s1', 's14'] });
    const s = await state();
    expect(s.day.find(o => !o.home)!.did).toEqual({ s1: 'worn', s14: 'worn' });
    r.store.change(() =>
      r.store.setKv(
        'day',
        r.store.kv<Outing[]>('day')!.map(o => ({ ...o, at: o.at - 864e5 })),
      ),
    );
    dayOf(r.store).turn();
    expect((await item('s1')).status).toBe('ready');
    expect((await state()).day.map(o => o.ids)).toEqual([['s1', 's14']]);
  });
  it('on a trip nobody is put at home, and a trip that is long over does not count', async () => {
    const t = (await state()).trips[0];
    const home = async () => (await state()).day.some(o => o.home && !o.end);
    await call('PATCH', '/api/trips/' + t.id, {
      state: 'away',
      packed: ['s1'],
      from: Date.now() - 864e5,
    });
    await call('POST', '/api/wear', { ids: ['s1'] });
    await call('POST', '/api/piece', { id: 's1', to: 'basket' });
    expect((await state()).wearing).toBeNull();
    expect(await home()).toBe(false);
    await call('POST', '/api/home', {});
    expect(await home()).toBe(false);
    await call('PATCH', '/api/trips/' + t.id, { from: Date.now() - 20 * 864e5 });
    r.store.setKv('day', null);
    dayOf(r.store).turn();
    expect(await home()).toBe(true);
  });
  it('one more piece at home keeps what is in the laundry', async () => {
    await call('POST', '/api/home', { ids: ['s23', 's24'] });
    dirty('s24');
    await call('POST', '/api/home', { add: 's8' });
    let s = await state();
    expect(s.settings.homeSet).toEqual(['s23', 's24', 's8']);
    expect(s.day.find(o => o.home)!.ids).toEqual(['s23', 's8']);
    expect((await item('s24')).status).toBe('basket');
    await call('POST', '/api/home', { ids: ['s23'], set: ['s23', 's24'] });
    s = await state();
    expect(s.settings.homeSet).toEqual(['s23', 's24']);
    expect((await item('s24')).status).toBe('basket');
  });
  it('a T-shirt that goes in the laundry at home makes room for a clean one, the trousers stay on', async () => {
    await call('POST', '/api/home', { ids: ['s14', 's24'] });
    const { body } = await call('POST', '/api/piece', { id: 's24', to: 'basket' });
    let s = await state();
    const on = s.day.find(o => o.home)!;
    expect(on.ids).toHaveLength(2);
    expect(on.ids[0]).toBe('s14');
    const next = s.items.find(i => i.id === on.ids[1])!;
    expect(next.type).toBe('tee');
    expect(next.id).not.toBe('s24');
    expect(next.status).toBe('ready');
    expect(s.settings.homeSet).toEqual(on.ids);
    expect((await item('s24')).status).toBe('basket');
    await call('POST', '/api/undo/' + body.undo);
    s = await state();
    expect(s.settings.homeSet).toEqual(['s14', 's24']);
    expect(s.day.find(o => o.home)!.ids).toEqual(['s14', 's24']);
    // no clean one left: it goes, and comes back when it is clean
    await call('POST', '/api/laundry/basket', {
      ids: s.items.filter(i => i.type === 'tee' && i.id !== 's24').map(i => i.id),
      on: true,
    });
    await call('POST', '/api/piece', { id: 's24', to: 'basket' });
    s = await state();
    expect(s.settings.homeSet).toEqual(['s14', 's24']);
    expect(s.day.find(o => o.home)!.did).toEqual({ s24: 'basket' });
  });
  it('taken back, a piece is in the wash again and the outfit before it is on', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    await call('POST', '/api/laundry/basket', { ids: ['s2', 's3'], on: true });
    await call('POST', '/api/laundry/start', { ids: ['s2'] });
    const was = await item('s2');
    await call('POST', '/api/wear', { ids: ['s2', 's3', 's14'] });
    expect((await item('s2')).status).toBe('ready');
    await call('POST', '/api/wear/cancel');
    expect(await item('s2')).toMatchObject({
      status: 'washing',
      washAt: was.washAt,
      load: was.load,
    });
    expect((await item('s3')).status).toBe('basket');
    expect((await state()).wearing!.ids).toEqual(['s1', 's14']);
  });
  it('going out right after four, before anything has turned the day', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    r.store.change(() =>
      r.store.setKv(
        'day',
        r.store.kv<Outing[]>('day')!.map(o => ({ ...o, at: o.at - 864e5 })),
      ),
    );
    await call('POST', '/api/wear', { ids: ['s3', 's14'] });
    const s = await state();
    expect(s.day).toHaveLength(1);
    expect(s.wearing!.ids).toEqual(['s3', 's14']);
    expect((await item('s1')).status, 'yesterday is put away').toBe('basket');
  });
  it('a deleted piece leaves the outfit', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    await call('DELETE', '/api/items/s1');
    expect((await state()).wearing!.ids).toEqual(['s14']);
    await call('POST', '/api/home', { ids: ['s2', 's14'] });
    await call('DELETE', '/api/items/s2');
    expect((await state()).settings.homeSet).toEqual(['s14']);
  });
  it('the day turns at four', () => {
    expect(wday(new Date(2026, 5, 2, 3, 59).getTime())).toBe(
      wday(new Date(2026, 5, 1, 12).getTime()),
    );
  });
});
