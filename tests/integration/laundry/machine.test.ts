// The washing machine: finding its manual, picking the pages, reading them twice, and what happens when a reading is wrong.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Dresser } from '../../../server/core/context.ts';
import { apart } from '../../../server/core/isolate.ts';
import { names } from '../../../server/modules/laundry/manual-finder/fetch-manual.ts';
import type { Read } from '../../../server/modules/laundry/manual-reader/manual-reader.schema.ts';
import { pagesFor } from '../../../server/modules/laundry/manual-reader/pages-to-read.ts';
import { settle } from '../../../server/modules/laundry/manual-reader/settle-readings.ts';
import type { Machine, State } from '../../../shared/types.ts';
import { settingText, washes } from '../../../shared/washing.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { answersFor, manualPdf, PROGRAMMES, READING, startMaker } from '../../fakes/machine.ts';
import { withEnv } from '../../fixtures/environment.ts';
import { signIn } from '../../fixtures/session.ts';

let r: Dresser;
let dir: string;
let cookie = '';
let claude: FakeAI;
let maker: Awaited<ReturnType<typeof startMaker>>;
let pdf: Buffer;
let texts: string[];
const call = async (
  method: any,
  url: string,
  body?: unknown,
  headers: Record<string, string> = {},
) => {
  const x = await r.app.inject({
    method,
    url,
    headers: { 'x-dresser': '1', ...(cookie && { cookie }), ...headers },
    ...(body !== undefined && { payload: body as any }),
  });
  return {
    status: x.statusCode,
    body: /json/.test(String(x.headers['content-type'])) ? x.json() : x.rawPayload,
    headers: x.headers,
  };
};
const now = async () => ((await call('GET', '/api/state')).body as State).machine!;
const done = async () => {
  await r.jobs.idle(60_000);
  return now();
};
const send = (url: string, files: { name: string; type: string; data: Buffer }[]) => {
  const b = 'xxBOUNDxx';
  return call(
    'POST',
    url,
    Buffer.concat([
      ...files.flatMap(f => [
        Buffer.from(
          `--${b}\r\ncontent-disposition: form-data; name="file"; filename="${f.name}"\r\ncontent-type: ${f.type}\r\n\r\n`,
        ),
        f.data,
        Buffer.from('\r\n'),
      ]),
      Buffer.from(`--${b}--\r\n`),
    ]),
    { 'content-type': `multipart/form-data; boundary=${b}` },
  );
};
const photo = () =>
  sharp({ create: { width: 900, height: 700, channels: 3, background: '#ccc' } })
    .jpeg()
    .toBuffer();
const like = (f: (x: Read) => void): Read => {
  const x = structuredClone(READING);
  f(x);
  return x;
};
const of = (m: { programmes: Machine['programmes'] }, n: string) =>
  m.programmes.find(p => p.name === n)!;
