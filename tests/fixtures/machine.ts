// For the tests of the washing machine: the app, a stand-in for the model, and the site of a maker with its manual.
import type { Machine } from '../../shared/types.ts';
import { startFakeAI } from '../fakes/ai.ts';
import { answersFor, startMaker } from '../fakes/machine.ts';
import { startDresser, type TestDresser } from './dresser.ts';
import { withEnv } from './environment.ts';

export const WX_840 = { brand: 'Norda', model: 'WX 840' };

/** Starts the stand-ins. Call start() in beforeEach, and close() in afterAll. */
export async function startMachineServices() {
  const ai = await startFakeAI();
  const maker = await startMaker();
  return {
    ai,
    manualUrl: `${maker.url}/manuals/wx840_en.pdf`,
    otherManualUrl: `${maker.url}/manuals/zz100_en.pdf`,
    /** The search finds the manual of the WX 840, and reading it goes well. */
    answerWell: () => Object.assign(ai.answers, answersFor(maker.url)),
    /** Starts the app with a model that has a key, and with its background jobs. */
    start: () => {
      ai.calls.length = 0;
      ai.odd.length = 0;
      ai.unnamed.length = 0;
      Object.assign(ai.answers, answersFor(maker.url));
      withEnv({
        ANTHROPIC_BASE_URL: ai.url,
        ANTHROPIC_API_KEY: 'fake',
        DRESSER_ALLOW_PRIVATE_FETCH: 'only',
      });
      return startDresser({ modules: ['machine'], jobs: true });
    },
    close: async () => {
      await ai.close();
      await maker.close();
    },
  };
}
export type MachineServices = Awaited<ReturnType<typeof startMachineServices>>;

export const machineNow = async (dresser: TestDresser): Promise<Machine> =>
  (await dresser.state()).machine!;

/** The machine once nothing is being read any more. */
export async function machineWhenRead(dresser: TestDresser): Promise<Machine> {
  await dresser.jobsDone();
  return machineNow(dresser);
}

export const programmeOf = (machine: Machine, name: string) =>
  machine.programmes.find(one => one.name === name)!;
