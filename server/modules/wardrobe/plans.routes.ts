// What somebody plans to do, and what to wear for it.
import { z } from 'zod';
import type { Plan } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { id } from '../../core/store.ts';
import { ALSO_TABLETS, type ById, itemIds, number, occasion, text, withoutEmpty } from './input.ts';

const planPatch = z
  .object({
    title: text(80).min(1),
    occ: occasion,
    at: number,
    place: text(80),
    temp: number.min(-40).max(50).nullable(),
    rain: z.boolean().nullable(),
    ids: itemIds(12).nullable(),
    skip: z.number().int().min(0).max(50),
    hidden: z.boolean(),
  })
  .partial();
const newPlan = planPatch.required({ title: true, occ: true, at: true });

export function addPlanRoutes({ app, store }: Dresser) {
  app.post('/api/plans', async request => {
    const fields = newPlan.parse(request.body);
    return store.change(
      () => store.put('plan', { id: id('p'), source: 'you', ...withoutEmpty(fields) }),
      'Added to the plan',
    );
  });
  app.patch<ById>('/api/plans/:id', ALSO_TABLETS, async request => {
    const patch = planPatch.parse(request.body);
    return store.change(() => {
      const plan = store.need('plan', request.params.id);
      return store.put('plan', withoutEmpty({ ...plan, ...patch }) as Plan);
    }, 'Changed');
  });
  app.delete<ById>('/api/plans/:id', async request =>
    store.change(() => {
      const plan = store.need('plan', request.params.id);
      if (plan.source === 'calendar') {
        // deleted, it would come back with the next look at the calendar
        store.put('plan', { ...plan, hidden: true });
      } else {
        store.del('plan', plan.id);
      }
    }, 'Removed'),
  );
}
