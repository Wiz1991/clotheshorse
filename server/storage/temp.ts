// A folder for a moment, in the temp folder of the system. Gone as soon as the work is done, also when that fails.
import { mkdirSync } from 'node:fs';
import { mkdtemp, readdir, rm, stat, statfs } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PREFIX = 'dresser-tmp-';

export async function temp<T>(work: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), `${PREFIX}${process.pid}-`));
  try {
    return await work(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Bytes that still fit in there. */
export async function room() {
  const { bavail, bsize } = await statfs(tmpdir());
  return bavail * bsize;
}

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // it is there, but belongs to somebody else
    return (error as NodeJS.ErrnoException)?.code === 'EPERM';
  }
};
/** The process that made this folder, or 0 when it is not one of ours. */
const makerOf = (name: string) =>
  name.startsWith(PREFIX) ? +name.slice(PREFIX.length).split('-')[0] || 0 : 0;

/** In a container the new server often has the same number as the one before, so then the age of the folder decides. */
async function isLeftBehind(path: string, pid: number, started: number) {
  if (pid !== process.pid) {
    return !isAlive(pid);
  }
  const info = await stat(path).catch(() => null);
  return !!info && info.mtimeMs < started;
}
/** Takes away what a server left behind that was cut off in the middle. */
export async function sweep() {
  // in the container it is in the data volume, which starts empty
  mkdirSync(tmpdir(), { recursive: true, mode: 0o700 });
  const started = Date.now() - process.uptime() * 1000;
  for (const name of await readdir(tmpdir()).catch(() => [])) {
    const pid = makerOf(name);
    const path = join(tmpdir(), name);
    if (pid && (await isLeftBehind(path, pid, started))) {
      await rm(path, { recursive: true, force: true }).catch(() => {});
    }
  }
}
