import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Dresser } from '../../server/core/context.ts';
import { dayOf } from '../../server/modules/wardrobe/day.ts';
import { DAY, look, outfitOf, resting } from '../../shared/logic.ts';
import type { State } from '../../shared/types.ts';
import { signIn } from '../fakes/session.ts';

const OFFICE = ['s12', 's6', 's16', 's19'];
let dresser: Dresser;
let cookie = '';
const call = async (method: 'DELETE' | 'GET' | 'PATCH' | 'POST', url: string, body?: object) => {
  const response = await dresser.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', cookie },
    ...(body && { payload: body }),
  });
  return { status: response.statusCode, body: response.json() };
};
const state = async (): Promise<State> => (await call('GET', '/api/state')).body;
const outfitFrom = (s: State, ids: string[]) =>
  outfitOf(s.items.filter(item => ids.includes(item.id)));

beforeEach(async () => {
  const { build } = await import('../../server/app.ts');
  const { MODULES } = await import('../../server/modules/index.ts');
  dresser = await build({
    db: ':memory:',
    dir: '/tmp',
    quiet: true,
    modules: [MODULES.core, MODULES.outfits],
  });
  cookie = await signIn(dresser);
  await call('POST', '/api/sample');
});
afterEach(() => dresser.app.close());

describe('saved outfits', () => {
  it('can be saved, renamed and deleted, and undo brings one back', async () => {
    const saved = (await call('POST', '/api/outfits', { name: 'Friday', ids: OFFICE })).body.data;
    await call('PATCH', `/api/outfits/${saved.id}`, { name: 'Friday office' });
    expect((await state()).outfits[0]).toMatchObject({ name: 'Friday office', ids: OFFICE });

    const { undo } = (await call('DELETE', `/api/outfits/${saved.id}`)).body;
    expect((await state()).outfits.some(outfit => outfit.id === saved.id)).toBe(false);

    await call('POST', `/api/undo/${undo}`);
    expect((await state()).outfits.some(outfit => outfit.id === saved.id)).toBe(true);
  });

  it('refuses one piece alone, no name, and pieces that are not there', async () => {
    const save = async (name: string, ids: string[]) =>
      (await call('POST', '/api/outfits', { name, ids })).status;

    expect(await save('One', ['s6'])).toBe(400);
    expect(await save('  ', OFFICE)).toBe(400);
    expect(await save('Gone', ['s6', 'nothing'])).toBe(404);
  });

  it('loses a deleted garment, and goes when fewer than two are left', async () => {
    const pair = (await call('POST', '/api/outfits', { name: 'Pair', ids: ['s6', 's16'] })).body
      .data;

    const { undo } = (await call('DELETE', '/api/items/s6')).body;

    const { outfits } = await state();
    expect(outfits.find(outfit => outfit.name === 'Office')!.ids).toEqual(['s12', 's16', 's19']);
    expect(outfits.some(outfit => outfit.id === pair.id)).toBe(false);
    await call('POST', `/api/undo/${undo}`);
    expect((await state()).outfits.find(outfit => outfit.id === pair.id)?.ids).toEqual(pair.ids);
  });

  it('of the sample wardrobe leave with it', async () => {
    await call('DELETE', '/api/sample');

    expect((await state()).outfits).toEqual([]);
  });
});

describe('outfits that were passed over', () => {
  it('rest after the second day, not after two taps on the same day', async () => {
    await call('POST', '/api/skip', { ids: OFFICE });
    await call('POST', '/api/skip', { ids: OFFICE });
    const once = await state();
    expect(resting(once)(outfitFrom(once, OFFICE))).toBe(false);

    const { as } = await import('../../server/core/user.ts');
    const user = once.who!;
    as(user, () =>
      dresser.store.change(() => dayOf(dresser.store).skip(OFFICE, Date.now() + 3 * DAY)),
    );

    const twice = { ...(await state()), now: Date.now() + 4 * DAY };
    expect(resting(twice)(outfitFrom(twice, OFFICE))).toBe(true);
    expect(resting({ ...twice, now: twice.now + 30 * DAY })(outfitFrom(twice, OFFICE))).toBe(false);
  });

  it('count from the start again once worn', async () => {
    await call('POST', '/api/skip', { ids: OFFICE });
    const before = await state();
    expect(Object.keys(before.skips!)).toEqual([look(outfitFrom(before, OFFICE))]);

    await call('POST', '/api/wear', { ids: OFFICE, occ: 'smartcasual' });

    expect((await state()).skips).toEqual({});
  });
});
