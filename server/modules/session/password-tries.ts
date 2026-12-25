// Wrong passwords for one account, from wherever they come. The routes count the tries of one network address, and somebody who guesses can have many of those.
const MOST_WRONG = 20;
const WINDOW = 15 * 60_000;

interface Tries {
  count: number;
  until: number;
}

export class PasswordTries {
  #byAccount = new Map<string, Tries>();

  /** Counts a try before it is looked at, so that many at once count as many. False when there were too many. */
  begin(account: string): boolean {
    const now = Date.now();
    for (const [other, { until }] of this.#byAccount) {
      if (until < now) {
        this.#byAccount.delete(other);
      }
    }
    const tries = this.#byAccount.get(account) ?? { count: 0, until: now + WINDOW };
    if (tries.count >= MOST_WRONG) {
      return false;
    }
    tries.count++;
    this.#byAccount.set(account, tries);
    return true;
  }

  /** It was the right one. */
  succeed(account: string) {
    this.#byAccount.delete(account);
  }
}
