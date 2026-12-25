// Tells open screens that something has changed, so that they load again.

import type { ServerResponse } from 'node:http';
import type { Dresser } from '../../core/context.ts';
import { ALSO_TABLETS } from '../../core/route-options.ts';
import { me } from '../../core/user.ts';

/** Often enough that no proxy in between takes the connection for dead. */
const HEARTBEAT = 25_000;

export function addLiveEvents({ app, store }: Dresser) {
  const openScreens = new Set<ServerResponse>();

  app.get('/api/events', ALSO_TABLETS, (request, reply) => {
    reply.hijack();
    const screen = reply.raw;
    screen.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    });
    const watcher = me();
    const send = (revision: number) => screen.write(`data: ${revision}\n\n`);
    const onChange = (change: { user: string; rev: number }) => {
      if (change.user === watcher) {
        send(change.rev);
      }
    };
    const heartbeat = setInterval(() => screen.write(': \n\n'), HEARTBEAT);
    send(store.rev());
    store.on('change', onChange);
    openScreens.add(screen);
    request.raw.on('close', () => {
      clearInterval(heartbeat);
      store.off('change', onChange);
      openScreens.delete(screen);
    });
  });
  app.addHook('preClose', async () => {
    for (const screen of openScreens) {
      screen.destroy();
    }
    app.server.closeAllConnections?.();
  });
}
