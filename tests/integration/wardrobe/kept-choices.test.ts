// Faults that were found and fixed once: what was chosen, paid for or typed stays.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { after, answer, DAY, loadOf, outfits, pieces, slot } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { Item, State } from '../../../shared/types.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
const call = async (method: any, url: string, body?: unknown) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }) },
    ...(body !== undefined && { payload: body as any }),
  });
  return {
    status: x.statusCode,
    body: x.headers['content-type']?.toString().includes('json') ? x.json() : x.body,
    headers: x.headers,
  };
};
const state = async () => (await call('GET', '/api/state')).body as State;
const item = (id: string) => r.store.need('item', id);
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  cookie = '';
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core] });
  cookie = await signIn(r);
  await call('POST', '/api/sample');
  r.store.setKv('day', null); // each test starts with nothing on
});
afterEach(async () => {
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('putting away', () => {
  it('leaves alone what was already put in the laundry, in a wash or aside', async () => {
    await call('POST', '/api/wear', { ids: ['s14', 's16', 's7', 's18'] });
    await call('POST', '/api/laundry/basket', { ids: ['s14'], on: true });
    await call('PATCH', '/api/items/s16', { status: 'repair' });
    await call('POST', '/api/laundry/start', { ids: ['s7'] });
    await call('POST', '/api/return', {});
    expect([item('s14').status, item('s16').status, item('s7').status, item('s18').status]).toEqual(
      ['basket', 'repair', 'washing', 'ready'],
    );
  });
  it('works for an earlier outfit too, and leaves the one that is on alone', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14', 's18'] });
    await call('POST', '/api/wear', { ids: ['s3', 's16', 's18'] });
    const [first] = (await state()).day;
    await call('POST', '/api/return', { outing: first.id });
    const s = await state();
    expect(s.day[0].did).toEqual({ s1: 'basket', s14: 'worn', s18: 'worn' });
    expect(s.wearing!.ids).toEqual(['s3', 's16', 's18']);
    expect(s.day[1].did).toEqual({});
    expect(s.homeAt).toBeNull();
  });
  it('the clothes for at home go on after coming home, and can be put away', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    await call('POST', '/api/return', {});
    let s = await state();
    expect(s.day.at(-1)).toMatchObject({ home: true, ids: s.settings.homeSet });
    await call('POST', '/api/home', { on: false });
    s = await state();
    expect(Object.values(s.day.at(-1)!.did)).toEqual(s.settings.homeSet.map(() => 'worn'));
    expect(s.day.at(-1)!.end).toBeTruthy();
  });
  it('a piece worn, put on again and then taken out of the second outfit is back with the first', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    await call('POST', '/api/wear', { ids: ['s1', 's16'] });
    expect((await state()).day[0].did).toEqual({ s1: 'worn' });
    await call('POST', '/api/wear', { ids: ['s3', 's16'], change: true });
    expect((await state()).day[0].did).toEqual({});
    await call('POST', '/api/wear', { ids: ['s1', 's16'], change: true });
    await call('POST', '/api/wear/cancel');
    expect((await state()).day[0].did.s1).toBeUndefined();
    await call('POST', '/api/return', { outing: (await state()).day[0].id });
    expect(item('s1')).toMatchObject({ status: 'basket' });
  });
  it('undo gives back the whole entry of the day, and a later tap keeps how it felt', async () => {
    await call('POST', '/api/wear', { ids: ['s1', 's14'] });
    await call('POST', '/api/return', { feel: 'cold', like: 1 });
    const [was] = (await state()).log;
    expect(was).toMatchObject({ feel: 'cold', like: 1 });
    const x = await call('POST', '/api/piece', { id: 's14', to: 'basket' });
    expect((await state()).log).toEqual([was]);
    await call('POST', '/api/undo/' + x.body.undo);
    expect((await state()).log).toEqual([was]);
  });
});
describe('laundry only for what is washed', () => {
  it('leather, coats and caps never go by themselves, also when they are for sport', () => {
    const it = sample().items;
    const of = (id: string, x: Partial<Item>) => ({ ...it.find(i => i.id === id)!, ...x }) as Item;
    expect(after(of('s1', { type: 'blazer', sport: true }))).toBe('wardrobe');
    expect(after(of('s1', { type: 'cap', sport: true }))).toBe('wardrobe');
    expect(after(of('s15', { texture: 'twill', comp: [{ fibre: 'leather', pct: 100 }] }))).toBe(
      'wardrobe',
    );
    expect(after(of('s1', { sport: true }))).toBe('laundry');
    expect(loadOf(of('s20', { comp: [{ fibre: 'leather', pct: 100 }] }))).toBe('wipe');
  });
  it('after a trip only what is washed after wearing goes to the laundry', async () => {
    await call('POST', '/api/trips', { place: 'Oslo', from: Date.now() - DAY, days: 2 });
    const t = (await state()).trips.find(x => x.place === 'Oslo')!;
    const packed = ['s1', 's14', 's7', 's18'];
    await call('PATCH', '/api/trips/' + t.id, { state: 'away', packed });
    await call('PATCH', '/api/trips/' + t.id, { state: 'done' });
    expect(packed.map(x => item(x).status)).toEqual(['basket', 'ready', 'ready', 'ready']);
    expect(item('s14').wears).toBeGreaterThan(0);
    expect(item('s18').wears).toBe(0);
  });
});
describe('what is suggested', () => {
  const now = new Date(2026, 11, 22, 9).getTime();
  const base = sample(now).items.map(i => ({ ...i, status: 'ready' as const }));
  const ctx = (occ: any, x = {}) => ({ occ, now, temp: 8, rain: false, ...x });
  it('the pile goes before a clean twin, and "wear again" before everything', () => {
    const j = base.find(i => i.id === 's14')!;
    const two = base
      .filter(i => slot(i) !== 'bottom')
      .concat([
        { ...j, id: 'clean', wears: 0, last: now - 30 * DAY },
        { ...j, id: 'pile', wears: 1, last: now - 3 * DAY },
      ]);
    expect(outfits(two, ctx('casual'), { n: 1 })[0].o.bottom!.id).toBe('pile');
    for (const id of ['s14', 's16']) {
      expect(outfits(base, ctx('casual', { again: new Set([id]) }), { n: 1 })[0].ids).toContain(id);
    }
  });
  it('sport is never jeans, a wedding is never jeans while there are trousers', () => {
    for (const a of outfits(base, ctx('sporty'), { n: 12 })) {
      expect(
        pieces(a.o).every(
          i =>
            i.sport ||
            !['jeans', 'chinos', 'trousers', 'shirt', 'knit', 'boot', 'loafer', 'coat'].includes(
              i.type,
            ),
        ),
      ).toBe(true);
    }
    expect(
      answer(
        base.filter(i => !i.sport),
        ctx('sporty'),
      ).missing,
    ).toContain('bottom');
    for (const a of outfits(base, ctx('smart'), { n: 12 })) {
      expect(a.o.bottom!.type).not.toBe('jeans');
    }
    expect(
      outfits(
        base.filter(i => slot(i) !== 'bottom' || i.type === 'jeans'),
        ctx('smart'),
        { n: 1 },
      ),
    ).toHaveLength(1);
  });
  it('a rain jacket is for rain when there is a coat', () => {
    const of = (rain: boolean) =>
      outfits(base, ctx('casual', { rain }), { n: 5 }).map(a => a.o.outer?.type);
    expect(of(true)[0]).toBe('shell');
    expect(new Set(of(false)).has('coat')).toBe(true);
  });
});
describe('the sample wardrobe', () => {
  it('adding and removing it leaves the measurements the person typed', async () => {
    await call('PATCH', '/api/settings', { body: { height: 171, chest: 90, waist: 70 } });
    await call('DELETE', '/api/sample');
    expect((await state()).settings.body).toEqual({ height: 171, chest: 90, waist: 70 });
    await call('POST', '/api/sample');
    expect((await state()).settings.body).toMatchObject({ height: 171, chest: 90, waist: 70 });
  });
  it('its own measurements go with it', async () => {
    await call('DELETE', '/api/sample');
    expect((await state()).settings.body).toEqual({});
  });
});
