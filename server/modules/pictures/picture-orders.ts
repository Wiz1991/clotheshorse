// A made picture while it is under way: a flat lay or a try-on, its orders at the picture service, and what is said about it.
import type { FlatLay, PictureCall, TryOn } from '../../../shared/types.ts';
import type { Book } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Retry } from '../../core/jobs.ts';
import { Fail } from '../../core/store.ts';
import { isAway } from '../../storage/storage.ts';

type Kind = 'flatlay' | 'tryon';
export interface PictureOrders {
  /** the orders of one picture, for the picture service */
  book: (key: string) => Book;
  /** says what is happening now */
  step: (key: string, text: string) => void;
  finish: (key: string, result: Partial<FlatLay & TryOn>) => void;
  /** Runs a job for the record that `find` names, if any. Faults in our own code are tried three times; waiting for a service may take longer. */
  guard: <Payload>(
    find: (payload: Payload, tries: number) => string | null,
    run: (key: string, payload: Payload) => Promise<void>,
  ) => (payload: Payload, job: { tries: number }) => Promise<void>;
}
const TRIES_FOR_OUR_FAULTS = 3;

const costOf = (calls: PictureCall[]) =>
  Math.round(calls.reduce((sum, call) => sum + (call.usd ?? 0), 0) * 1e4) / 1e4;

/** An error of a job, without the promise to go on that no longer holds once it has given up. */
export const finalWords = (error: string) =>
  error.replace(/\s*Trying again soon\.$/, ' Try again later.');

export function pictureOrders(
  { store, log }: Dresser,
  kind: Kind,
  isClosing: () => boolean,
): PictureOrders {
  // both kinds have the fields that are changed here
  const put = (record: FlatLay | TryOn) => store.put(kind as 'flatlay', record as FlatLay);

  /** Orders are written into the record they belong to, so they survive a restart. */
  const book = (key: string): Book => ({
    calls: () => store.get(kind, key)?.calls ?? [],
    alive: () => store.get(kind, key)?.state === 'working',
    stopping: isClosing,
    save: call => {
      const record = store.get(kind, key);
      if (!record) {
        return;
      }
      const others = (record.calls ?? []).filter(
        old => old.key !== call.key || (old.state === 'failed' && old.at !== call.at),
      );
      const calls = [...others, call];
      put({ ...record, calls, cost: costOf(calls) });
    },
  });

  const step = (key: string, text: string) => {
    store.change(() => {
      const record = store.get(kind, key);
      if (record?.state === 'working') {
        put({ ...record, step: text });
      }
    });
  };

  const finish: PictureOrders['finish'] = (key, result) => {
    store.change(() => {
      const record = store.get(kind, key);
      if (record) {
        put({ ...record, step: undefined, ...result } as FlatLay | TryOn);
      }
    });
  };

  const guard: PictureOrders['guard'] = (find, run) => async (payload, job) => {
    const key = find(payload, job.tries);
    if (!key) {
      return;
    }
    try {
      await run(key, payload);
    } catch (e: any) {
      if (e instanceof Retry || isAway(e)) {
        step(key, e.message);
        throw e;
      }
      if (e instanceof Fail) {
        throw Object.assign(e, { final: true });
      }
      if (e?.final) {
        throw e;
      }
      log.error({ kind, err: String(e?.message ?? e) }, 'picture job');
      throw Object.assign(
        new Error('Something went wrong while making the picture. Nothing of yours was changed.'),
        { final: job.tries >= TRIES_FOR_OUR_FAULTS },
      );
    }
  };
  return { book, step, finish, guard };
}
