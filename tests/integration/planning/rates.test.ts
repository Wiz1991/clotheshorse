// Prices in the chosen currency, and descriptions written after something was added.

import { mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { OWNER, pretend } from '../../../server/core/user.ts';
import type { ModuleName } from '../../../server/modules/index.ts';
import { forgetRates, readRates } from '../../../server/modules/planning/rates.ts';
import { convert, lookOf } from '../../../shared/logic.ts';
import type { Item, State } from '../../../shared/types.ts';
import { startFakeAI } from '../../fakes/ai.ts';
import { signIn } from '../../fixtures/session.ts';

const XML = `<Cube time='2026-12-22'><Cube currency='USD' rate='1.0690'/><Cube currency='JPY' rate='172.84'/><Cube currency='GBP' rate='0.83609'/><Cube currency='SEK' rate='11.2555'/><Cube currency='CHF' rate='0.9247'/><Cube currency='XXX' rate='0'/></Cube>`;
let r: Dresser;
let dir: string;
let cookie = '';
let bank: http.Server;
let asked = 0;
let down = false;
let ai: Awaited<ReturnType<typeof startFakeAI>>;
const was = { ...process.env };
const call = async (method: any, url: string, body?: unknown) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', cookie },
    ...(body !== undefined && { payload: body as any }),
  });
  return { status: x.statusCode, body: x.json() };
};
const state = () => call('GET', '/api/state').then(x => x.body as State);
const until = async (ok: () => unknown) => {
  for (let i = 0; i < 200; i++) {
    if (await ok()) {
      return;
    }
    await new Promise(f => setTimeout(f, 40));
  }
  throw new Error('It did not happen');
};
async function start(...names: string[]) {
  const { build } = await import('../../../server/app.ts');
  const { MODULES } = await import('../../../server/modules/index.ts');
  const modules = (['core', ...names] as ModuleName[]).map(n => MODULES[n]);
  r = await build({ db: ':memory:', dir, quiet: true, modules });
  cookie = await signIn(r);
  pretend(OWNER);
}
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  asked = 0;
  down = false;
  forgetRates();
  for (const k of ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY', 'AI_PROVIDER']) {
    delete process.env[k];
  }
  bank = http.createServer((_q, a) => {
    asked++;
    a.writeHead(down ? 503 : 200);
    a.end(XML);
  });
  await new Promise<void>(f => bank.listen(0, '127.0.0.1', f));
  process.env.RATES_URL = `http://127.0.0.1:${(bank.address() as AddressInfo).port}`;
  ai = await startFakeAI();
});
afterEach(async () => {
  pretend();
  await r.app.close();
  await ai.close();
  await new Promise(f => bank.close(f));
  process.env = { ...was };
  rmSync(dir, { recursive: true, force: true });
});

