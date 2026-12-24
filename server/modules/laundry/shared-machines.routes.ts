// People in one home share a machine: whoever comes later takes over what is already read. Only the machine, never who it belongs to.
import { z } from 'zod';
import type { Machine } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { as, me } from '../../core/user.ts';
import { machine, manualFile, putMachine, type Which } from './machine.ts';
import { SLOW_ROUTE, whichOf } from './which-machine.ts';

const Chosen = z.object({ brand: z.string().max(60), model: z.string().max(80) });

export function sharedMachineRoutes(dresser: Dresser) {
  const { app, store, media } = dresser;

  app.get('/api/machine/home', async request => ({
    data: machinesOfOthers(dresser, whichOf(request)).map(({ machine: { brand, model } }) => ({
      brand,
      model,
    })),
  }));

  app.post('/api/machine/home', SLOW_ROUTE, async request => {
    const { brand, model } = Chosen.parse(request.body);
    const which = whichOf(request);
    const chosen = machinesOfOthers(dresser, which).find(
      other => other.machine.brand === brand && other.machine.model === model,
    );
    if (!chosen) {
      throw new Fail(404, 'not_found', 'That machine is not here any more');
    }
    const theirManual = as(chosen.owner, () => manualFile(dresser, which));
    const hasManual = !!(await media.files.head(theirManual));
    if (hasManual) {
      await media.files.copy(theirManual, manualFile(dresser, which));
    }
    const { manual } = chosen.machine;
    return store.change(() => {
      putMachine(dresser, which, {
        ...chosen.machine,
        at: Date.now(),
        state: 'ready',
        step: undefined,
        error: undefined,
        found: undefined,
        ...(manual && { manual: { ...manual, file: hasManual } }),
      });
      return machine(dresser, which);
    }, 'Machine added');
  });
}

/** Each model once, and only those with programmes on file. */
function machinesOfOthers(dresser: Dresser, which: Which): { owner: string; machine: Machine }[] {
  const seen = new Set<string>();
  return dresser.people
    .all()
    .filter(({ id }) => id !== me())
    .flatMap(({ id }) => {
      const theirs = as(id, () => machine(dresser, which));
      return theirs && isWorthTaking(theirs) ? [{ owner: id, machine: theirs }] : [];
    })
    .filter(({ machine: { brand, model } }) => {
      const name = `${brand} ${model}`.toLowerCase();
      const isNew = !seen.has(name);
      seen.add(name);
      return isNew;
    });
}
const isWorthTaking = ({ sample, state, programmes }: Machine) =>
  !sample && state !== 'working' && programmes.length > 0;
