// Where files live. Every picture, upload and database copy goes through this: into one private bucket (s3.ts), or into the data folder as long as no bucket is set, so that the app opens for a look around.
// Keys are the same in both:  u/<user>/media/<id>.<ext>   u/<user>/sized/<id>-<width>.webp   u/<user>/files/<name>   backups/<name>.db   removed/<user>-<date>/…
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream, type ReadStream } from 'node:fs';
import {
  copyFile,
  mkdir,
  open,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Readable } from 'node:stream';

export interface Obj {
  key: string;
  bytes: number /** last written */;
  at: number /** MD5 of the content, when the service tells it */;
  sum?: string;
}
/** A file is for what may be too large for memory. */
export type Body = Buffer | { file: string };
/** First and last byte, both included. */
export interface Span {
  from: number;
  to: number;
}
export interface Files {
  kind: 'bucket' | 'disk' /** what Settings calls it */;
  name: string;
  put(key: string, body: Body, type?: string): Promise<{ bytes: number; sum: string }>;
  /** The whole file, or null when it is not there. Anything else that goes wrong throws. */
  get(key: string): Promise<Buffer | null>;
  open(key: string, span?: Span): Promise<{ stream: Readable; bytes: number } | null>;
  head(key: string): Promise<Obj | null>;
  remove(keys: string[]): Promise<void>;
  /** Everything in a folder and below it. The prefix ends with a slash. */
  list(prefix: string): Promise<Obj[]>;
  copy(from: string, to: string): Promise<void>;
}
/** The bucket is out of reach or turns this server away. On purpose not a Fail: a job that meets this tries again later. `why` is for the log. */
export class Away extends Error {
  status = 503;
  code = 'storage';
  why: string;
  constructor(message: string, why = '') {
    super(message);
    this.why = why;
  }
}
export const isAway = (e: unknown): e is Away => e instanceof Away;

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
  eml: 'message/rfc822',
};
export const typeOf = (key: string) =>
  TYPES[/\.(\w+)$/.exec(key)?.[1] ?? ''] ?? 'application/octet-stream';
/** No part of a key may start with a dot, so none can climb out of its folder. */
const fine = (key: string) => key.length <= 900 && /^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/.test(key);
export const safe = (key: string) => {
  if (!fine(key)) {
    throw new Error(`Not a storage key: ${key.slice(0, 80)}`);
  }
  return key;
};
/** Everything of one person is below this, and nothing of anybody else. */
export const home = (user: string) => {
  if (!/^[\w-]{1,80}$/.test(user)) {
    throw new Error('Not a user id');
  }
  return `u/${user}/`;
};
/** Runs through a list, a few at a time. The first error stops it. */
export async function each<T>(all: Iterable<T>, n: number, fn: (x: T) => Promise<unknown>) {
  const it = all[Symbol.iterator]();
  let bad = false;
  await Promise.all(
    Array.from({ length: n }, async () => {
      for (let x = it.next(); !x.done && !bad; x = it.next()) {
        try {
          await fn(x.value);
        } catch (e) {
          bad = true;
          throw e;
        }
      }
    }),
  );
}
/** At most n of these at the same time. */
export function gate(n: number) {
  let on = 0;
  const wait: (() => void)[] = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (on >= n) {
      await new Promise<void>(ok => wait.push(ok));
    } else {
      on++;
    }
    try {
      return await fn();
    } finally {
      const next = wait.shift();
      next ? next() : on--;
    }
  };
}
const missing = (e: any) => ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(e?.code);
export async function sumOf(file: string) {
  const m = createHash('md5');
  let bytes = 0;
  for await (const c of createReadStream(file)) {
    m.update(c);
    bytes += c.length;
  }
  return { bytes, sum: m.digest('hex') };
}
/** Part of a file on the disk. Opened before this returns, so it can be deleted while somebody still reads it. */
export async function openFile(
  path: string,
  span?: Span,
): Promise<{ stream: ReadStream; bytes: number } | null> {
  const f = await open(path).catch(e => {
    if (missing(e)) {
      return null;
    }
    throw e;
  });
  if (!f) {
    return null;
  }
  const all = (await f.stat()).size;
  const bytes = span ? span.to - span.from + 1 : all;
  return { stream: f.createReadStream(span ? { start: span.from, end: span.to } : {}), bytes };
}