describe('prices', () => {
  it('reads the bank and converts both ways', async () => {
    await start();
    const v = { at: 1, of: readRates(XML) };
    expect(v.of).toEqual({ USD: 1.069, JPY: 172.84, GBP: 0.83609, SEK: 11.2555, CHF: 0.9247 });
    expect(convert(39.9, 'EUR', 'GBP', v)).toBe(33.36);
    expect(convert(33.36, 'GBP', 'EUR', v)).toBe(39.9);
    expect(convert(10, 'USD', 'JPY', v)).toBe(1617);
    expect(convert(5, 'GBP', 'GBP')).toBe(5);
    expect(convert(5, 'GBP', 'AED', v)).toBeNull();
    expect(convert(5, 'EUR', 'GBP')).toBeNull();
  });
  it('asks the bank only when a price is in another currency, and once for it', async () => {
    await start('planner');
    await call('POST', '/api/items', { type: 'tee', name: 'Here', price: 10, currency: 'GBP' });
    await new Promise(f => setTimeout(f, 900));
    expect(asked).toBe(0);
    expect((await state()).rates).toBeUndefined();
    await call('POST', '/api/items', { type: 'tee', name: 'There', price: 39.9, currency: 'EUR' });
    await until(async () => (await state()).rates);
    const s = await state();
    expect(s.rates!.of.GBP).toBe(0.83609);
    expect(s.items.find(i => i.name === 'There')).toMatchObject({ price: 39.9, currency: 'EUR' });
    await call('PATCH', '/api/settings', { currency: 'USD' });
    await new Promise(f => setTimeout(f, 900));
    expect(asked).toBe(1);
  });
  it('a new currency takes the limit along, and names the money of old prices', async () => {
    await start();
    await call('PATCH', '/api/settings', { budget: 100 });
    const x = (await call('POST', '/api/items', { type: 'tee', name: 'Old', price: 39.9 })).body
      .data;
    await call('PATCH', '/api/settings', { currency: 'JPY' });
    let s = await state();
    expect(s.settings).toMatchObject({ currency: 'JPY', budget: 20672 });
    expect(s.items.find(i => i.id === x.id)!.currency).toBe('GBP');
    down = true;
    forgetRates();
    await call('PATCH', '/api/settings', { currency: 'AED' });
    s = await state();
    expect(s.settings.currency).toBe('AED');
    expect(s.settings.budget, 'no limit rather than a wrong one').toBeUndefined();
  });
  it('without the bank everything goes on', async () => {
    down = true;
    await start('planner');
    await call('POST', '/api/items', { type: 'tee', name: 'There', price: 39.9, currency: 'EUR' });
    await until(() => asked > 0);
    const s = await state();
    expect(s.rates).toBeUndefined();
    expect(s.items).toHaveLength(1);
  });
});
describe('descriptions', () => {
  const photo = async () => {
    const f = await r.media.save(
      await sharp({ create: { width: 500, height: 600, channels: 3, background: '#555' } })
        .jpeg()
        .toBuffer(),
      'photo',
    );
    return f.id;
  };
  const add = async (p: Partial<Item>) =>
    (await call('POST', '/api/items', { type: 'tee', name: 'Band tee', ...p })).body.data as Item;
  const item = async (id: string) => (await state()).items.find(i => i.id === id)!;
  it('are written once, from the picture, with the styles it fits', async () => {
    Object.assign(process.env, ai.env, { ANTHROPIC_API_KEY: 'fake', AI_PROVIDER: 'anthropic' });
    ai.answers.look = {
      garments: [
        {
          n: 1,
          look: ' Washed-out dark grey T-shirt  with a white band print on the chest ',
          styles: ['street', 'casual'],
        },
      ],
    };
    await start('describe');
    const a = await add({ photos: { front: await photo() } });
    const none = await add({ name: 'No picture' });
    await until(async () => (await item(a.id)).look);
    expect(await item(a.id)).toMatchObject({
      look: 'Washed-out dark grey T-shirt with a white band print on the chest',
      styles: ['casual', 'street'],
    });
    expect((await item(none.id)).look).toBeUndefined();
    expect(ai.calls.filter(c => c.what === 'look')).toHaveLength(1);
    await call('PATCH', '/api/items/' + a.id, { notes: 'x' });
    await new Promise(f => setTimeout(f, 3000));
    expect(ai.calls.filter(c => c.what === 'look')).toHaveLength(1);
    // another picture is described again, unless the words are the person's own
    ai.answers.look = { garments: [{ n: 1, look: 'Green T-shirt', styles: ['smart'] }] };
    await call('PATCH', '/api/items/' + a.id, { photos: { front: await photo() } });
    await until(async () => (await item(a.id)).look === 'Green T-shirt');
    expect((await item(a.id)).styles, 'styles stay as they are').toEqual(['casual', 'street']);
    await call('PATCH', '/api/items/' + a.id, { look: 'My favourite', src: { look: 'you' } });
    await call('PATCH', '/api/items/' + a.id, { photos: { front: await photo() } });
    expect((await item(a.id)).look).toBe('My favourite');
  }, 20_000);
  it('a model that forgets one is not asked for ever, and without a model the words come from what is known', async () => {
    Object.assign(process.env, ai.env, { ANTHROPIC_API_KEY: 'fake', AI_PROVIDER: 'anthropic' });
    ai.answers.look = { garments: [] };
    await start('describe');
    const a = await add({
      colour: 'Faded blue',
      brand: 'Uniqlo',
      pattern: 'print',
      photos: { front: await photo() },
    });
    await until(async () => (await item(a.id)).look === '');
    await call('PATCH', '/api/items/' + a.id, { notes: 'x' });
    await new Promise(f => setTimeout(f, 2800));
    expect(ai.calls.filter(c => c.what === 'look')).toHaveLength(1);
    expect(lookOf(await item(a.id))).toBe('Printed faded blue T-shirt by Uniqlo');
  }, 20_000);
  it('one that cannot be read does not cost again and does not hold up the others', async () => {
    Object.assign(process.env, ai.env, { ANTHROPIC_API_KEY: 'fake', AI_PROVIDER: 'anthropic' });
    await start('describe');
    ai.answers.look = (c: { text: string }) => ({
      garments: c.text
        .split('\n')
        .map((l, k) => ({ n: k + 1, look: l.includes('Broken') ? 7 : 'Fine', styles: ['casual'] })),
    });
    const ids: string[] = [];
    for (const n of ['Broken', 'A', 'B']) {
      ids.push((await add({ name: n, photos: { front: await photo() } })).id);
    }
    await until(async () => (await state()).items.every(i => i.look !== undefined));
    expect((await Promise.all(ids.map(item))).map(i => i.look)).toEqual(['', 'Fine', 'Fine']);
    const paid = ai.calls.filter(c => c.what === 'look').length;
    await call('PATCH', '/api/items/' + ids[1], { notes: 'x' });
    await new Promise(f => setTimeout(f, 2900));
    expect(ai.calls.filter(c => c.what === 'look')).toHaveLength(paid);
  }, 25_000);
  it('a cut-out that comes later is not described again, and another kind of piece loses the styles that were guessed', async () => {
    Object.assign(process.env, ai.env, { ANTHROPIC_API_KEY: 'fake', AI_PROVIDER: 'anthropic' });
    ai.answers.look = { garments: [{ n: 1, look: 'Grey tee', styles: ['casual'] }] };
    await start('describe');
    const a = await add({ photos: { front: await photo() } });
    await until(async () => (await item(a.id)).look);
    await call('PATCH', '/api/items/' + a.id, { photos: { cut: await photo() } });
    expect((await item(a.id)).look).toBe('Grey tee');
    await call('PATCH', '/api/items/' + a.id, { type: 'blazer' });
    expect((await item(a.id)).styles).toBeUndefined();
    await call('PATCH', '/api/items/' + a.id, { styles: ['smart'], src: { styles: 'you' } });
    await call('PATCH', '/api/items/' + a.id, { type: 'shirt' });
    expect((await item(a.id)).styles).toEqual(['smart']);
  }, 20_000);
});
