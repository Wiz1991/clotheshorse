// A small durable queue for everybody. Work survives restarts, is retried with a delay, never blocks a request, and runs for the person who asked for it.
import { and, asc, count, eq, inArray, lt, lte, or, sql } from 'drizzle-orm';
import { isAway } from '../storage/storage.ts';
import { jobs, users } from './schema.ts';
import { id, type Store } from './store.ts';
import { as, me } from './user.ts';

/** Heavy work on pictures shares its model and memory, so this lane is one for the whole server. In the others everybody has a line of their own. */
const HOUSE = 'cpu';
const DAY = 864e5;
export class Retry extends Error {
  ms: number;
  constructor(message: string, ms = 60_000) {
    super(message);
    this.ms = ms;
  }
}
type Handler = {
  run: (payload: any, job: { id: string; tries: number }) => Promise<void>;
  tries: number;
  lane: string;
  dead?: (payload: any, error: string) => void;
};
export class Jobs {
  #h = new Map<string, Handler>();
  #busy = new Set<string>();
  #t?: NodeJS.Timeout;
  #timers: NodeJS.Timeout[] = [];
  #run = new Set<Promise<void>>();
  #stop = false;
  #last = '';
  store: Store;
  log: { error: Function; info: Function };
  constructor(store: Store, log: Jobs['log']) {
    this.store = store;
    this.log = log;
  }
  /** lane: jobs in one lane run one at a time ('cpu' for image work, 'ai', 'net'). dead: called when it will not be retried. */
  on(
    kind: string,
    run: Handler['run'],
    o: { tries?: number; lane?: string; dead?: Handler['dead'] } = {},
  ) {
    this.#h.set(kind, { run, tries: o.tries ?? 3, lane: o.lane ?? kind, dead: o.dead });
  }
  /** With a key there is only one such job at a time. */
  add(kind: string, payload: unknown = {}, o: { at?: number; key?: string } = {}) {
    const i = o.key ?? id('j');
    const now = Date.now();
    const again = { state: 'queued' as const, payload, runAt: o.at ?? now, tries: 0, error: null };
    this.store.db
      .insert(jobs)
      .values({ userId: me(), id: i, kind, created: now, ...again })
      .onConflictDoUpdate({
        target: [jobs.userId, jobs.id],
        set: again,
        setWhere: inArray(jobs.state, ['done', 'failed']),
      })
      .run();
    this.#kick();
    return i;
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
        and(
          eq(jobs.userId, me()),
          eq(jobs.id, key),
          inArray(jobs.state, ['queued', 'done', 'failed']),
        ),
      )
      .run();
  }
  /** Again and again, for everybody in turn. */
  every(ms: number, fn: () => unknown, first = 5000) {
    const go = async () => {
      for (const u of this.store.db
        .select({ id: users.id })
        .from(users)
        .orderBy(asc(users.createdAt))
        .all()) {
        if (this.#stop) {
          return;
        }
        try {
          await as(u.id, async () => fn());
        } catch (e) {
          this.log.error(e);
        }
      }
    };
    this.#timers.push(
      setTimeout(() => {
        void go();
        if (!this.#stop) {
          this.#timers.push(setInterval(go, ms).unref());
        }
      }, first).unref(),
    );
  }
  start() {
    const { db } = this.store;
    const tidy = () => {
      db.delete(jobs)
        .where(
          and(inArray(jobs.state, ['done', 'failed']), lt(jobs.created, Date.now() - 14 * DAY)),
        )
        .run();
    };
    db.update(jobs).set({ state: 'queued' }).where(eq(jobs.state, 'running')).run();
    tidy();
    this.#kick();
    this.#timers.push(
      setInterval(() => this.#kick(), 5000).unref(),
      setInterval(tidy, DAY).unref(),
    );
  }
  #kick() {
    if (this.#t || this.#stop) {
      return;
    }
    this.#t = setTimeout(() => {
      this.#t = undefined;
      this.#next();
    }, 5);
  }
  #next() {
    const { db } = this.store;
    const due = db
      .select()
      .from(jobs)
      .where(and(eq(jobs.state, 'queued'), lte(jobs.runAt, Date.now())))
      .orderBy(asc(jobs.runAt))
      .limit(200)
      .all();
    // in the shared lane whoever was served last lets the others go first
    due.sort((a, b) => +(a.userId === this.#last) - +(b.userId === this.#last));
    for (const j of due) {
      const h = this.#h.get(j.kind);
      if (!h) {
        continue;
      }
      const lane = h.lane === HOUSE ? HOUSE : `${j.userId} ${h.lane}`;
      if (this.#busy.has(lane)) {
        continue;
      }
      this.#busy.add(lane);
      if (lane === HOUSE) {
        this.#last = j.userId;
      }
      const mine = and(eq(jobs.userId, j.userId), eq(jobs.id, j.id));
      db.update(jobs)
        .set({ state: 'running', tries: sql`${jobs.tries} + 1` })
        .where(mine)
        .run();
      const p = as(j.userId, async () => {
        try {
          await h.run(j.payload, { id: j.id, tries: j.tries + 1 });
          db.update(jobs).set({ state: 'done', done: Date.now(), error: null }).where(mine).run();
        } catch (e: any) {
          // while the bucket is away every job waits, for a day at most, and that is not counted as a try
          const away = isAway(e) && Date.now() - j.created < DAY;
          const again = (away || j.tries + 1 < h.tries) && !e?.final;
          const msg = String(e?.message ?? e);
          this.log.error({ job: j.kind, err: msg }, 'job failed');
          db.update(jobs)
            .set({
              state: again ? 'queued' : 'failed',
              runAt:
                Date.now() + (away ? 60_000 : e instanceof Retry ? e.ms : 15_000 * 4 ** j.tries),
              error: msg,
              ...(away && { tries: j.tries }),
            })
            .where(mine)
            .run();
          if (!again) {
            h.dead?.(j.payload, msg);
          }
        } finally {
          this.#busy.delete(lane);
          this.#kick();
        }
      }).catch(e => {
        if (!this.#stop) {
          throw e; /* the database closed before this was done: it is queued again at the next start */
        }
      });
      this.#run.add(p);
      p.finally(() => this.#run.delete(p));
    }
  }
  async stop() {
    this.#stop = true;
    clearTimeout(this.#t);
    this.#timers.forEach(t => {
      clearTimeout(t);
      clearInterval(t);
    });
    await Promise.race([Promise.allSettled(this.#run), new Promise(r => setTimeout(r, 8000))]);
  }
  /** For tests: wait until nothing is queued or running. */
  async idle(ms = 60000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (
        !this.store.db
          .select({ n: count() })
          .from(jobs)
          .where(
            or(
              eq(jobs.state, 'running'),
              and(eq(jobs.state, 'queued'), lte(jobs.runAt, Date.now() + 50)),
            ),
          )
          .get()!.n
      ) {
        return;
      }
      await new Promise(r => setTimeout(r, 30));
    }
    throw new Error('jobs still running');
  }
}
