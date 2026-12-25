import pMap from 'p-map';
import { type Files, home } from './storage.ts';

/** Somebody is removed: their files are set aside under removed/, not erased. Copies everything before it deletes anything; if it fails, calling it again finishes it. */
export async function retire(files: Files, user: string, now = new Date()): Promise<void> {
  const from = home(user);
  const to = `removed/${user}-${now.toLocaleDateString('sv')}/`;
  // looks again, for what was still on its way
  for (let round = 0; round < 3; round++) {
    const keys = (await files.list(from)).map(file => file.key);
    if (!keys.length) {
      return;
    }
    const worthKeeping = keys.filter(key => !key.startsWith(from + 'sized/'));
    await pMap(worthKeeping, key => files.copy(key, to + key.slice(from.length)), {
      concurrency: 8,
    });
    await files.remove(keys);
  }
}
