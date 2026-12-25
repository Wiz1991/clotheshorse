// Whose data is being worked on. One app and one database serve everybody, so every read and write asks here for the user.
// The answer is set once, from the session of a request or the owner of a job, and travels with everything that is started from there. Without it nothing can be read or written.
import { AsyncLocalStorage } from 'node:async_hooks';
import { withSentChange } from './sent-change.ts';

const current = new AsyncLocalStorage<string>();
/** The id of the one who runs the server. Everybody else gets a random one from Better Auth. */
export const OWNER = 'owner';

let pretended: string | undefined;
/** Only for tests that look into the store directly. Nothing in the app calls this. */
export const pretend = (user?: string) => {
  pretended = user;
};

export const me = (): string => {
  const user = current.getStore() ?? pretended;
  if (!user) {
    throw new Error('Nobody is signed in where data was asked for');
  }
  return user;
};
export const as = <T>(user: string, work: () => T): T =>
  current.run(user, () => withSentChange(undefined, work));

/** Something remembered between calls, for each user on their own. */
export class Each<T> {
  #byUser = new Map<string, T>();
  make: () => T;
  constructor(make: () => T) {
    this.make = make;
  }
  get v(): T {
    const user = me();
    let value = this.#byUser.get(user);
    if (value === undefined) {
      value = this.make();
      this.#byUser.set(user, value);
    }
    return value;
  }
  set v(value: T) {
    this.#byUser.set(me(), value);
  }
}
