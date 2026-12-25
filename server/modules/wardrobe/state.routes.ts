// What the web app loads after every change, and taking a change back.

import { abilities, plainFlat, plainTry } from '../../ai/abilities.ts';
import type { Dresser } from '../../core/context.ts';
import { ALSO_TABLETS } from '../../core/route-options.ts';

export function addStateRoutes({ app, store, people }: Dresser) {
  app.get('/healthz', { config: { open: true } }, async () => {
    store.db.$client.prepare('select 1').get();
    return { ok: true };
  });
  app.get('/api/state', ALSO_TABLETS, async request => {
    const state = store.state(request.role!);
    return {
      ...state,
      flatlays: state.flatlays.map(plainFlat),
      tryons: state.tryons.map(plainTry),
      can: abilities(),
      ...people.view(request.wall),
    };
  });
  app.post<{ Params: { token: string } }>('/api/undo/:token', ALSO_TABLETS, async request =>
    store.undo(request.params.token),
  );
  app.post<{ Params: { key: string } }>('/api/undo/change/:key', ALSO_TABLETS, async request =>
    store.undoSent(request.params.key),
  );
}
