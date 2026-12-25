// Files in the data folder.
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream, type Dirent, type ReadStream } from 'node:fs';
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
import pMap from 'p-map';
import {
  Away,
  byKey,
  type Checksum,
  type Content,
  type Files,
  isSafeKey,
  type Span,
  type StoredFile,
  safeKey,
} from './storage.ts';

const codeOf = (error: unknown) => (error as NodeJS.ErrnoException | undefined)?.code ?? '';
const isMissing = (error: unknown) => ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(codeOf(error));
const isDiskFull = (error: unknown) => ['ENOSPC', 'EDQUOT'].includes(codeOf(error));
/** For a `catch`: a file that is not there gives this instead, any other error goes on. */
const whenMissing =
  <T>(instead: T) =>
  (error: unknown): T => {
    if (isMissing(error)) {
      return instead;
    }
    throw error;
  };

export const md5 = (data: Buffer) => createHash('md5').update(data).digest('hex');
/** Reads a file through once, without holding it in memory. */
export async function checksumOf(path: string): Promise<Checksum> {
  const hash = createHash('md5');
  let bytes = 0;
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk);
    bytes += chunk.length;
  }
  return { bytes, sum: hash.digest('hex') };
}

/** Part of a file on the disk. Opened before this returns, so it can be deleted while somebody still reads it. */
export async function openFile(
  path: string,
  span?: Span,
): Promise<{ stream: ReadStream; bytes: number } | null> {
  const file = await open(path).catch(whenMissing(null));
  if (!file) {
    return null;
  }
  const { size } = await file.stat();
  if (!span) {
    return { stream: file.createReadStream({}), bytes: size };
  }
  return {
    stream: file.createReadStream({ start: span.from, end: span.to }),
    bytes: span.to - span.from + 1,
  };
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
    return join(this.root, ...safeKey(key).split('/'));
  }

  async #write(key: string, fill: (path: string) => Promise<unknown>) {
    const target = this.path(key);
    const partial = `${target}.part-${randomBytes(4).toString('hex')}`;
    await mkdir(dirname(target), { recursive: true, mode: 0o700 });
    try {
      await fill(partial);
      await rename(partial, target);
    } catch (error) {
      await rm(partial, { force: true });
      if (isDiskFull(error)) {
        throw new Away('The disk of the server is full', codeOf(error));
      }
      throw error;
    }
  }

  async put(key: string, content: Content) {
    if (Buffer.isBuffer(content)) {
      await this.#write(key, path => writeFile(path, content, { mode: 0o600 }));
      return { bytes: content.length, sum: md5(content) };
    }
    await this.#write(key, path => copyFile(content.file, path));
    return checksumOf(content.file);
  }

  async get(key: string) {
    return readFile(this.path(key)).catch(whenMissing(null));
  }

  open(key: string, span?: Span) {
    return openFile(this.path(key), span);
  }

  async head(key: string) {
    const info = await stat(this.path(key)).catch(() => null);
    return info?.isFile() ? { key, bytes: info.size, at: info.mtimeMs } : null;
  }

  async remove(keys: string[]) {
    await pMap(keys, key => rm(this.path(key), { force: true }), { concurrency: 8 });
  }

  async list(prefix: string) {
    const folder = this.path(prefix.replace(/\/$/, ''));
    const entries = await readdir(folder, { recursive: true, withFileTypes: true }).catch(
      whenMissing([]),
    );
    const found: StoredFile[] = [];
    const readEntry = async (entry: Dirent) => {
      const path = join(entry.parentPath, entry.name);
      const key = `${prefix}${path.slice(folder.length + 1).replaceAll('\\', '/')}`;
      const isHalfWritten = /\.part-\w+$/.test(key);
      if (!entry.isFile() || !isSafeKey(key) || isHalfWritten) {
        return;
      }
      const info = await stat(path).catch(() => null);
      if (info) {
        found.push({ key, bytes: info.size, at: info.mtimeMs });
      }
    };
    await pMap(entries, readEntry, { concurrency: 16 });
    return found.sort(byKey);
  }

  async copy(from: string, to: string) {
    await this.#write(to, async path => {
      try {
        await copyFile(this.path(from), path);
      } catch (error) {
        throw isMissing(error) ? new Away('That file is gone', from) : error;
      }
    });
  }
}
