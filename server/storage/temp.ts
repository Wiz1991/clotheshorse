// A folder for a moment, in the temp folder of the system. Gone as soon as the work is done, also when that fails.
import { mkdirSync } from 'node:fs';
import { mkdtemp, readdir, rm, stat, statfs } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const NAME = 'dresser-tmp-';
export async function temp<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const d = await mkdtemp(join(tmpdir(), `${NAME}${process.pid}-`));
  try {
    return await fn(d);
  } finally {
    await rm(d, { recursive: true, force: true });
  }
}
/** Bytes that still fit in there. */
export const room = async () => {
  const s = await statfs(tmpdir());
  return s.bavail * s.bsize;
};
const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e: any) {
    return e?.code === 'EPERM';
  }
};
/** Left behind by a server that was cut off in the middle. In a container the new one often has the same number, so then its age decides. */
export async function sweep() {
  mkdirSync(tmpdir(), { recursive: true, mode: 0o700 }); // in the container it is in the data volume, which starts empty
  const born = Date.now() - process.uptime() * 1000;
  for (const n of await readdir(tmpdir()).catch(() => [])) {
    const pid = +((n.startsWith(NAME) && n.slice(NAME.length).split('-')[0]) || 0);
    const d = join(tmpdir(), n);
    if (
      pid &&
      (pid === process.pid
        ? ((await stat(d).catch(() => null))?.mtimeMs ?? Infinity) < born
        : !alive(pid))
    ) {
      await rm(d, { recursive: true, force: true }).catch(() => {});
    }
  }
}
