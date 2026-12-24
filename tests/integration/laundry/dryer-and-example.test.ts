// A tumble dryer of its own next to the washing machine, and the example machine that comes with the sample wardrobe.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { washes } from '../../../shared/washing.ts';
import { PROGRAMMES } from '../../fakes/machine.ts';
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
import { aCareLabel } from '../../fixtures/wardrobe.ts';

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

const setUpAndRead = async () => {
  await dresser.post('/api/machine', WX_840);
  return machineWhenRead(dresser);
};
const settings = async () => (await dresser.state()).settings;

describe('A dryer of its own', () => {
  let washingProgrammes: number;

  beforeEach(async () => {
    const machine = await setUpAndRead();
    const onlyWashing = machine.programmes.filter(one => one.use === 'wash');
    washingProgrammes = onlyWashing.length;
    await dresser.patch('/api/machine', { programmes: onlyWashing });
  });
  const setUpDryer = async () => {
    const answer = await dresser.post('/api/machine?of=dryer', WX_840);
    await dresser.jobsDone();
    return answer;
  };

  it('is not there when the washing machine only washes', async () => {
    expect((await settings()).dryer).toBe(false);
  });

  it('is read without touching the washing machine', async () => {
    const answer = await setUpDryer();

    expect(answer.body.data.state).toBe('working');
    const { dryer, machine, notices } = await dresser.state();
    expect(dryer).toMatchObject({ state: 'ready', model: 'WX 840', manual: { file: true } });
    expect(machine!.programmes).toHaveLength(washingProgrammes);
    expect(notices.find(one => one.key === 'dryer')).toMatchObject({
      title: 'Tumble dryer ready',
      link: '#laundry-dryer',
    });
    const readings = services.ai.calls.filter(call => call.what === 'read-manual');
    expect(readings.at(-1)!.text).toMatch(/of a tumble dryer/);
    expect((await dresser.get('/api/machine/manual?of=dryer')).status).toBe(200);
  });

  it('counts although they said once, before there was one, that there is none', async () => {
    await dresser.patch('/api/settings', { dryer: false });

    await setUpDryer();

    const { dryer, dries } = await settings();
    expect(dryer).toBe(true);
    expect(dries).toHaveLength(3);
  });

  it('can be switched off and on', async () => {
    await setUpDryer();

    await dresser.patch('/api/settings', { dryer: false });
    expect((await settings()).dries).toBeUndefined();

    await dresser.patch('/api/settings', { dryer: true });
    expect((await settings()).dries).toHaveLength(3);
  });

  it('is removed without touching the washing machine', async () => {
    await setUpDryer();

    await dresser.delete('/api/machine?of=dryer');

    expect((await dresser.state()).dryer).toBeUndefined();
    expect((await machineNow(dresser)).programmes).toHaveLength(washingProgrammes);
  });

  it('is one of two machines, and there is no third', async () => {
    expect((await dresser.get('/api/machine?of=oven')).status).toBe(404);
    expect((await dresser.patch('/api/machine?of=oven', {})).status).toBe(400);
  });
});

it('A machine without a drying load on file dries less than it washes', async () => {
  withEnv({ ANTHROPIC_API_KEY: undefined });
  await dresser.post('/api/machine', { ...WX_840, kg: 10 });
  const loads = async () => (await settings()).dries!.map(one => one.kg);
  const withoutLoad = PROGRAMMES.filter(one => one.use === 'dry').map(({ kg: _, ...rest }) => rest);

  await dresser.patch('/api/machine', { programmes: withoutLoad });
  expect(await loads()).toEqual([6, 6, 3]);

  await dresser.patch('/api/machine', { dryKg: 5 });
  expect(await loads()).toEqual([5, 5, 2.5]);
});

describe('The example machine', () => {
  const addSample = () => dresser.post('/api/sample');
  const removeSample = () => dresser.delete('/api/sample');

  it('comes with the sample wardrobe, marked as an example', async () => {
    await addSample();

    const { machine, settings: withSample } = await dresser.state();
    expect(machine).toMatchObject({ sample: true, dryKg: 6 });
    expect(machine!.manual).toBeUndefined();
    for (const programme of machine!.programmes) {
      expect(programme.by).toBe('example');
      expect(programme.page).toBeFalsy();
    }
    expect(withSample.dryer).toBe(true);
  });

  it('has a programme for every load of the sample wardrobe', async () => {
    await addSample();
    const { items, machine, settings: withSample } = await dresser.state();

    const basket = items.filter(garment => garment.status === 'basket');
    const loads = washes(basket, machine, withSample);

    expect(loads.map(load => load.name).sort()).toEqual([
      'Darks',
      'Delicate darks',
      'Lights',
      'Wool',
    ]);
    expect(loads.every(load => load.set)).toBe(true);
    const dryings = loads.flatMap(load => load.tumble.map(tumble => tumble.programme!.name));
    expect(new Set(dryings)).toEqual(new Set(['Gentle Dry', 'Cupboard Dry']));
  });

  it('goes with the sample wardrobe', async () => {
    await addSample();

    await removeSample();

    const { machine, settings: withoutSample } = await dresser.state();
    expect(machine).toBeUndefined();
    expect(withoutSample.dryer).toBe(false);
  });

  it('stays once somebody changed it', async () => {
    await addSample();
    const { programmes } = await machineNow(dresser);
    const changed = programmes.map(one => (one.name === 'Wool' ? { ...one, minutes: 50 } : one));
    await dresser.patch('/api/machine', { programmes: changed });
    expect((await machineNow(dresser)).sample).toBeUndefined();

    await removeSample();

    expect(programmeOf(await machineNow(dresser), 'Wool').minutes).toBe(50);
  });

  it('never takes the place of a real one', async () => {
    await setUpAndRead();

    await addSample();
    expect(await machineNow(dresser)).toMatchObject({ model: 'WX 840' });

    await removeSample();
    expect(await machineNow(dresser)).toMatchObject({ model: 'WX 840' });
  });

  it('makes way for a real one', async () => {
    await addSample();

    const machine = await setUpAndRead();

    expect(machine).toMatchObject({ model: 'WX 840', kg: 8 });
    expect(machine.sample).toBeUndefined();
    expect(machine.programmes.map(one => one.by)).not.toContain('example');
  });

  it('adds only what is missing when it is asked for again', async () => {
    await addSample();
    const { store } = dresser.server;
    store.change(() => {
      const { care: _, ...tee } = store.need('item', 's2');
      store.put('item', { ...tee, name: 'My tee', status: 'ready' });
      store.del('item', 's33');
      store.setKv('machine', null);
    });
    await dresser.patch('/api/settings', { homeSet: [] });
    await dresser.patch('/api/items/s4', {
      care: aCareLabel({ wash: 'hand', temp: 30, iron: 0 }),
    });

    await addSample();

    expect(await dresser.item('s2')).toMatchObject({
      name: 'My tee',
      status: 'ready',
      care: { heat: 1 },
    });
    expect(await dresser.item('s33')).toBeTruthy();
    expect((await dresser.item('s4')).care!.wash).toBe('hand');
    const { machine, settings: afterwards } = await dresser.state();
    expect(machine!.sample).toBe(true);
    expect(afterwards.homeSet).toEqual([]);
  });
});
