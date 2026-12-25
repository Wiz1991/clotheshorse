// A small durable queue for everybody. Work survives restarts, is retried with a delay, never blocks a request, and runs for the person who asked for it.
import { and, asc, count, eq, inArray, lt, lte, or, sql } from 'drizzle-orm';
import { isAway } from '../storage/storage.ts';
import { jobs, users } from './schema.ts';
import { Fail, id, type Store } from './store.ts';
import { as, me } from './user.ts';

/** Heavy work on pictures shares its model and memory, so this lane is one for the whole server. In the others everybody has a line of their own. */
const SHARED_LANE = 'cpu';
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const POLL_EVERY = 5000;
const KEEP_FINISHED_FOR = 14 * DAY;
const WAIT_AT_STOP = 8000;

/** Thrown by a job that knows when it is worth trying again. */
export class Retry extends Error {
  ms: number;
  constructor(message: string, ms = MINUTE) {
    super(message);
    this.ms = ms;
  }
}

type Job = typeof jobs.$inferSelect;
type Log = Record<'error' | 'info', (...details: any[]) => void>;
type Handler = {
  run: (payload: any, job: { id: string; tries: number }) => Promise<void>;
  tries: number;
  lane: string;
  dead?: (payload: any, error: string) => void;
  retryOn?: string[];
};
interface HandlerOptions {
  tries?: number;
  /** Jobs in one lane run one at a time ('cpu' for image work, 'ai', 'net'). */
  lane?: string;
  /** Called when it will not be retried. */
  dead?: Handler['dead'];
  /** The codes of a `Fail` that is worth another try. Without it every one is. */
  retryOn?: string[];
}

