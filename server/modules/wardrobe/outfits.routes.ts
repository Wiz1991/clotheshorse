// Outfits somebody saved, and the ones they passed over.

import { z } from 'zod';
import { dayOf } from '../../../shared/day/day.ts';
import { changeOutfit, saveOutfit } from '../../../shared/day/outfits.ts';
import type { Module } from '../../core/context.ts';
import { ALSO_TABLETS } from '../../core/route-options.ts';

const itemIds = z.array(z.string()).max(12);
const savedOutfit = z.object({
  name: z.string().trim().min(1, 'Give it a name.').max(60),
  ids: itemIds.min(2, 'An outfit needs two pieces.'),
});
type ById = { Params: { id: string } };

export const outfits: Module = ({ app, store }) => {
  const day = dayOf(store);

  app.post('/api/outfits', async request => {
    const outfit = savedOutfit.parse(request.body);
    return store.change(() => saveOutfit(store, outfit), 'Saved');
  });
  app.patch<ById>('/api/outfits/:id', async request => {
    const change = savedOutfit.partial().parse(request.body);
    return store.change(() => changeOutfit(store, request.params.id, change), 'Saved');
  });
  app.delete<ById>('/api/outfits/:id', async request =>
    store.change(() => {
      const outfit = store.need('outfit', request.params.id);
      store.del('outfit', outfit.id);
    }, 'Deleted'),
  );

  app.post('/api/skip', ALSO_TABLETS, async request => {
    const { ids } = z.object({ ids: itemIds.min(1) }).parse(request.body);
    return store.change(() => day.skip(ids));
  });
};
