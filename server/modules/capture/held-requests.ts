// Keeps a request open while its job runs, because the page shows what is going on. The job goes on when the page is closed.
import type { Item } from '../../../shared/types.ts';
import { Fail } from '../../core/store.ts';

export interface ItemAnswer {
  undo?: string;
  rev: number;
  ok: true;
  data?: Item;
}
type Outcome = ItemAnswer | Fail;

const LONGEST = 25_000;

export class HeldRequests {
  #waiting = new Map<string, (outcome: Outcome) => void>();

  /** Starts the job and waits for its answer. `late` is the answer when it takes too long. */
  async hold(key: string, late: Outcome, start: () => void): Promise<ItemAnswer> {
    let timer: NodeJS.Timeout | undefined;
    const outcome = await new Promise<Outcome>(resolve => {
      this.#waiting.set(key, resolve);
      timer = setTimeout(() => resolve(late), LONGEST).unref();
      start();
    });
    clearTimeout(timer);
    this.#waiting.delete(key);
    if (outcome instanceof Fail) {
      throw outcome;
    }
    return outcome;
  }

  /** The way to answer the request that is open now, if there is one. */
  find(key: string) {
    return this.#waiting.get(key);
  }
}
