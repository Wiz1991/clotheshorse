// Changes to several items at once, copies, and the colour families behind the wardrobe filter.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import type { State } from '../../../shared/types.ts';
import { family, hexOf } from '../../../web/src/lib/colour.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
const call = async (method: any, url: string, body?: unknown) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', cookie },
    ...(body !== undefined && { payload: body as any }),
  });
  return { status: x.statusCode, body: x.json(), headers: x.headers };
};
const state = async () => (await call('GET', '/api/state')).body as State;
const get = async (id: string) => (await state()).items.find(i => i.id === id)!;
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core] });
  cookie = await signIn(r);
  await call('POST', '/api/sample');
});
afterEach(async () => {
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('many items change together and one undo puts all of them back', async () => {
  const before = (await state()).items;
  const a = await call('POST', '/api/items/bulk', {
    ids: ['s1', 's4'],
    set: { home: true, status: 'away' },
    tag: 'holiday',
  });
  expect(a.status).toBe(200);
  for (const id of ['s1', 's4']) {
    expect(await get(id)).toMatchObject({
      home: true,
      status: 'away',
      tags: expect.arrayContaining(['holiday']),
    });
  }
  await call('POST', '/api/undo/' + a.body.undo);
  expect((await state()).items).toEqual(before);
});
test('a tag is added once and taken off again, other tags stay', async () => {
  for (let k = 0; k < 2; k++) {
    await call('POST', '/api/items/bulk', { ids: ['s4'], tag: 'winter' });
  }
  expect((await get('s4')).tags).toEqual(['dates', 'stain', 'winter']);
  await call('POST', '/api/items/bulk', { ids: ['s4'], untag: 'winter' });
  expect((await get('s4')).tags).toEqual(['dates', 'stain']);
});
test('deleting several also takes them off, and undo brings both back', async () => {
  await call('POST', '/api/wear', { ids: ['s1', 's14'] });
  const d = await call('POST', '/api/items/bulk', { ids: ['s1', 's3'], remove: true });
  let s = await state();
  expect(s.items.some(i => i.id === 's1' || i.id === 's3')).toBe(false);
  expect(s.wearing!.ids).toEqual(['s14']);
  await call('POST', '/api/undo/' + d.body.undo);
  s = await state();
  expect(s.items.filter(i => ['s1', 's3'].includes(i.id))).toHaveLength(2);
  expect(s.wearing!.ids).toEqual(['s1', 's14']);
});
test('only small shared facts can be changed in bulk', async () => {
  expect(
    (await call('POST', '/api/items/bulk', { ids: ['s1'], set: { status: 'washing' } })).status,
  ).toBe(400);
  expect((await call('POST', '/api/items/bulk', { ids: [] })).status).toBe(400);
});
test('a second one of the same starts clean and unworn', async () => {
  const was = await get('s2');
  const c = await call('POST', '/api/items/s2/copy', {});
  const n = await get(c.body.data.id);
  expect(n.id).not.toBe('s2');
  expect(n).toMatchObject({
    name: was.name,
    brand: was.brand,
    comp: was.comp,
    art: was.art,
    status: 'ready',
    wears: 0,
    total: 0,
  });
  expect(n.last).toBeUndefined();
  expect(await get('s2')).toEqual(was);
});
test('colours land in the family a person would look under', () => {
  for (const [hex, f] of [
    ['#1c1d21', 'Black'],
    ['#f3f2ee', 'White'],
    ['#a4a7ab', 'Grey'],
    ['#3b3d42', 'Grey'],
    ['#26304f', 'Navy'],
    ['#a9c0dc', 'Blue'],
    ['#5b6247', 'Green'],
    ['#d6cbb6', 'Beige'],
    ['#6d2430', 'Red'],
    ['#5a3521', 'Brown'],
    ['#e3a3b1', 'Pink'],
    ['#2d4a4a', 'Green'],
  ]) {
    expect([hex, family(hex)]).toEqual([hex, f]);
  }
  expect(hexOf('Ecru and navy')).toBe('#efede6');
  expect(hexOf('Off-white')).toBe('#f3f2ee');
  expect(hexOf('Dark blue')).toBe('#26375e');
  expect(hexOf('Zebra')).toBeNull();
});
