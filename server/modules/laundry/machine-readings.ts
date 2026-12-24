// Reading the manual of a machine as a background job: starting it, what follows when it is done, and what is said when it fails.
import type { Machine } from '../../../shared/types.ts';
import { hasAI, NOT_HERE, needBudget } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import { machine, manualNew, patchMachine, putMachine, type Which } from './machine.ts';
import { type ReadingJob, setUpMachine } from './machine-job.ts';

const JOBS: Record<Which, string> = { machine: 'machine.read', dryer: 'dryer.read' };
const NAMES: Record<Which, string> = { machine: 'Washing machine', dryer: 'Tumble dryer' };

export const emptyMachine = (): Machine => ({
  brand: '',
  model: '',
  spins: [],
  drawer: {},
  programmes: [],
  notes: [],
  state: 'ready',
  at: Date.now(),
});

export const needAI = () => {
  if (!hasAI()) {
    throw new Fail(409, 'no_ai', NOT_HERE);
  }
};

/** One reading at a time. A new one replaces what waits. */
export function startReading(
  dresser: Dresser,
  which: Which,
  source: Omit<ReadingJob, 'at' | 'of'>,
  changes: Partial<Machine> = {},
) {
  const { store, jobs } = dresser;
  needAI();
  needBudget(dresser);
  const at = Date.now();
  unnotify(dresser, which);
  return store.change(() => {
    putMachine(dresser, which, {
      ...emptyMachine(),
      ...machine(dresser, which),
      ...changes,
      at,
      state: 'working',
      step: 'Starting',
      error: undefined,
      models: undefined,
    });
    cancelReading(dresser, which);
    jobs.add(JOBS[which], { ...source, of: which, at });
    return machine(dresser, which);
  });
}
export const cancelReading = ({ jobs }: Dresser, which: Which) => jobs.cancel(JOBS[which]);

export function handleReadings(dresser: Dresser) {
  for (const which of ['machine', 'dryer'] as const) {
    dresser.jobs.on(
      JOBS[which],
      async (job: ReadingJob) => finish(dresser, which, { ...job, of: which }),
      {
        tries: 3,
        lane: 'machine',
        dead: (job: ReadingJob, reason) => {
          if (machine(dresser, which)?.at === job.at) {
            patchMachine(dresser, which, {
              state: 'failed',
              step: undefined,
              error: isSentence(reason) ? reason : 'The manual could not be read',
            });
          }
          void dropFiles(dresser, { ...job, of: which });
        },
      },
    );
  }
}
/** Not the message of a program, which nobody should have to read. */
const isSentence = (text: string) => /^[A-Z][^{}<>]*$/.test(text) && text.length < 160;

async function finish(dresser: Dresser, which: Which, job: ReadingJob) {
  try {
    await setUpMachine(dresser, job);
    const now = machine(dresser, which);
    if (now?.at === job.at && now.state === 'ready') {
      await sayReady(dresser, which, now);
    }
    await dropFiles(dresser, job);
  } catch (error) {
    const mayWorkLater =
      !(error instanceof Fail) || error.code === 'ai_down' || error.code === 'timeout';
    throw mayWorkLater ? error : Object.assign(error, { final: true });
  }
}
function sayReady(dresser: Dresser, which: Which, { programmes }: Machine) {
  const unsure = programmes.filter(programme => programme.unsure.length).length;
  return notify(dresser, {
    key: which,
    kind: 'job',
    title: `${NAMES[which]} ready`,
    body: `${programmes.length} programmes${unsure ? `, ${unsure} to check` : ''}`,
    link: '#laundry-' + which,
  });
}
/** Takes away what was sent for the reading. Never throws: a reading that is done must not start again because of a file. */
async function dropFiles(dresser: Dresser, job: ReadingJob) {
  const { media, log } = dresser;
  try {
    await media.files.remove([manualNew(dresser, job.of)]);
    for (const id of job.media ?? []) {
      await media.remove(id);
    }
  } catch (error) {
    log.error(error);
  }
}
