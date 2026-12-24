// The storage everything uses. Files that still lie in the data folder although they belong in the bucket (or in the folders of an earlier version) are moved behind the scenes, and until its turn comes each is served from where it is.
// What is left to do is what is left on the disk, so a restart simply goes on.
import { readdir, readFile, rm, rmdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { OWNER } from '../core/user.ts';
import { bucketFrom, type S3 } from './s3.ts';
import {
  Away,
  type Body,
  check,
  Disk,
  each,
  type Files,
  home,
  type Obj,
  openFile,
  type Span,
  same,
  sumOf,
} from './storage.ts';

type Log = { info: (o: object, m: string) => void; error: (o: object, m: string) => void };
const HOUR = 36e5;
const gone = (e: any) => {
  if (e?.code === 'ENOENT') {
    return null;
  }
  throw e;
};
/** Whether a database copy is one of ours. Anything else in that folder was put there by hand and stays. */
export const isCopy = (name: string) => /^(dresser|before-restore)-[\w-]+\.db$/.test(name);
export class Moving implements Files {
  to: S3 | Disk;
  root: string; /** how far it is, for Settings */
  total = 0;
  done = 0; /** why it stands still */
  error?: string;
  #left = new Map<string, Obj & { path: string }>();
  #waste: string[] = [];
  #line = new Map<string, Promise<unknown>>();
  #busy?: Promise<void>;
  #looked = 0;
  #stop = false;
  #timer?: NodeJS.Timeout;
  constructor(to: S3 | Disk, root: string) {
    this.to = to;
    this.root = root;
  }
  get kind() {
    return this.to.kind;
  }
  get name() {
    return this.to.name;
  }
  get left() {
    return this.#left.size;
  }

  /* ---- the same calls as any storage, looking on the disk first ---- */
  /** One thing at a time for each file, so that a move can never put back what was just deleted or replaced. */
  #one<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const p = (this.#line.get(key) ?? Promise.resolve()).then(fn, fn);
    const end = p
      .then(
        () => {},
        () => {},
      )
      .then(() => {
        if (this.#line.get(key) === end) {
          this.#line.delete(key);
        }
      });
    this.#line.set(key, end);
    return p;
  }
  async #drop(key: string) {
    const f = this.#left.get(key);
    if (f) {
      await rm(f.path, { force: true });
      this.#left.delete(key);
      this.done++;
    }
  }
  put(key: string, body: Body, type?: string) {
    return this.#one(key, async () => {
      const r = await this.to.put(key, body, type);
      await this.#drop(key);
      return r;
    });
  }
  async get(key: string) {
    const f = this.#left.get(key);
    return (f && (await readFile(f.path).catch(gone))) || this.to.get(key);
  }
  async open(key: string, span?: Span) {
    const f = this.#left.get(key);
    return (f && (await openFile(f.path, span))) || this.to.open(key, span);
  }
  async head(key: string) {
    const f = this.#left.get(key);
    return f ? { key, bytes: f.bytes, at: f.at } : this.to.head(key);
  }
  async remove(keys: string[]) {
    if (!keys.length) {
      return;
    }
    for (const k of keys) {
      if (this.#left.has(k) || this.#line.has(k)) {
        await this.#one(k, () => this.#drop(k));
      }
    }
    await this.to.remove(keys);
  }
  async list(prefix: string) {
    const all = new Map((await this.to.list(prefix)).map(o => [o.key, o]));
    for (const { path: _, ...o } of this.#left.values()) {
      if (o.key.startsWith(prefix)) {
        all.set(o.key, o);
      }
    }
    return [...all.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
  }
  async copy(from: string, to: string) {
    const f = this.#left.get(from);
    if (f) {
      await this.put(to, { file: f.path });
    } else {
      await this.to.copy(from, to);
    }
  }
  /** Still on the disk, waiting for its turn. */
  here(key: string) {
    return this.#left.has(key);
  }
  /** Whether it can be written, read and deleted right now. */
  async check() {
    await check(this.to);
    this.error = undefined;
  }

  /* ---- moving ---- */
  /** Finds what lies in the wrong place. Before there were users everything belonged to the one who runs the server. */
  async look() {
    this.#looked = Date.now();
    const found: (Obj & { path: string })[] = [];
    const waste: string[] = [];
    const old = new Disk(this.root);
    const mine = home(OWNER);
    const add = (o: Obj, key: string) => {
      const path = old.path(o.key);
      if (/^u\/[\w-]+\/sized\//.test(key)) {
        waste.push(path); /* made again when somebody looks */
      } else {
        found.push({ ...o, key, path });
      }
    };
    for (const o of await old.list('media/')) {
      const n = basename(o.key);
      if (o.key.startsWith('media/inbox/')) {
        add(o, `${mine}files/inbox/${n}`);
      } else if (o.key.startsWith('media/sized/')) {
        add(o, `${mine}sized/${n}`);
      } else if (/^m[\w-]{6,40}\.(jpg|png|webp)$/.test(n)) {
        add(o, `${mine}media/${n}`);
      }
    }
    for (const o of await old.list('machine/')) {
      if (o.key === 'machine/manual.pdf') {
        add(o, `${mine}files/manual.pdf`);
      } else if (o.key === 'machine/manual.pdf.new') {
        add(o, `${mine}files/manual-new.pdf`);
      }
    }
    if (this.to.kind === 'bucket') {
      for (const dir of ['u/', 'removed/']) {
        for (const o of await old.list(dir)) {
          if (basename(o.key) !== 'secret.key') {
            add(o, o.key);
          }
        }
      }
      for (const o of await old.list('backups/')) {
        if (isCopy(o.key.slice(8))) {
          add(o, o.key);
        }
      }
      const was = await old.head('dresser-before-users.db');
      if (was) {
        add(was, 'backups/before-users.db'); /* set aside by db.ts */
      }
    }
    for (const f of found) {
      this.#left.set(f.key, f);
    }
    this.#waste = waste;
    this.total = found.length;
    this.done = 0;
    return this;
  }
  async #move(key: string) {
    const f = this.#left.get(key);
    if (!f) {
      return;
    }
    const was = await sumOf(f.path).catch(gone);
    if (!was) {
      this.#left.delete(key);
      return;
    }
    await this.to.put(key, { file: f.path });
    if (!(await same(this.to, key, was))) {
      throw new Away('A file did not arrive whole. It stays on this server for now', key);
    }
    await this.#drop(key);
  }
  /** Moves everything that is left. A file that does not arrive as it was stays where it is, and the others go on. */
  run(log?: Log): Promise<void> {
    return (this.#busy ??= (async () => {
      let hurt: Away | undefined;
      try {
        if (!this.#left.size) {
          await this.look();
        }
        if (!this.#left.size && !this.#waste.length) {
          return void (this.error = undefined);
        }
        await each([...this.#left.keys()], 4, async k => {
          if (this.#stop) {
            return;
          }
          try {
            await this.#one(k, () => this.#move(k));
          } catch (e) {
            if (e instanceof Away && e.why === k) {
              hurt = e;
            } else {
              throw e;
            }
          }
        });
        this.error = hurt?.message;
        if (this.#left.size || this.#stop) {
          return void (
            hurt && log?.error({ left: this.#left.size }, 'some files did not arrive whole')
          );
        }
        for (const p of this.#waste.splice(0)) {
          await rm(p, { force: true });
        }
        for (const d of [
          'media',
          'machine',
          ...(this.to.kind === 'bucket' ? ['u', 'removed', 'backups'] : []),
        ]) {
          await empty(join(this.root, d));
        }
        if (this.done) {
          log?.info({ files: this.done, to: this.name }, 'files moved');
        }
      } catch (e) {
        this.error = e instanceof Away ? e.message : 'A file cannot be moved. The log says why';
        if (!this.#stop) {
          log?.error(
            {
              err: String((e as Error)?.message ?? e),
              why: (e as Away)?.why,
              left: this.#left.size,
            },
            'moving files stopped',
          );
        }
      } finally {
        this.#busy = undefined;
      }
    })());
  }
  /** Now, and every minute while something is left. */
  start(log?: Log) {
    void this.run(log);
    this.#timer ??= setInterval(() => {
      if (this.#left.size || Date.now() - this.#looked > HOUR) {
        void this.run(log);
      }
    }, 60_000).unref();
  }
  async stop() {
    this.#stop = true;
    clearInterval(this.#timer);
    await this.#busy;
  }
}
/** Takes away folders with nothing in them. */
async function empty(dir: string) {
  for (const d of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (d.isDirectory()) {
      await empty(join(dir, d.name));
    }
  }
  await rmdir(dir).catch(() => {});
}

/** The bucket when one is set, else the data folder. Starts even when the bucket is out of reach. */
export const openFiles = (dir: string, env?: Record<string, string | undefined>) =>
  new Moving(bucketFrom(env) ?? new Disk(dir), dir).look();
