// The clock knows when a wash is over, a person says that the machine is empty.
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import type { State } from '../../../shared/types.ts';
import { listRuns } from '../../../web/src/features/laundry/loads.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let cookie = '';
const call = async (method: any, url: string, body?: unknown) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', cookie },
    ...(body !== undefined && { payload: body as any }),
  });
  return { status: x.statusCode, body: x.json() };
};
const state = async (): Promise<State> => (await call('GET', '/api/state')).body;
beforeEach(async () => {
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  r = await build({ db: ':memory:', dir: '/tmp', quiet: true, modules: [core] });
  cookie = await signIn(r);
});
afterEach(() => r.app.close());
test('a run is full from the end of the programme until it is emptied, and Undo fills it again', async () => {
  await call('POST', '/api/sample');
  await call('POST', '/api/laundry/start', { load: 'dark' });
  const s = await state();
  const [run] = listRuns(s);
  const later = async () => {
    const n = await state();
    return listRuns({ ...n, now: n.now + 4 * 36e5 }).find(r => r.id === run.id)!;
  };
  expect(run).toMatchObject({ k: 'washing', full: false });
  expect(await later()).toMatchObject({ k: 'drying', full: true });
  const done = await call('POST', '/api/laundry/empty', { load: run.id });
  expect(done.status).toBe(200);
  expect(await later()).toMatchObject({ k: 'drying', full: false });
  expect(
    (await state()).items.filter(i => i.status === 'washing'),
    'it still dries',
  ).toHaveLength(run.items.length);
  await call('POST', '/api/undo/' + done.body.undo);
  expect((await later()).full).toBe(true);
  expect((await call('POST', '/api/laundry/empty', { load: 'nothing' })).status).toBe(409);
});
test('a wash that is taken out before the clock says so dries from then on', async () => {
  await call('POST', '/api/sample');
  await call('POST', '/api/laundry/start', { load: 'dark', minutes: 90 });
  const [run] = listRuns(await state());
  expect((await call('POST', '/api/laundry/empty', { load: run.id })).status).toBe(200);
  const s = await state();
  expect(listRuns(s).find(r => r.id === run.id)).toMatchObject({ k: 'drying', full: false });
  expect(s.items.find(i => i.id === run.items[0].id)!.washMin).toBe(0);
});
