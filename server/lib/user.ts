// Whose data is being worked on. One app and one database serve everybody, so every read and write asks here for the user.
// The answer is set once, from the session of a request or the owner of a job, and travels with everything that is started from there. Without it nothing can be read or written.
import { AsyncLocalStorage } from 'node:async_hooks';

const here = new AsyncLocalStorage<string>();
/** The id of the one who runs the server. Everybody else gets a random one from Better Auth. */
export const OWNER = 'owner';
let stand: string | undefined;
/** Only for tests that look into the store directly. Nothing in the app calls this. */
export const pretend = (user?: string) => {
  stand = user;
};
export const me = (): string => {
  const u = here.getStore() ?? stand;
  if (!u) {
    throw new Error('Nobody is signed in where data was asked for');
  }
  return u;
};
export const as = <T>(user: string, fn: () => T): T => here.run(user, fn);
/** Something remembered between calls, for each user on their own. */
export class Each<T> {
  #m = new Map<string, T>();
  make: () => T;
  constructor(make: () => T) {
    this.make = make;
  }
  get v(): T {
    const u = me();
    let x = this.#m.get(u);
    if (x === undefined) {
      this.#m.set(u, (x = this.make()));
    }
    return x;
  }
  set v(x: T) {
    this.#m.set(me(), x);
  }
}
