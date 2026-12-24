// Says where pictures and other files are kept, and tries it: writes a small file, reads it back, lists it, copies it and deletes it.
//   docker compose exec dresser node server/storage-check.ts
import { DATA } from './core/db.ts';
import { openFiles } from './storage/moving.ts';
import type { Away } from './storage/storage.ts';

try {
  const f = await openFiles(DATA);
  const t = Date.now();
  const at =
    'b' in f.to
      ? `${f.name}, bucket ${f.to.b.bucket} at ${new URL(f.to.b.endpoint).host}${f.to.b.prefix ? `, folder ${f.to.b.prefix}` : ''}`
      : `${f.name}, folder ${DATA}. No bucket is set`;
  console.log(at);
  await f.check();
  console.log(
    `Works, ${Date.now() - t} ms${f.left ? `. ${f.left} files still have to move there` : ''}`,
  );
} catch (e) {
  const why = (e as Away).why;
  console.error(`${(e as Error).message}${why ? ` (${why})` : ''}`);
  process.exit(1);
}
