// The washing machine: from its model to the instructions, by search, by a file, by photos or by hand.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { where } from '../../../shared/logic.ts';
import { settingText, washes } from '../../../shared/washing.ts';
import { manualPdf, PROGRAMMES } from '../../fakes/machine.ts';
import type { TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';
import {
  type MachineServices,
  machineNow,
  machineWhenRead,
  programmeOf,
  startMachineServices,
  WX_840,
} from '../../fixtures/machine.ts';
import { aPhoto } from '../../fixtures/photo.ts';

let services: MachineServices;
let dresser: TestDresser;

beforeAll(async () => {
  services = await startMachineServices();
});
afterAll(() => services.close());
beforeEach(async () => {
  dresser = await services.start();
});
afterEach(() => dresser.close());

const setUp = (machine: object = WX_840) => dresser.post('/api/machine', machine);
const whenRead = () => machineWhenRead(dresser);
const setUpAndRead = async (machine?: object) => {
  await setUp(machine);
  return whenRead();
};
const readingsOfManual = () => services.ai.calls.filter(call => call.what === 'read-manual');
const theSearchFinds = (answer: object) => {
  services.ai.answers['find-manual'] = { series: false, models: [], ...answer };
};
const aJpeg = async (name = 'a.jpg') => ({ name, type: 'image/jpeg', data: await aPhoto() });

describe('From the model to the instructions', () => {
  it('finds the manual and takes the programmes from it', async () => {
    const answer = await setUp();
    expect(answer.status).toBe(200);
    expect(answer.body.data.state).toBe('working');

    const machine = await whenRead();

    expect(machine).toMatchObject({
      brand: 'Norda',
      state: 'ready',
      kg: 8,
      manual: {
        title: 'Norda WX 840 instruction manual',
        url: services.manualUrl,
        pages: 40,
        file: true,
      },
    });
    expect(machine.step).toBeUndefined();
    expect(machine.programmes).toHaveLength(PROGRAMMES.length);
    expect(machine.programmes.flatMap(one => one.unsure)).toEqual([]);
  });

  it('reads only the pages that matter, twice', async () => {
    await setUpAndRead();

    const readings = readingsOfManual();
    expect(readings).toHaveLength(2);
    for (const { pdfs, text } of readings) {
      expect(pdfs).toBe(1);
      expect(text).toMatch(/pages .*14, 15.* of the manual/);
    }
    expect(dresser.server.store.spent(0)).toBeGreaterThan(0);
  });

  it('keeps the manual to look things up in', async () => {
    await setUpAndRead();

    const response = await dresser.server.app.inject({
      url: '/api/machine/manual',
      headers: { cookie: dresser.cookie, 'x-dresser': '1' },
    });

    expect(response.headers['content-type']).toMatch(/pdf/);
    expect(response.rawPayload.equals(await manualPdf())).toBe(true);
  });

  it('says when it is done, and knows that the machine dries', async () => {
    await setUpAndRead();

    const { notices, settings } = await dresser.state();
    const notice = notices.find(one => one.key === 'machine');
    expect(notice?.body).toBe(`${PROGRAMMES.length} programmes`);
    expect(settings).toMatchObject({ dryer: true });
    expect(settings.dries!.map(one => one.name)).toEqual([
      'Cupboard Dry',
      'Iron Dry',
      'Low Heat Dry',
    ]);
  });

  it('gives each load its programme', async () => {
    const machine = await setUpAndRead();
    await dresser.post('/api/sample');
    const { items } = await dresser.state();

    const loads = washes(
      items.map(garment => ({ ...garment, status: 'basket' as const })),
      machine,
    );

    expect(loads.filter(load => load.set).length).toBeGreaterThan(2);
    const wool = loads.find(load => load.k === 'wool')!;
    expect(settingText(wool)).toBe('Wool · 30° · 800 rpm · 40 min');
  });

  it('takes brand and model from a photo of the plate, and saves nothing yet', async () => {
    const answer = await dresser.upload('/api/machine/photo', [await aJpeg()]);

    expect(answer.body.data).toEqual({ ...WX_840, kg: 8 });
    expect(await machineNow(dresser)).toBeUndefined();
  });

  it('says so when there is no model number in a photo', async () => {
    services.ai.answers['identify-machine'] = { brand: null, model: null, kg: null, washer: true };

    const answer = await dresser.upload('/api/machine/photo', [await aJpeg()]);

    expect(answer.body.error).toBe('No model number in this photo');
  });
});

describe('The search for the manual', () => {
  it('never uses the manual of another machine on its own, only when it is chosen', async () => {
    const other = { title: 'Some manual', url: services.otherManualUrl };
    theSearchFinds({ manuals: [{ ...other, exact: true, language: null }] });

    const machine = await setUpAndRead();
    expect(machine).toMatchObject({ state: 'failed', error: 'No manual for exactly this model' });
    expect(machine.programmes).toEqual([]);
    expect(machine.found).toHaveLength(1);
    expect(readingsOfManual()).toEqual([]);

    await dresser.post('/api/machine/manual', { url: machine.found![0].url, title: other.title });
    expect((await whenRead()).manual).toMatchObject({ other: true });
  });

  it('does not open an address that the search did not name', async () => {
    services.ai.unnamed.push('/support/wx840');

    expect(await setUpAndRead()).toMatchObject({ state: 'failed', error: 'No manual found' });
  });

  it('trusts the PDF itself to name the model when the search does not say what it found', async () => {
    withEnv({
      ANTHROPIC_API_KEY: undefined,
      OPENROUTER_API_KEY: 'fake',
      OPENROUTER_BASE_URL: services.ai.env.OPENROUTER_BASE_URL,
    });
    const url = services.manualUrl;
    theSearchFinds({
      manuals: [{ title: 'WX 840 manual', url, exact: true, language: 'English' }],
    });

    expect(await setUpAndRead()).toMatchObject({ state: 'ready', manual: { url } });
  });
});

describe('A series instead of a model', () => {
  const SERIES = { brand: 'Norda', model: 'CareLine 600' };

  beforeEach(() => {
    theSearchFinds({
      manuals: [{ title: 'WX 840', url: services.manualUrl, exact: true, language: null }],
      series: true,
      models: ['WX 840', 'WX 841', 'WX 840'],
    });
  });

  it('asks which one it is instead of reading some manual', async () => {
    const machine = await setUpAndRead(SERIES);

    expect(machine).toMatchObject({
      state: 'failed',
      error: 'CareLine 600 is a series. Which one is yours?',
      models: ['WX 840', 'WX 841'],
    });
    expect(readingsOfManual()).toEqual([]);
  });

  it('goes on when one is chosen', async () => {
    await setUpAndRead(SERIES);
    services.answerWell();

    const machine = await setUpAndRead(WX_840);

    expect(machine).toMatchObject({ state: 'ready', model: 'WX 840' });
    expect(machine.models).toBeUndefined();
  });
});

describe('A manual that is sent', () => {
  beforeEach(async () => {
    theSearchFinds({ manuals: [] });
    await setUpAndRead();
  });

  it('is read as a PDF and kept', async () => {
    const pdf = { name: 'my manual.pdf', type: 'application/pdf', data: await manualPdf() };

    expect((await dresser.upload('/api/machine/manual', [pdf])).status).toBe(200);

    expect(await whenRead()).toMatchObject({
      state: 'ready',
      manual: { title: 'my manual', file: true },
    });
  });

  it('is read from photos, which are not kept, also not the PDF from before', async () => {
    const pdf = { name: 'my manual.pdf', type: 'application/pdf', data: await manualPdf() };
    await dresser.upload('/api/machine/manual', [pdf]);
    await whenRead();

    const photos = [await aJpeg('a.jpg'), await aJpeg('b.jpg')];
    expect((await dresser.upload('/api/machine/manual', photos)).status).toBe(200);

    expect(await whenRead()).toMatchObject({
      state: 'ready',
      manual: { title: 'Photos of the manual', pages: 2 },
    });
    expect(services.ai.calls.at(-1)!.images).toBe(2);
    const database = dresser.server.store.db.$client;
    const kept = database.prepare("select count(*) n from media where kind='manual'").get();
    expect(kept).toEqual({ n: 0 });
  });
});

describe('Corrections', () => {
  const change = (programmes: unknown[]) => dresser.patch('/api/machine', { programmes });

  it('can be undone', async () => {
    const machine = await setUpAndRead();
    const corrected = machine.programmes.map(one =>
      one.name === 'Wool' ? { ...one, spin: 400 } : one,
    );

    const { body } = await change(corrected);
    expect(programmeOf(await machineNow(dresser), 'Wool').spin).toBe(400);

    await dresser.post(`/api/undo/${body.undo}`);
    expect(programmeOf(await machineNow(dresser), 'Wool').spin).toBe(800);
  });

  it('stay when the manual is read again', async () => {
    const machine = await setUpAndRead();
    const own = { ...machine.programmes[0], id: 'mine', name: 'My favourite', by: 'you' };
    await change([...machine.programmes, own]);

    await dresser.post('/api/machine/manual', { url: services.manualUrl });

    expect(programmeOf(await whenRead(), 'My favourite')).toBeTruthy();
  });

  it('are all there is without a key: the machine is saved and filled in by hand', async () => {
    withEnv({ ANTHROPIC_API_KEY: undefined });

    expect((await setUp()).body.data).toMatchObject({ state: 'ready', programmes: [] });
    const refused = await dresser.post('/api/machine/manual', { url: services.manualUrl });
    expect(refused.body.code).toBe('no_ai');

    expect((await change([PROGRAMMES[5]])).status).toBe(200);
    expect((await machineNow(dresser)).programmes).toHaveLength(1);
  });
});

it('A machine that is taken away while it is read stays away', async () => {
  await setUp();
  await dresser.delete('/api/machine');

  expect(await whenRead()).toBeUndefined();
});

it('The time of the programme is the time in the machine', async () => {
  await dresser.post('/api/sample');
  const { id } = (await dresser.state()).items.find(garment => garment.type === 'tee')!;

  await dresser.post('/api/laundry/start', { ids: [id], minutes: 45, minutesAgo: 50 });

  expect(where(await dresser.item(id)).k).toBe('drying');
});