beforeAll(async () => {
  claude = await startFakeAI();
  maker = await startMaker();
  pdf = await manualPdf();
  texts = await apart('pages', new Uint8Array(pdf));
  Object.assign(process.env, {
    ANTHROPIC_BASE_URL: claude.url,
    DRESSER_ALLOW_PRIVATE_FETCH: 'only',
  });
});
afterAll(async () => {
  await claude.close();
  await maker.close();
});
beforeEach(async () => {
  claude.calls.length = 0;
  claude.odd.length = 0;
  claude.unnamed.length = 0;
  Object.assign(claude.answers, answersFor(maker.url));
  dir = mkdtempSync(join(tmpdir(), 'dresser-'));
  cookie = '';
  const { build } = await import('../../../server/app.ts');
  const { core } = await import('../../../server/modules/wardrobe/wardrobe.routes.ts');
  const { machine } = await import('../../../server/modules/laundry/machine.routes.ts');
  r = await build({ db: ':memory:', dir, quiet: true, modules: [core, machine] });
  cookie = await signIn(r);
  process.env.ANTHROPIC_API_KEY = 'fake';
  r.jobs.start();
});
afterEach(async () => {
  await r.app.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('the pages worth reading', () => {
  it('are the programme tables, the drawer, the settings and how to prepare laundry, in one language', () => {
    const p = pagesFor(texts);
    for (const n of [9, 10, 11, 14, 15, 16]) {
      expect(p).toContain(n);
    }
    expect(p.every(n => n <= 20)).toBe(true);
    expect(p.length).toBeLessThan(12);
  });
  it('none when the PDF only holds pictures', async () =>
    expect(pagesFor(await apart('pages', new Uint8Array(await manualPdf({ scan: true }))))).toEqual(
      [],
    ));
  it('the manual names the machine, its family, or neither', () => {
    expect(names(texts, 'WX 840')).toBe('yes');
    expect(names(texts, 'wx-840/02')).toBe('yes');
    expect(names(texts, 'AB 1234')).toBe('no');
    expect(names([...texts, 'For models WGB2560.. and others'], 'WGB2560H0')).toBe('family');
    expect(names([''], 'WX 840')).toBe('unknown');
  });
});
describe('two readings', () => {
  it('that agree with each other and with the page leave nothing to check', () => {
    const m = settle(READING, READING, texts);
    expect(m.programmes.map(p => [p.name, p.unsure])).toEqual(PROGRAMMES.map(p => [p.name, []]));
    expect(m).toMatchObject({
      kg: 8,
      dryKg: 5,
      spins: [0, 400, 600, 800, 1000, 1200, 1400],
      drawer: { main: 'II', softener: 'III' },
    });
    expect(of(m, 'Wool')).toMatchObject({
      temps: [0, 20, 30, 40],
      spin: 800,
      kg: 2,
      fabrics: ['wool', 'hand'],
      action: 'verymild',
      softener: false,
      page: 14,
    });
  });
  it('that differ keep the gentler figure and ask', () => {
    const m = settle(
      READING,
      like(x => {
        const w = x.programmes.find(p => p.name === 'Wool')!;
        w.maxSpin = 600;
        w.temps = [0, 20, 30];
        w.maxKg = 3;
      }),
      texts,
    );
    expect(of(m, 'Wool')).toMatchObject({
      spin: 600,
      temps: [0, 20, 30],
      kg: 2,
      unsure: ['temps', 'spin', 'kg'],
    });
  });
  it('wool only counts when both say so', () => {
    const m = settle(
      READING,
      like(x => {
        x.programmes.find(p => p.name === 'Wool')!.fabrics = ['delicate'];
      }),
      texts,
    );
    expect(of(m, 'Wool')).toMatchObject({ fabrics: [], unsure: ['fabrics'] });
  });
  it('both wrong in the same way: the page gives it away', () => {
    const bad = like(x => {
      const w = x.programmes.find(p => p.name === 'Delicates')!;
      w.maxSpin = 1100;
      w.maxKg = 5;
    });
    const m = settle(bad, bad, texts);
    expect(of(m, 'Delicates').unsure).toEqual(['spin', 'kg']);
  });
  it('a programme that only one of them saw and that is not on the page is dropped', () => {
    const m = settle(
      like(x => {
        x.programmes.push({ ...x.programmes[0], name: 'Turbo Plus' });
      }),
      READING,
      texts,
    );
    expect(of(m, 'Turbo Plus')).toBeUndefined();
    const n = settle(
      like(x => {
        x.programmes.splice(5, 1);
      }),
      READING,
      texts,
    );
    expect(of(n, 'Wool').unsure).toContain('name');
  });
  it('a printed range covers the temperatures in between', () => {
    const x = like(x => {
      x.programmes.find(p => p.name === 'Cottons')!.temps = [0, 60, 90];
      const e = x.programmes.find(p => p.name === 'Eco 40-60')!;
      e.temps = [];
    });
    const m = settle(x, x, texts);
    expect(of(m, 'Cottons')).toMatchObject({ temps: [0, 20, 30, 40, 60, 90], unsure: [] });
    expect(of(m, 'Eco 40-60').temps).toEqual([40]);
  });
  it('a maximum is turned into the temperatures the machine has', () => {
    const x = like(x => {
      const w = x.programmes.find(p => p.name === 'Wool')!;
      w.temps = [];
      w.maxTemp = 40;
    });
    expect(of(settle(x, x, texts), 'Wool')).toMatchObject({ temps: [0, 20, 30, 40], unsure: [] });
  });
});
describe('two readings of what dries', () => {
  const dry = (x: Read, n = 'Cupboard Dry') => x.programmes.find(p => p.name === n)!;
  it('programme, heat, dryness, load and time come from the table', () => {
    const m = settle(READING, READING, texts);
    expect(of(m, 'Cupboard Dry')).toMatchObject({
      use: 'dry',
      fabrics: ['cotton', 'towels'],
      action: 'normal',
      level: 'cupboard',
      kg: 5,
      minutes: 150,
      temps: [],
      page: 16,
    });
    expect(of(m, 'Cupboard Dry').spin).toBeUndefined();
    expect(of(m, 'Low Heat Dry').action).toBe('mild');
    expect(of(m, 'Wash and Dry 60')).toMatchObject({ use: 'washdry', temps: [30, 40], kg: 1 });
  });
  it('where they differ the smaller load, the lower dryness and the higher heat are assumed, to be checked', () => {
    const m = settle(
      READING,
      like(x => {
        Object.assign(dry(x), { maxKg: 4, dryness: 'extra' });
        Object.assign(dry(x, 'Low Heat Dry'), { action: 'normal' });
      }),
      texts,
    );
    expect(of(m, 'Cupboard Dry')).toMatchObject({
      kg: 4,
      level: 'cupboard',
      unsure: ['kg', 'level'],
    });
    expect(of(m, 'Low Heat Dry')).toMatchObject({ action: 'normal', unsure: ['fabrics'] });
  });
  it('one that only one of them says dries is never used', () => {
    const m = settle(
      READING,
      like(x => {
        dry(x).dries = false;
        dry(x, 'Wash and Dry 60').dries = false;
      }),
      texts,
    );
    expect(of(m, 'Cupboard Dry')).toMatchObject({ use: 'other', unsure: ['fabrics', ...[]] });
    expect(of(m, 'Wash and Dry 60').use).toBe('washdry');
  }); // and that one is no plain wash
  it('a load that is not on the page is marked', () => {
    const bad = like(x => {
      dry(x).maxKg = 7;
    });
    expect(of(settle(bad, bad, texts), 'Cupboard Dry').unsure).toEqual(['kg']);
  });
});
describe('from the model to the instructions', () => {
  it('finds the manual, reads it and uses it', async () => {
    const a = await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    expect(a.status).toBe(200);
    expect(a.body.data.state).toBe('working');
    const m = await done();
    expect(m).toMatchObject({
      state: 'ready',
      kg: 8,
      manual: {
        title: 'Norda WX 840 instruction manual',
        url: maker.url + '/manuals/wx840_en.pdf',
        pages: 40,
        file: true,
      },
    });
    expect(m.step).toBeUndefined();
    expect(m.programmes).toHaveLength(PROGRAMMES.length);
    expect(m.programmes.every(p => !p.unsure.length)).toBe(true);
    const reads = claude.calls.filter(c => c.what === 'read-manual');
    expect(reads).toHaveLength(2);
    expect(reads.every(c => c.pdfs === 1 && /pages .*14, 15.* of the manual/.test(c.text))).toBe(
      true,
    );
    expect(r.store.spent(0)).toBeGreaterThan(0);
    const file = await call('GET', '/api/machine/manual');
    expect(file.headers['content-type']).toMatch(/pdf/);
    expect((file.body as Buffer).equals(pdf)).toBe(true);
    const s = (await call('GET', '/api/state')).body as State;
    expect(s.notices.find(n => n.key === 'machine')?.body).toBe(`${PROGRAMMES.length} programmes`);
    expect(s.settings).toMatchObject({ dryer: true });
    expect(s.settings.dries!.map(p => p.name)).toEqual([
      'Cupboard Dry',
      'Iron Dry',
      'Low Heat Dry',
    ]);
    await call('POST', '/api/sample');
    const w = washes(
      ((await call('GET', '/api/state')).body as State).items.map(i => ({
        ...i,
        status: 'basket' as const,
      })),
      m,
    );
    expect(w.filter(x => x.set).length).toBeGreaterThan(2);
    expect(settingText(w.find(x => x.k === 'wool')!)).toBe('Wool · 30° · 800 rpm · 40 min');
    expect((await now()).brand).toBe('Norda');
  });
  it('a manual for another machine is never used on its own', async () => {
    claude.answers['find-manual'] = {
      manuals: [
        {
          title: 'Some manual',
          url: maker.url + '/manuals/zz100_en.pdf',
          exact: true,
          language: null,
        },
      ],
      series: false,
      models: [],
    };
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    const m = await done();
    expect(m).toMatchObject({ state: 'failed', error: 'No manual for exactly this model' });
    expect(m.programmes).toEqual([]);
    expect(m.found).toHaveLength(1);
    expect(claude.calls.some(c => c.what === 'read-manual')).toBe(false);
    await call('POST', '/api/machine/manual', { url: m.found![0].url, title: 'Some manual' });
    expect((await done()).manual).toMatchObject({ other: true });
  });
  it('an address the search did not name is not opened', async () => {
    claude.unnamed.push('/support/wx840');
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    expect(await done()).toMatchObject({ state: 'failed', error: 'No manual found' });
  });
  it('reads a PDF and photos that are sent', async () => {
    claude.answers['find-manual'] = { manuals: [] };
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    await done();
    expect(
      (
        await send('/api/machine/manual', [
          { name: 'my manual.pdf', type: 'application/pdf', data: pdf },
        ])
      ).status,
    ).toBe(200);
    expect(await done()).toMatchObject({
      state: 'ready',
      manual: { title: 'my manual', file: true },
    });
    expect(
      (
        await send('/api/machine/manual', [
          { name: 'a.jpg', type: 'image/jpeg', data: await photo() },
          { name: 'b.jpg', type: 'image/jpeg', data: await photo() },
        ])
      ).status,
    ).toBe(200);
    const m = await done();
    expect(m).toMatchObject({
      state: 'ready',
      manual: { title: 'Photos of the manual', pages: 2 },
    });
    expect(claude.calls.at(-1)!.images).toBe(2);
    expect(
      r.store.db.$client.prepare("select count(*) n from media where kind='manual'").get(),
    ).toEqual({ n: 0 });
  });
  it('brand and model come from a photo of the plate, and nothing is saved yet', async () => {
    const a = await send('/api/machine/photo', [
      { name: 'a.jpg', type: 'image/jpeg', data: await photo() },
    ]);
    expect(a.body.data).toEqual({ brand: 'Norda', model: 'WX 840', kg: 8 });
    expect(await now()).toBeUndefined();
    claude.answers['identify-machine'] = { brand: null, model: null, kg: null, washer: true };
    expect(
      (
        await send('/api/machine/photo', [
          { name: 'a.jpg', type: 'image/jpeg', data: await photo() },
        ])
      ).body.error,
    ).toBe('No model number in this photo');
  });
  it('corrections stay, also when the manual is read again, and can be undone', async () => {
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    const m = await done();
    const own = { ...m.programmes[0], id: 'mine', name: 'My favourite', by: 'you' as const };
    const a = await call('PATCH', '/api/machine', {
      programmes: [...m.programmes.map(p => (p.name === 'Wool' ? { ...p, spin: 400 } : p)), own],
    });
    expect(of(await now(), 'Wool').spin).toBe(400);
    await call('POST', '/api/undo/' + a.body.undo);
    expect(of(await now(), 'Wool').spin).toBe(800);
    await call('PATCH', '/api/machine', { programmes: [...m.programmes, own] });
    await call('POST', '/api/machine/manual', { url: maker.url + '/manuals/wx840_en.pdf' });
    expect(of(await done(), 'My favourite')).toBeTruthy();
  });
  it('without a key it is saved and filled in by hand', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(
      (await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' })).body.data,
    ).toMatchObject({ state: 'ready', programmes: [] });
    expect(
      (await call('POST', '/api/machine/manual', { url: maker.url + '/x.pdf' })).body.code,
    ).toBe('no_ai');
    expect((await call('PATCH', '/api/machine', { programmes: [PROGRAMMES[5]] })).status).toBe(200);
    expect((await now()).programmes).toHaveLength(1);
  });
  it('taken away while it is read: it stays away', async () => {
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    await call('DELETE', '/api/machine');
    expect(await done()).toBeUndefined();
  });
  it('the time of the programme is the time in the machine', async () => {
    await call('POST', '/api/sample');
    const s = (await call('GET', '/api/state')).body as State;
    const id = s.items.find(i => i.type === 'tee')!.id;
    await call('POST', '/api/laundry/start', { ids: [id], minutes: 45, minutesAgo: 50 });
    const { where } = await import('../../../shared/logic.ts');
    expect(
      where(((await call('GET', '/api/state')).body as State).items.find(i => i.id === id)!).k,
    ).toBe('drying');
  });
});
describe('A search that does not say what it found', () => {
  it('still finds the manual, because the PDF itself names the model', async () => {
    withEnv({
      ANTHROPIC_API_KEY: undefined,
      OPENROUTER_API_KEY: 'fake',
      OPENROUTER_BASE_URL: claude.env.OPENROUTER_BASE_URL,
    });
    const url = `${maker.url}/manuals/wx840_en.pdf`;
    claude.answers['find-manual'] = {
      manuals: [{ title: 'WX 840 manual', url, exact: true, language: 'English' }],
      series: false,
      models: [],
    };

    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    const machine = await done();

    expect(machine).toMatchObject({ state: 'ready', manual: { url } });
  });
});

describe('A series instead of a model', () => {
  beforeEach(() => {
    claude.answers['find-manual'] = {
      manuals: [
        { title: 'WX 840', url: `${maker.url}/manuals/wx840_en.pdf`, exact: true, language: null },
      ],
      series: true,
      models: ['WX 840', 'WX 841', 'WX 840'],
    };
  });

  it('asks which one it is instead of reading some manual', async () => {
    await call('POST', '/api/machine', { brand: 'Norda', model: 'CareLine 600' });
    const machine = await done();

    expect(machine).toMatchObject({
      state: 'failed',
      error: 'CareLine 600 is a series. Which one is yours?',
      models: ['WX 840', 'WX 841'],
    });
    expect(claude.calls.filter(c => c.what === 'read-manual')).toEqual([]);
  });

  it('goes on when one is chosen', async () => {
    await call('POST', '/api/machine', { brand: 'Norda', model: 'CareLine 600' });
    await done();
    Object.assign(claude.answers, answersFor(maker.url));

    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    const machine = await done();

    expect(machine).toMatchObject({ state: 'ready', model: 'WX 840' });
    expect(machine.models).toBeUndefined();
  });
});

describe('drying', () => {
  const settings = async () => ((await call('GET', '/api/state')).body as State).settings;
  it('a dryer of its own is read, corrected and removed without touching the washing machine', async () => {
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    const m = await done();
    const wash = m.programmes.filter(p => p.use === 'wash');
    await call('PATCH', '/api/machine', { programmes: wash });
    expect((await settings()).dryer).toBe(false);
    await call('PATCH', '/api/settings', { dryer: false }); // said once, before there was one
    expect(
      (await call('POST', '/api/machine?of=dryer', { brand: 'Norda', model: 'WX 840' })).body.data
        .state,
    ).toBe('working');
    await done();
    const s = (await call('GET', '/api/state')).body as State;
    expect(s.dryer).toMatchObject({ state: 'ready', model: 'WX 840', manual: { file: true } });
    expect(s.machine!.programmes).toHaveLength(wash.length);
    expect(s.settings.dryer).toBe(true);
    expect(s.settings.dries).toHaveLength(3);
    expect(s.notices.find(n => n.key === 'dryer')).toMatchObject({
      title: 'Tumble dryer ready',
      link: '#laundry-dryer',
    });
    expect(claude.calls.filter(c => c.what === 'read-manual').at(-1)!.text).toMatch(
      /of a tumble dryer/,
    );
    expect((await call('GET', '/api/machine/manual?of=dryer')).status).toBe(200);
    await call('PATCH', '/api/settings', { dryer: false });
    expect((await settings()).dries).toBeUndefined();
    await call('PATCH', '/api/settings', { dryer: true });
    expect((await settings()).dries).toHaveLength(3);
    await call('DELETE', '/api/machine?of=dryer');
    expect((await call('GET', '/api/state')).body.dryer).toBeUndefined();
    expect((await now()).programmes).toHaveLength(wash.length);
    expect((await call('GET', '/api/machine?of=oven')).status).toBe(404);
    expect((await call('PATCH', '/api/machine?of=oven', {})).status).toBe(400);
  });
  it('a machine without a drying load on file dries less than it washes', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840', kg: 10 });
    await call('PATCH', '/api/machine', {
      programmes: PROGRAMMES.filter(p => p.use === 'dry').map(({ kg: _, ...p }) => p),
    });
    expect((await settings()).dries!.map(p => p.kg)).toEqual([6, 6, 3]);
    await call('PATCH', '/api/machine', { dryKg: 5 });
    expect((await settings()).dries!.map(p => p.kg)).toEqual([5, 5, 2.5]);
  });
});
describe('the example machine', () => {
  const state = async () => (await call('GET', '/api/state')).body as State;
  it('comes with the sample wardrobe and goes with it', async () => {
    await call('POST', '/api/sample');
    const s = await state();
    expect(s.machine).toMatchObject({ sample: true, dryKg: 6 });
    expect(s.machine!.manual).toBeUndefined();
    expect(s.machine!.programmes.every(p => p.by === 'example' && !p.page)).toBe(true);
    expect(s.settings.dryer).toBe(true);
    const w = washes(
      s.items.filter(i => i.status === 'basket'),
      s.machine,
      s.settings,
    );
    expect(w.map(x => x.name).sort()).toEqual(['Darks', 'Delicate darks', 'Lights', 'Wool']);
    expect(w.every(x => x.set)).toBe(true);
    expect(new Set(w.flatMap(x => x.tumble.map(t => t.programme!.name)))).toEqual(
      new Set(['Gentle Dry', 'Cupboard Dry']),
    );
    await call('DELETE', '/api/sample');
    const e = await state();
    expect(e.machine).toBeUndefined();
    expect(e.settings.dryer).toBe(false);
  });
  it('stays once somebody changed it', async () => {
    await call('POST', '/api/sample');
    await call('PATCH', '/api/machine', {
      programmes: (await now()).programmes.map(p =>
        p.name === 'Wool' ? { ...p, minutes: 50 } : p,
      ),
    });
    expect((await now()).sample).toBeUndefined();
    await call('DELETE', '/api/sample');
    expect(of(await now(), 'Wool').minutes).toBe(50);
  });
  it('never takes the place of a real one', async () => {
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    await done();
    await call('POST', '/api/sample');
    expect(await now()).toMatchObject({ model: 'WX 840' });
    await call('DELETE', '/api/sample');
    expect(await now()).toMatchObject({ model: 'WX 840' });
  });
  it('makes way for one', async () => {
    await call('POST', '/api/sample');
    await call('POST', '/api/machine', { brand: 'Norda', model: 'WX 840' });
    const m = await done();
    expect(m).toMatchObject({ model: 'WX 840', kg: 8 });
    expect(m.sample).toBeUndefined();
    expect(m.programmes.some(p => p.by === 'example')).toBe(false);
  });
  it('asked for again it adds only what is missing', async () => {
    await call('POST', '/api/sample');
    r.store.change(() => {
      const { care: _, ...tee } = r.store.need('item', 's2');
      r.store.put('item', { ...tee, name: 'My tee', status: 'ready' });
      r.store.del('item', 's33');
      r.store.setKv('machine', null);
    });
    await call('PATCH', '/api/settings', { homeSet: [] });
    await call('PATCH', '/api/items/s4', {
      care: { wash: 'hand', temp: 30, tumble: false, iron: 0, bleach: false },
    });
    await call('POST', '/api/sample');
    const s = await state();
    const i = (id: string) => s.items.find(x => x.id === id)!;
    expect(i('s2')).toMatchObject({ name: 'My tee', status: 'ready', care: { heat: 1 } });
    expect(i('s33')).toBeTruthy();
    expect(i('s4').care!.wash).toBe('hand');
    expect(s.machine!.sample).toBe(true);
    expect(s.settings.homeSet).toEqual([]);
  });
});
