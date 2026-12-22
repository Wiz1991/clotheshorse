import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Store } from './store.ts';
import type { Jobs } from './jobs.ts';
import type { Media } from './media.ts';
import type { Auth } from './lib/auth.ts';
import type { People } from './lib/people.ts';
import type { Secrets } from './lib/secrets.ts';
/** What every route module receives. Modules register routes, job handlers and timers; they never import each other's internals. */
export interface Clotheshorse { app: FastifyInstance; store: Store; jobs: Jobs; media: Media; secrets: Secrets; log: FastifyInstance['log']; /** who may come in */ people: People; auth: Auth }
export type Module = (r: Clotheshorse) => void | Promise<void>;
declare module 'fastify' { interface FastifyRequest { /** whose data this request works on */ me: string | null; role: 'owner' | 'tablet' | null; /** the sign-in of a tablet, see lib/people.ts */ wall?: string } interface FastifyContextConfig { open?: boolean; tablet?: boolean } }
export type Req = FastifyRequest;
