// The parts of Dresser that have to do with files, without the rest of the app: a store, the pictures, the queue, and a folder or a stand-in bucket under them.
// Everything started here is stopped and deleted after each test.
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach } from 'vitest';
import type { Dresser } from '../../server/core/context.ts';
import { openDb } from '../../server/core/db.ts';
import { Jobs } from '../../server/core/jobs.ts';
import { Media } from '../../server/core/media.ts';
import { users } from '../../server/core/schema.ts';
import { Store } from '../../server/core/store.ts';
import { OWNER } from '../../server/core/user.ts';
import { openFiles } from '../../server/storage/moving.ts';
import { patience } from '../../server/storage/s3.ts';
import { type FakeS3, startS3 } from '../fakes/s3.ts';

/** The second person. The first is OWNER, and whoever is not named with `as()` is the owner. */
export const ANN = 'ann1234567';

// tests are in a hurry
Object.assign(patience, { connect: 500, silence: 500, pause: 5 });

const folders: string[] = [];
const running: (() => unknown)[] = [];
/** Runs this after the test, the last one first. */
export const stopAfterTest = (stop: () => unknown) => running.push(stop);

afterEach(async () => {
  for (const stop of running.splice(0).reverse()) {
    await stop();
  }
  for (const folder of folders.splice(0)) {
    // a small size may still be on its way to the disk. rmSync would block that write, and fail
    await rm(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 20 });
  }
});

export function aFolder() {
  const folder = mkdtempSync(join(tmpdir(), 'dresser-'));
  folders.push(folder);
  return folder;
}

/** Every file in a folder and below it, sorted. */
export function filesIn(folder: string) {
  if (!existsSync(folder)) {
    return [];
  }
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name).slice(folder.length + 1))
    .sort();
}

/** `page`: how many files one answer to a list holds. */
export async function startBucket(options: { page?: number } = {}): Promise<FakeS3> {
  const bucket = await startS3(options);
  stopAfterTest(bucket.close);
  return bucket;
}

export const aPicture = (colour = '#26304f') =>
  sharp({ create: { width: 900, height: 1100, channels: 3, background: colour } })
    .jpeg()
    .toBuffer();

export async function readAll(stream: AsyncIterable<Buffer>) {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export type TestStorage = Awaited<ReturnType<typeof startStorage>>;

/** Files in a folder, or in the bucket that `env` describes, for the owner and Ann. */
export async function startStorage(
  options: { env?: Record<string, string | undefined>; dir?: string } = {},
) {
  const dir = options.dir ?? aFolder();
  const store = new Store(openDb(':memory:'));
  addUser(store, OWNER, 'Sam');
  addUser(store, ANN, 'Ann');
  const files = await openFiles(dir, options.env ?? {});
  const media = new Media(store, files);
  const loggedErrors: object[] = [];
  const log = {
    info: () => {},
    warn: () => {},
    error: (details: object) => {
      loggedErrors.push(details);
    },
  };
  const jobs = new Jobs(store, log);
  stopAfterTest(() => jobs.stop());
  stopAfterTest(() => files.stop());
  /** For functions that take the whole app, but only use these parts of it. */
  const dresser = { store, media, jobs, log } as unknown as Dresser;
  return { dresser, store, media, files, jobs, log, dir, loggedErrors };
}

function addUser(store: Store, id: string, name: string) {
  const now = new Date();
  const email = `${name}@example.com`;
  store.db
    .insert(users)
    .values({ id, name, email, emailVerified: true, createdAt: now, updatedAt: now })
    .run();
}
