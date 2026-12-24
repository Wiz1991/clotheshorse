// Outfits somebody saved, and the ones they passed over.
import { z } from 'zod';
import type { Module } from '../../core/context.ts';
import { id } from '../../core/store.ts';
import { dayOf } from './day.ts';

const itemIds = z.array(z.string()).max(12);
const savedOutfit = z.object({
  name: z.string().trim().min(1, 'Give it a name.').max(60),
  ids: itemIds.min(2, 'An outfit needs two pieces.'),
});
type ById = { Params: { id: string } };

export const outfits: Module = ({ app, store }) => {
  const day = dayOf(store);
  /** Without doubles, and only pieces of this person. */
  const ownPieces = (ids: string[]) => {
    const pieces = [...new Set(ids)];
    for (const piece of pieces) {
      store.need('item', piece);
    }
    return pieces;
  };

  app.post('/api/outfits', async request => {
    const { name, ids } = savedOutfit.parse(request.body);
    return store.change(
      () => store.put('outfit', { id: id('f'), name, ids: ownPieces(ids), created: Date.now() }),
      'Saved',
    );
  });
  app.patch<ById>('/api/outfits/:id', async request => {
    const change = savedOutfit.partial().parse(request.body);
    return store.change(() => {
      const outfit = store.need('outfit', request.params.id);
      const ids = change.ids ? ownPieces(change.ids) : outfit.ids;
      return store.put('outfit', { ...outfit, name: change.name ?? outfit.name, ids });
    }, 'Saved');
  });
  app.delete<ById>('/api/outfits/:id', async request =>
    store.change(() => {
      const outfit = store.need('outfit', request.params.id);
      store.del('outfit', outfit.id);
    }, 'Deleted'),
  );

  app.post('/api/skip', { config: { tablet: true } }, async request => {
    const { ids } = z.object({ ids: itemIds.min(1) }).parse(request.body);
    return store.change(() => day.skip(ids));
  });
};
