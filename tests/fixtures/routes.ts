// Every route that Fastify registers, also those of files that do not exist yet. A test file that wants them starts with:
//   vi.mock('fastify', async load => (await import('../../fixtures/routes.ts')).recordRoutes(await load()));
import type { FastifyServerOptions } from 'fastify';

/** Like "GET /api/state". */
export const routes = new Set<string>();

export function recordRoutes(fastify: typeof import('fastify')) {
  return {
    ...fastify,
    default: (options: FastifyServerOptions) => {
      const app = fastify.default(options);
      app.addHook('onRoute', route => {
        for (const method of [route.method].flat()) {
          if (method !== 'HEAD') {
            routes.add(`${method} ${route.url}`);
          }
        }
      });
      return app;
    },
  };
}
