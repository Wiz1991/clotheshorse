// Where files live. Every picture, upload and database copy goes through this: into one private bucket (s3.ts), or into the data folder (disk.ts) as long as no bucket is set, so that the app opens for a look around.
// Keys are the same in both:  u/<user>/media/<id>.<ext>   u/<user>/sized/<id>-<width>.webp   u/<user>/files/<name>   backups/<name>.db   removed/<user>-<date>/…
import type { Readable } from 'node:stream';

export { each } from './concurrency.ts';

export interface StoredFile {
  key: string;
  bytes: number;
  /** last written */
  at: number;
  /** MD5 of the content, when the service tells it */
  sum?: string;
}
/** Size and MD5, to tell whether a file arrived as it was sent. */
export interface Checksum {
  bytes: number;
  sum: string;
}
/** A file is for what may be too large for memory. */
export type Content = Buffer | { file: string };
/** First and last byte, both included. */
export interface Span {
  from: number;
  to: number;
}
export interface Files {
  kind: 'bucket' | 'disk';
  /** what Settings calls it */
  name: string;
  put(key: string, content: Content, type?: string): Promise<Checksum>;
  /** The whole file, or null when it is not there. Anything else that goes wrong throws. */
  get(key: string): Promise<Buffer | null>;
  open(key: string, span?: Span): Promise<{ stream: Readable; bytes: number } | null>;
  head(key: string): Promise<StoredFile | null>;
  remove(keys: string[]): Promise<void>;
  /** Everything in a folder and below it. The prefix ends with a slash. */
  list(prefix: string): Promise<StoredFile[]>;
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
export const isAway = (error: unknown): error is Away => error instanceof Away;

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
  eml: 'message/rfc822',
};
export function typeOf(key: string) {
  const extension = /\.(\w+)$/.exec(key)?.[1] ?? '';
  return TYPES[extension] ?? 'application/octet-stream';
}

/** No part of a key may start with a dot, so none can climb out of its folder. */
export const isSafeKey = (key: string) =>
  key.length <= 900 && /^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/.test(key);
export function safeKey(key: string) {
  if (!isSafeKey(key)) {
    throw new Error(`Not a storage key: ${key.slice(0, 80)}`);
  }
  return key;
}
export const byKey = (a: StoredFile, b: StoredFile) => (a.key < b.key ? -1 : 1);

/** Everything of one person is below this, and nothing of anybody else. */
export function home(user: string) {
  if (!/^[\w-]{1,80}$/.test(user)) {
    throw new Error('Not a user id');
  }
  return `u/${user}/`;
}
