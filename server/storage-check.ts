// Says where pictures and other files are kept, and tries it: writes a small file, reads it back, lists it, copies it and deletes it.
//   docker compose exec dresser node server/storage-check.ts
import { DATA } from './core/db.ts';
import { type Moving, openFiles } from './storage/moving.ts';
import type { Away } from './storage/storage.ts';

function whereItIs(files: Moving) {
  if (files.to.kind === 'disk') {
    return `${files.name}, folder ${DATA}. No bucket is set`;
  }
  const { bucket, endpoint, prefix } = files.to.settings;
  const folder = prefix ? `, folder ${prefix}` : '';
  return `${files.name}, bucket ${bucket} at ${new URL(endpoint).host}${folder}`;
}

try {
  const files = await openFiles(DATA);
  const start = Date.now();
  console.log(whereItIs(files));
  await files.check();
  const waiting = files.left ? `. ${files.left} files still have to move there` : '';
  console.log(`Works, ${Date.now() - start} ms${waiting}`);
} catch (error) {
  const { message, why } = error as Away;
  console.error(`${message}${why ? ` (${why})` : ''}`);
  process.exit(1);
}
