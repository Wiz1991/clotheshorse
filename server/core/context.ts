import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Auth } from '../modules/session/auth.ts';
import type { People } from '../modules/session/people.ts';
import type { Jobs } from './jobs.ts';
import type { Media } from './media.ts';
import type { Secrets } from './secrets.ts';
import type { SentChange } from './sent-change.ts';
import type { Store } from './store.ts';

/** What every route module receives. Modules register routes, job handlers and timers; they never import each other's internals. */
export interface Dresser {
  app: FastifyInstance;
  store: Store;
  jobs: Jobs;
  media: Media;
  secrets: Secrets;
  /** the folder with the data of this server, for what the operator puts there. Never write into it */
  dir: string;
  log: FastifyInstance['log'];
  /** who may come in */
  people: People;
  auth: Auth;
}
export type Module = (dresser: Dresser) => void | Promise<void>;

declare module 'fastify' {
  interface FastifyRequest {
    /** whose data this request works on */
    me: string | null;
    role: 'owner' | 'tablet' | null;
    /** the sign-in of a tablet, see modules/session/people.ts */
    wall?: string;
    /** when the web app made this change, and its key */
    change?: SentChange;
  }
  interface FastifyContextConfig {
    open?: boolean;
    tablet?: boolean;
    /** The key in its address says whose it is, and nothing else does. See modules/session/share-keys.ts */
    byKey?: boolean;
  }
}
export type Req = FastifyRequest;