/** Which row it is. An id alone is not enough: with a key, two people can have the same one. */
const isJob = (job: Pick<Job, 'userId' | 'id'>) =>
  and(eq(jobs.userId, job.userId), eq(jobs.id, job.id));
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export class Jobs {
  #handlers = new Map<string, Handler>();
  #busyLanes = new Set<string>();
  #running = new Set<Promise<void>>();
  #nextLook?: NodeJS.Timeout;
  #timers: NodeJS.Timeout[] = [];
  #isStopped = false;
  /** Whose job was the last one in the shared lane. */
  #lastServed = '';
  store: Store;
  log: Log;
  constructor(store: Store, log: Log) {
    this.store = store;
    this.log = log;
  }

  /* ---- asking for work ---- */
  on(kind: string, run: Handler['run'], options: HandlerOptions = {}) {
    this.#handlers.set(kind, { tries: 3, lane: kind, ...options, run });
  }
  /** With a key there is only one such job at a time. */
  add(kind: string, payload: unknown = {}, options: { at?: number; key?: string } = {}) {
    const jobId = options.key ?? id('j');
    const now = Date.now();
    const fresh = {
      state: 'queued' as const,
      payload,
      runAt: options.at ?? now,
      tries: 0,
      error: null,
    };
    this.store.db
      .insert(jobs)
      .values({ userId: me(), id: jobId, kind, created: now, ...fresh })
      .onConflictDoUpdate({
        target: [jobs.userId, jobs.id],
        set: fresh,
        setWhere: inArray(jobs.state, ['done', 'failed']),
      })
      .run();
    this.#lookSoon();
    return jobId;
  }
  /** Jobs of this person that wait or run now. */
  open(...kinds: string[]) {
    return this.store.db
      .select({ id: jobs.id, kind: jobs.kind, state: jobs.state, payload: jobs.payload })
      .from(jobs)
      .where(
        and(
          eq(jobs.userId, me()),
          inArray(jobs.state, ['queued', 'running']),
          kinds.length ? inArray(jobs.kind, kinds) : undefined,
        ),
      )
      .all() as { id: string; kind: string; state: 'queued' | 'running'; payload: any }[];
  }
  /** Takes back what has not started. Matches kinds, or keys. */
  cancel(...names: string[]) {
    this.store.db
      .delete(jobs)
      .where(
        and(
          eq(jobs.userId, me()),
          eq(jobs.state, 'queued'),
          or(inArray(jobs.kind, names), inArray(jobs.id, names)),
        ),
      )
      .run();
  }
  /** Forgets a finished job, so that its key can be used again at once. */
  clear(key: string) {
    this.store.db
      .delete(jobs)
      .where(
        and(isJob({ userId: me(), id: key }), inArray(jobs.state, ['queued', 'done', 'failed'])),
      )
      .run();
  }

  /* ---- on the clock ---- */
  /** Again and again, for everybody in turn. */
  every(ms: number, work: () => unknown, first = 5000) {
    const round = () => this.#forEverybody(work);
    const start = setTimeout(() => {
      void round();
      if (!this.#isStopped) {
        this.#timers.push(setInterval(round, ms).unref());
      }
    }, first);
    this.#timers.push(start.unref());
  }
  async #forEverybody(work: () => unknown) {
    const everybody = this.store.db
      .select({ id: users.id })
      .from(users)
      .orderBy(asc(users.createdAt))
      .all();
    for (const user of everybody) {
      if (this.#isStopped) {
        return;
      }
      try {
        await as(user.id, async () => work());
      } catch (error) {
        this.log.error(error);
      }
    }
  }

  /* ---- doing it ---- */
  start() {
    // what was running when the server went down starts over
    this.store.db.update(jobs).set({ state: 'queued' }).where(eq(jobs.state, 'running')).run();
    this.#forgetFinished();
    this.#lookSoon();
    this.#timers.push(
      setInterval(() => this.#lookSoon(), POLL_EVERY).unref(),
      setInterval(() => this.#forgetFinished(), DAY).unref(),
    );
  }
  #forgetFinished() {
    this.store.db
      .delete(jobs)
      .where(
        and(
          inArray(jobs.state, ['done', 'failed']),
          lt(jobs.created, Date.now() - KEEP_FINISHED_FOR),
        ),
      )
      .run();
  }
  #lookSoon() {
    if (this.#nextLook || this.#isStopped) {
      return;
    }
    this.#nextLook = setTimeout(() => {
      this.#nextLook = undefined;
      this.#startDue();
    }, 5);
  }
  #startDue() {
    const due = this.store.db
      .select()
      .from(jobs)
      .where(and(eq(jobs.state, 'queued'), lte(jobs.runAt, Date.now())))
      .orderBy(asc(jobs.runAt))
      .limit(200)
      .all();
    // in the shared lane whoever was served last lets the others go first
    const wasServedLast = (job: Job) => Number(job.userId === this.#lastServed);
    due.sort((a, b) => wasServedLast(a) - wasServedLast(b));
    for (const job of due) {
      const handler = this.#handlers.get(job.kind);
      if (!handler) {
        continue;
      }
      const lane = handler.lane === SHARED_LANE ? SHARED_LANE : `${job.userId} ${handler.lane}`;
      if (!this.#busyLanes.has(lane)) {
        this.#startOne(job, handler, lane);
      }
    }
  }
  #startOne(job: Job, handler: Handler, lane: string) {
    this.#busyLanes.add(lane);
    if (lane === SHARED_LANE) {
      this.#lastServed = job.userId;
    }
    this.store.db
      .update(jobs)
      .set({ state: 'running', tries: sql`${jobs.tries} + 1` })
      .where(isJob(job))
      .run();
    const running = as(job.userId, async () => {
      try {
        await this.#perform(job, handler);
      } finally {
        this.#busyLanes.delete(lane);
        this.#lookSoon();
      }
    }).catch(error => {
      // the database closed before this was done: it is queued again at the next start
      if (!this.#isStopped) {
        throw error;
      }
    });
    this.#running.add(running);
    running.finally(() => this.#running.delete(running));
  }
  async #perform(job: Job, handler: Handler) {
    try {
      await handler.run(job.payload, { id: job.id, tries: job.tries + 1 });
      this.store.db
        .update(jobs)
        .set({ state: 'done', done: Date.now(), error: null })
        .where(isJob(job))
        .run();
    } catch (error) {
      this.#afterFailure(job, handler, error);
    }
  }
  #afterFailure(job: Job, handler: Handler, error: any) {
    // while the bucket is away every job waits, for a day at most, and that is not counted as a try
    const isWaiting = isAway(error) && Date.now() - job.created < DAY;
    const isFinal =
      error?.final ||
      (handler.retryOn && error instanceof Fail && !handler.retryOn.includes(error.code));
    const willRetry = (isWaiting || job.tries + 1 < handler.tries) && !isFinal;
    const message = String(error?.message ?? error);
    this.log.error({ job: job.kind, err: message }, 'job failed');
    this.store.db
      .update(jobs)
      .set({
        state: willRetry ? 'queued' : 'failed',
        runAt: Date.now() + (isWaiting ? MINUTE : retryDelay(job, error)),
        error: message,
        ...(isWaiting && { tries: job.tries }),
      })
      .where(isJob(job))
      .run();
    if (!willRetry) {
      handler.dead?.(job.payload, message);
    }
  }

  async stop() {
    this.#isStopped = true;
    clearTimeout(this.#nextLook);
    for (const timer of this.#timers) {
      clearTimeout(timer);
      clearInterval(timer);
    }
    await Promise.race([Promise.allSettled(this.#running), sleep(WAIT_AT_STOP)]);
  }

  /** For tests: wait until nothing is queued or running. */
  async idle(ms = MINUTE) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (!this.#hasWork()) {
        return;
      }
      await sleep(30);
    }
    throw new Error('jobs still running');
  }
  #hasWork() {
    const isDue = and(eq(jobs.state, 'queued'), lte(jobs.runAt, Date.now() + 50));
    const found = this.store.db
      .select({ jobs: count() })
      .from(jobs)
      .where(or(eq(jobs.state, 'running'), isDue))
      .get();
    return found!.jobs > 0;
  }
}

/** What the job asked for, or 15 seconds, a minute, four minutes. */
const retryDelay = (job: Job, error: unknown) =>
  error instanceof Retry ? error.ms : 15_000 * 4 ** job.tries;
