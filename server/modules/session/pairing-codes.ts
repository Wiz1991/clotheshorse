// The six-digit codes that let a tablet in. They live in memory only, for ten minutes.
import { randomInt } from 'node:crypto';
import { Fail } from '../../core/store.ts';

export const CODE_MINUTES = 10;
/** Six digits are few, so a code is gone after this many wrong ones, from wherever they come. */
const WRONG_TRIES = 20;

interface PairingCode {
  userId: string;
  until: number;
  triesLeft: number;
}

export class PairingCodes {
  #codes = new Map<string, PairingCode>();

  create(userId: string): string {
    const now = Date.now();
    this.#forgetExpired(now);
    const code = this.#unusedCode();
    this.#codes.set(code, { userId, until: now + CODE_MINUTES * 60_000, triesLeft: WRONG_TRIES });
    return code;
  }

  /** Uses a code up and gives the person who made it. */
  claim(code: string): string {
    const found = this.#codes.get(code);
    if (!found || found.until < Date.now()) {
      this.#countWrongTry();
      throw new Fail(403, 'bad_code', 'That code is wrong or has run out. Make a new one.');
    }
    this.#codes.delete(code);
    return found.userId;
  }

  #forgetExpired(now: number) {
    for (const [code, { until }] of this.#codes) {
      if (until < now) {
        this.#codes.delete(code);
      }
    }
  }

  #unusedCode(): string {
    let code: string;
    do {
      code = String(randomInt(100000, 1000000));
    } while (this.#codes.has(code));
    return code;
  }

  /** Nobody can tell which code was meant, so a wrong one counts against all of them. */
  #countWrongTry() {
    for (const [code, entry] of this.#codes) {
      entry.triesLeft--;
      if (entry.triesLeft <= 0) {
        this.#codes.delete(code);
      }
    }
  }
}