/** The data folder. Written next to its place first, so a file is there whole or not at all. */
export class Disk implements Files {
  kind = 'disk' as const;
  name = 'This server';
  root: string;
  constructor(root: string) {
    this.root = root;
  }
  path(key: string) {
    return join(this.root, ...safe(key).split('/'));
  }
  async #write(key: string, fill: (tmp: string) => Promise<unknown>) {
    const to = this.path(key);
    const tmp = `${to}.part-${randomBytes(4).toString('hex')}`;
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    try {
      await fill(tmp);
      await rename(tmp, to);
    } catch (e: any) {
      await rm(tmp, { force: true });
      throw e?.code === 'ENOSPC' || e?.code === 'EDQUOT'
        ? new Away('The disk of the server is full', e.code)
        : e;
    }
  }
  async put(key: string, body: Body) {
    await this.#write(key, t =>
      Buffer.isBuffer(body) ? writeFile(t, body, { mode: 0o600 }) : copyFile(body.file, t),
    );
    return Buffer.isBuffer(body)
      ? { bytes: body.length, sum: createHash('md5').update(body).digest('hex') }
      : sumOf(body.file);
  }
  async get(key: string) {
    return readFile(this.path(key)).catch(e => {
      if (missing(e)) {
        return null;
      }
      throw e;
    });
  }
  open(key: string, span?: Span) {
    return openFile(this.path(key), span);
  }
  async head(key: string) {
    const s = await stat(this.path(key)).catch(() => null);
    return s?.isFile() ? { key, bytes: s.size, at: s.mtimeMs } : null;
  }
  async remove(keys: string[]) {
    await each(keys, 8, k => rm(this.path(k), { force: true }));
  }
  async list(prefix: string) {
    const at = prefix.replace(/\/$/, '');
    const all = await readdir(this.path(at), { recursive: true, withFileTypes: true }).catch(e => {
      if (missing(e)) {
        return [];
      }
      throw e;
    });
    const out: Obj[] = [];
    await each(all, 16, async f => {
      const p = join(f.parentPath, f.name);
      const key = `${prefix}${p.slice(this.path(at).length + 1).replaceAll('\\', '/')}`;
      if (!f.isFile() || !fine(key) || /\.part-\w+$/.test(key)) {
        return;
      }
      const s = await stat(p).catch(() => null);
      if (s) {
        out.push({ key, bytes: s.size, at: s.mtimeMs });
      }
    });
    return out.sort((a, b) => (a.key < b.key ? -1 : 1));
  }
  async copy(from: string, to: string) {
    await this.#write(to, async t => {
      try {
        await copyFile(this.path(from), t);
      } catch (e) {
        throw missing(e) ? new Away('That file is gone', from) : e;
      }
    });
  }
}

/** Whether a file arrived as it was sent. Where a service gives no MD5 (AWS with its own encryption keys) the file is read back. */
export async function same(f: Files, key: string, was: { bytes: number; sum: string }) {
  const h = await f.head(key);
  if (!h || h.bytes !== was.bytes) {
    return false;
  }
  if (h.sum === was.sum) {
    return true;
  }
  const got = await f.open(key);
  if (!got) {
    return false;
  }
  const m = createHash('md5');
  for await (const c of got.stream) {
    m.update(c);
  }
  return m.digest('hex') === was.sum;
}
/** Writes a small file, reads it back whole and in part, finds it in the list and deletes it. Throws the reason when any of that fails. */
export async function check(f: Files) {
  const key = `check/${randomBytes(6).toString('hex')}.txt`;
  const twin = key.replace('.', '-2.');
  const b = randomBytes(2000);
  const wrong = (what: string) => {
    throw new Away(`The bucket does not work as it should: ${what}`, what);
  };
  await f.put(key, b);
  try {
    if (!(await f.get(key))?.equals(b)) {
      wrong('what was written cannot be read');
    }
    const part = await f.open(key, { from: 10, to: 19 });
    const got: Buffer[] = [];
    for await (const c of part?.stream ?? []) {
      got.push(c);
    }
    if (!Buffer.concat(got).equals(b.subarray(10, 20))) {
      wrong('parts of a file cannot be read');
    }
    if (!(await f.list('check/')).some(o => o.key === key)) {
      wrong('files cannot be listed');
    }
    await f.copy(key, twin);
    if (
      !(await same(f, twin, { bytes: b.length, sum: createHash('md5').update(b).digest('hex') }))
    ) {
      wrong('files cannot be copied');
    }
  } finally {
    await f.remove([key, twin]);
  }
  if (await f.head(key)) {
    wrong('files cannot be deleted');
  }
}
/** Somebody is removed: their files are set aside under removed/, not erased. Copies everything before it deletes anything; if it fails, calling it again finishes it. */
export async function retire(f: Files, user: string, now = new Date()): Promise<void> {
  const from = home(user);
  const to = `removed/${user}-${now.toLocaleDateString('sv')}/`;
  for (let n = 0; n < 3; n++) {
    // looks again, for what was still on its way
    const all = (await f.list(from)).map(o => o.key);
    if (!all.length) {
      return;
    }
    await each(
      all.filter(k => !k.startsWith(from + 'sized/')),
      8,
      k => f.copy(k, to + k.slice(from.length)),
    );
    await f.remove(all);
  }
}
