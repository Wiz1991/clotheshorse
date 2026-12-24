import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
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
import type { State } from '../../../shared/types.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
export const call = async (method: any, url: string, body?: unknown, c = cookie) => {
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
});
afterEach(async () => {
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
});
const state = async () => (await call('GET', '/api/state')).body as State;

test('nothing is readable without signing in, and writes need the app header', async () => {
  expect((await call('GET', '/api/state', undefined, '')).status).toBe(401);
  expect((await call('GET', '/media/mabcdefgh', undefined, '')).status).toBe(401);
  expect(
    (await r.app.inject({ method: 'POST', url: '/api/sample', headers: { cookie } })).statusCode,
  ).toBe(403);
});
test('wear, come home, and only what is due goes to the wash', async () => {
  await call('POST', '/api/sample');
  const s = await state();
  expect(s.items).toHaveLength(sample().items.length);
  const a = answer(
    s.items,
    ctxOf({ ...s, forecast: null }, 'smartcasual', undefined, { temp: 6, rain: true }),
  );
  expect(a.ready.length).toBeGreaterThan(2);
  const ids = a.ready[0].ids;
  expect((await call('POST', '/api/wear', { ids, occ: 'smartcasual' })).status).toBe(200);
  const back = await call('POST', '/api/return', {});
  expect(back.status).toBe(200);
  const t = await state();
  expect(t.wearing).toBeNull();
  expect(t.homeAt).toBeTruthy();
  for (const id of ids) {
    const x = t.items.find(i => i.id === id)!;
    const was = s.items.find(i => i.id === id)!;
    expect(x.total).toBe(was.total + 1);
    expect(x.status).toBe(after(was) === 'laundry' ? 'basket' : 'ready');
  }
  await call('POST', '/api/undo/' + back.body.undo);
  const u = await state();
  expect(u.wearing!.ids).toEqual(ids);
  expect(u.log).toHaveLength(0);
});
test('washing advances by the clock', async () => {
  await call('POST', '/api/sample');
  await call('POST', '/api/laundry/start', { load: 'dark' });
  const s = await state();
  expect(s.items.filter(i => i.status === 'washing').length).toBeGreaterThan(0);
  expect((await call('POST', '/api/laundry/start', { load: 'dark' })).status).toBe(409);
});
test('several wash days, and the one of an earlier version is taken over', async () => {
  expect((await state()).settings.washDays).toEqual([]);
  r.store.change(() => r.store.setKv('settings', { washDay: 0 }));
  expect((await state()).settings.washDays).toEqual([0]);
  expect(await state().then(s => 'washDay' in s.settings)).toBe(false);
  await call('PATCH', '/api/settings', { name: 'Ann' });
  expect((await state()).settings).toMatchObject({ name: 'Ann', washDays: [0] });
  await call('PATCH', '/api/settings', { washDays: [6, 2, 2] });
  expect((await state()).settings.washDays).toEqual([2, 6]);
  await call('PATCH', '/api/settings', { washDays: [] });
  expect((await state()).settings.washDays).toEqual([]);
  expect((await call('PATCH', '/api/settings', { washDays: [7] })).status).toBe(400);
});
test('plans ask for a wash in time, trips pack only what will be clean', async () => {
  await call('POST', '/api/sample');
  const s = await state();
  const up = upcoming(s);
  expect(up).toHaveLength(2);
  expect(up.every(p => p.pick)).toBe(true);
  for (const w of washTasks(s)) {
    expect(w.by).toBeLessThan(w.at);
    expect(new Date(w.by).getHours()).toBeGreaterThanOrEqual(8);
  }
  const p = pack(s, { ...s.trips[0], temp: 15 });
  expect(p.days.every(d => d.outfit)).toBe(true);
  for (const i of p.list) {
    expect(p.worn[i.id]).toBeLessThanOrEqual(after(i) === 'laundry' ? 1 : 9);
  }
  expect(gaps(s, ideas()).ideas[0].total).toBeGreaterThan(5);
});
test('a paired tablet sees outfits but not settings, and cannot change the wardrobe', async () => {
  const { body } = await call('POST', '/api/tablets/code');
  const p = await call('POST', '/api/tablets/pair', { code: body.code, name: 'Bedroom' }, '');
  const t = String(p.headers['set-cookie']).split(';')[0];
  expect((await call('GET', '/api/state', undefined, t)).body.role).toBe('tablet');
  expect((await call('PATCH', '/api/settings', { name: 'x' }, t)).status).toBe(403);
  expect((await call('POST', '/api/tablets/pair', { code: body.code }, '')).status).toBe(403);
});
test('plain words become an occasion and a time', () => {
  const now = new Date(2026, 11, 22, 11, 0).getTime();
  const p = parseAsk('dinner date on friday at 8', now);
  expect(p.occ).toBe('smartcasual');
  expect(new Date(p.at!).getDate()).toBe(25);
  expect(new Date(p.at!).getHours()).toBe(20);
  expect(parseAsk('gym tomorrow morning', now).occ).toBe('sporty');
  expect(parseAsk('something nice', now)).toMatchObject({ occ: null, at: null });
});
test('two hundred items still answer fast', async () => {
  await call('POST', '/api/sample');
  const s = await state();
  const many = Array.from({ length: 8 }, (_, k) =>
    s.items.map(i => ({ ...i, id: i.id + '-' + k, last: i.last! - k * 1e8 })),
  ).flat();
  const t = performance.now();
  answer(many, ctxOf(s, 'smartcasual', undefined, { temp: 6 }));
  expect(performance.now() - t).toBeLessThan(900);
});
const day = async (x: string, to?: string) => {
  await call('POST', '/api/wear', { ids: [x] });
  await call('POST', '/api/return', to ? { to: { [x]: to } } : {});
  const i = (await state()).items.find(i => i.id === x)!;
  r.store.change(() => {
    r.store.put('item', { ...i, last: i.last! - 864e5 });
    r.store.setKv('day', null);
  });
  return i;
}; // the next day
test('shirts go to the laundry, jeans on the worn pile, coats and shoes back in the wardrobe, however often they were worn', async () => {
  await call('POST', '/api/sample');
  const s = await state();
  const of = (t: string) =>
    s.items.find(
      i =>
        (i.type === t || (t === 'sneaker' && ['sneaker', 'boot', 'loafer'].includes(i.type))) &&
        !i.home,
    )!;
  const tee = of('tee');
  const jeans = of('jeans');
  const coat = of('coat');
  const shoes = of('sneaker');
  for (const i of [tee, jeans, coat, shoes]) {
    await call('PATCH', '/api/items/' + i.id, { wears: 0, status: 'ready' });
  }
  expect((await day(tee.id)).status).toBe('basket');
  let j = jeans;
  for (let n = 1; n < 12; n++) {
    j = await day(jeans.id);
    expect(j).toMatchObject({ status: 'ready', wears: n });
    expect(isWorn(j)).toBe(true);
  }
  for (const i of [coat, shoes]) {
    for (let n = 1; n < 25; n++) {
      const x = await day(i.id);
      expect(x).toMatchObject({ status: 'ready', wears: 0, total: i.total + n });
      expect(isWorn(x)).toBe(false);
    }
  }
  await call('POST', '/api/piece', { id: coat.id, to: 'basket' });
  expect((await state()).items.find(i => i.id === coat.id)!.status).toBe('basket'); // unless somebody says it needs cleaning
});
test('the same choice twice in a row becomes the habit for that garment, and can be set by hand', async () => {
  await call('POST', '/api/sample');
  const s = await state();
  const jeans = s.items.find(i => i.type === 'jeans')!;
  const tee = s.items.find(i => i.type === 'tee' && !i.home)!;
  await call('PATCH', '/api/items/' + tee.id, { wears: 0, status: 'ready' });
  expect((await day(tee.id, 'worn')).after).toBeUndefined();
  expect((await day(tee.id, 'again')).after).toBe('worn');
  expect((await day(tee.id)).status).toBe('ready');
  await call('PATCH', '/api/items/' + jeans.id, { wears: 6, status: 'ready' });
  expect((await day(jeans.id, 'wash')).after).toBeUndefined();
  await call('PATCH', '/api/items/' + jeans.id, { wears: 6, status: 'ready' });
  expect((await day(jeans.id, 'wash')).after).toBeUndefined(); // washing it now and then is just that
  await call('PATCH', '/api/items/' + jeans.id, { after: 'laundry', status: 'ready' });
  expect((await day(jeans.id)).status).toBe('basket');
});
