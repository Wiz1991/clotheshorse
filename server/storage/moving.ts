// The storage everything uses. Files that still lie in the data folder although they belong in the bucket (or in the folders of an earlier version) are moved behind the scenes, and until its turn comes each is served from where it is.
// What is left to do is what is left on the disk, so a restart simply goes on.

import { createHash, randomBytes } from 'node:crypto';
import { readdir, readFile, rm, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import pMap from 'p-map';
import { checksumOf, Disk, md5, openFile } from './disk.ts';
import { findMisplaced, type Misplaced } from './misplaced.ts';
import type { S3 } from './s3.ts';
import { bucketFrom } from './s3-settings.ts';
import {
  Away,
  byKey,
  type Checksum,
  type Content,
  type Files,
  isAway,
  type Span,
} from './storage.ts';

// Whether a storage does what it says: one file that was sent, or all of it with a file for a try.

/** Whether a file arrived as it was sent. Where a service gives no MD5 (AWS with its own encryption keys) the file is read back. */
async function arrivedWhole(files: Files, key: string, sent: Checksum) {
  const stored = await files.head(key);
  if (!stored || stored.bytes !== sent.bytes) {
    return false;
  }
  if (stored.sum === sent.sum) {
    return true;
  }
  const opened = await files.open(key);
  if (!opened) {
    return false;
  }
  const hash = createHash('md5');
  for await (const chunk of opened.stream) {
    hash.update(chunk);
  }
  return hash.digest('hex') === sent.sum;
}

const assertWorks = (works: boolean, problem: string) => {
  if (!works) {
    throw new Away(`The bucket does not work as it should: ${problem}`, problem);
  }
};
async function readPart(files: Files, key: string, span: Span) {
  const part = await files.open(key, span);
  const chunks: Buffer[] = [];
  for await (const chunk of part?.stream ?? []) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Writes a small file, reads it back whole and in part, finds it in the list and deletes it. Throws the reason when any of that fails. */
async function check(files: Files) {
  const key = `check/${randomBytes(6).toString('hex')}.txt`;
  const copyKey = key.replace('.', '-2.');
  const content = randomBytes(2000);
  await files.put(key, content);
  try {
    const whole = await files.get(key);
    assertWorks(!!whole?.equals(content), 'what was written cannot be read');
    const part = await readPart(files, key, { from: 10, to: 19 });
    assertWorks(part.equals(content.subarray(10, 20)), 'parts of a file cannot be read');
    const listed = await files.list('check/');
    assertWorks(
      listed.some(file => file.key === key),
      'files cannot be listed',
    );
    await files.copy(key, copyKey);
    const sent = { bytes: content.length, sum: md5(content) };
    assertWorks(await arrivedWhole(files, copyKey, sent), 'files cannot be copied');
  } finally {
    await files.remove([key, copyKey]);
  }
  assertWorks(!(await files.head(key)), 'files cannot be deleted');
}

export { isCopy } from './misplaced.ts';

type Log = {
  info: (details: object, message: string) => void;
  error: (details: object, message: string) => void;
};
const HOUR = 36e5;
const MINUTE = 60_000;
const ignore = () => {};
const nullWhenGone = (error: unknown) => {
  if ((error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') {
    return null;
  }
  throw error;
};

export class Moving implements Files {
  to: S3 | Disk;
  root: string;
  /** how far it is, for Settings */
  total = 0;
  done = 0;
  /** why it stands still */
  error?: string;
  #left = new Map<string, Misplaced>();
  #waste: string[] = [];
  /** The last thing that waits or runs for each file. */
  #lines = new Map<string, Promise<unknown>>();
  #running?: Promise<void>;
  #lookedAt = 0;
  #isStopped = false;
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
  #inLine<T>(key: string, work: () => Promise<T>): Promise<T> {
    const before = this.#lines.get(key) ?? Promise.resolve();
    const result = before.then(work, work);
    const end = result.then(ignore, ignore).then(() => {
      if (this.#lines.get(key) === end) {
        this.#lines.delete(key);
      }
    });
    this.#lines.set(key, end);
    return result;
  }
  async #dropFromDisk(key: string) {
    const file = this.#left.get(key);
    if (file) {
      await rm(file.path, { force: true });
      this.#left.delete(key);
      this.done++;
    }
  }
  put(key: string, content: Content, type?: string) {
    return this.#inLine(key, async () => {
      const stored = await this.to.put(key, content, type);
      await this.#dropFromDisk(key);
      return stored;
    });
  }
  async get(key: string) {
    const file = this.#left.get(key);
    const onDisk = file && (await readFile(file.path).catch(nullWhenGone));
    return onDisk || this.to.get(key);
  }
  async open(key: string, span?: Span) {
    const file = this.#left.get(key);
    const onDisk = file && (await openFile(file.path, span));
    return onDisk || this.to.open(key, span);
  }
  async head(key: string) {
    const file = this.#left.get(key);
    return file ? { key, bytes: file.bytes, at: file.at } : this.to.head(key);
  }
  async remove(keys: string[]) {
    if (!keys.length) {
      return;
    }
    for (const key of keys) {
      if (this.#left.has(key) || this.#lines.has(key)) {
        await this.#inLine(key, () => this.#dropFromDisk(key));
      }
    }
    await this.to.remove(keys);
  }
  async list(prefix: string) {
    const found = new Map((await this.to.list(prefix)).map(file => [file.key, file]));
    for (const { path: _, ...file } of this.#left.values()) {
      if (file.key.startsWith(prefix)) {
        found.set(file.key, file);
      }
    }
    return [...found.values()].sort(byKey);
  }
  async copy(from: string, to: string) {
    const file = this.#left.get(from);
    if (file) {
      await this.put(to, { file: file.path });
    } else {
      await this.to.copy(from, to);
    }
  }
  /** Still on the disk, waiting for its turn. */
  isWaiting(key: string) {
    return this.#left.has(key);
  }
  /** Whether it can be written, read and deleted right now. */
  async check() {
    await check(this.to);
    this.error = undefined;
  }

  /* ---- moving ---- */
  async look() {
    this.#lookedAt = Date.now();
    const { files, waste } = await findMisplaced(this.root, this.to.kind === 'bucket');
    for (const file of files) {
      this.#left.set(file.key, file);
    }
    this.#waste = waste;
    this.total = files.length;
    this.done = 0;
    return this;
  }

  /** Moves everything that is left. A file that does not arrive as it was stays where it is, and the others go on. */
  run(log?: Log): Promise<void> {
    this.#running ??= this.#moveAll(log)
      .catch(error => this.#standStill(error, log))
      .finally(() => {
        this.#running = undefined;
      });
    return this.#running;
  }
  async #moveAll(log?: Log) {
    if (!this.#left.size) {
      await this.look();
    }
    if (!this.#left.size && !this.#waste.length) {
      this.error = undefined;
      return;
    }
    const damaged = await this.#moveFiles();
    this.error = damaged?.message;
    if (this.#left.size || this.#isStopped) {
      if (damaged) {
        log?.error({ left: this.#left.size }, 'some files did not arrive whole');
      }
      return;
    }
    await this.#tidyDisk();
    if (this.done) {
      log?.info({ files: this.done, to: this.name }, 'files moved');
    }
  }
  /** Gives the reason when a file did not arrive whole. Any other error stops it. */
  async #moveFiles() {
    let damaged: Away | undefined;
    const move = async (key: string) => {
      if (this.#isStopped) {
        return;
      }
      try {
        await this.#inLine(key, () => this.#moveOne(key));
      } catch (error) {
        const isOnlyThisFile = isAway(error) && error.why === key;
        if (!isOnlyThisFile) {
          throw error;
        }
        damaged = error;
      }
    };
    await pMap([...this.#left.keys()], move, { concurrency: 4 });
    return damaged;
  }
  async #moveOne(key: string) {
    const file = this.#left.get(key);
    if (!file) {
      return;
    }
    const checksum = await checksumOf(file.path).catch(nullWhenGone);
    if (!checksum) {
      this.#left.delete(key);
      return;
    }
    await this.to.put(key, { file: file.path });
    if (!(await arrivedWhole(this.to, key, checksum))) {
      throw new Away('A file did not arrive whole. It stays on this server for now', key);
    }
    await this.#dropFromDisk(key);
  }
  async #tidyDisk() {
    for (const path of this.#waste.splice(0)) {
      await rm(path, { force: true });
    }
    const folders = ['media', 'machine'];
    if (this.to.kind === 'bucket') {
      folders.push('u', 'removed', 'backups');
    }
    for (const folder of folders) {
      await removeEmptyFolders(join(this.root, folder));
    }
  }
  #standStill(error: unknown, log?: Log) {
    this.error = isAway(error) ? error.message : 'A file cannot be moved. The log says why';
    if (this.#isStopped) {
      return;
    }
    const details = {
      err: String((error as Error)?.message ?? error),
      why: (error as Away)?.why,
      left: this.#left.size,
    };
    log?.error(details, 'moving files stopped');
  }

  /** Now, and every minute while something is left. */
  start(log?: Log) {
    void this.run(log);
    this.#timer ??= setInterval(() => {
      if (this.#left.size || Date.now() - this.#lookedAt > HOUR) {
        void this.run(log);
      }
    }, MINUTE).unref();
  }
  async stop() {
    this.#isStopped = true;
    clearInterval(this.#timer);
    await this.#running;
  }
}

async function removeEmptyFolders(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (entry.isDirectory()) {
      await removeEmptyFolders(join(dir, entry.name));
    }
  }
  await rmdir(dir).catch(ignore);
}

/** The bucket when one is set, else the data folder. Starts even when the bucket is out of reach. */
export const openFiles = (dir: string, env?: Record<string, string | undefined>) =>
  new Moving(bucketFrom(env) ?? new Disk(dir), dir).look();
