// Copies of the database, of everybody together: for the one who runs the server.

import { createWriteStream } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import Database from 'better-sqlite3';
import { DAY, dayKey } from '../../../../shared/time.ts';
import type { Dresser } from '../../../core/context.ts';
import type { MediaRow } from '../../../core/media.ts';
import { as, OWNER } from '../../../core/user.ts';
import { isCopy } from '../../../storage/moving.ts';
import { room, temp } from '../../../storage/temp.ts';
import { MB, noSpace } from './common.ts';

const FOLDER = 'backups/';
const NIGHTLY = 'dresser-';
const BEFORE_RESTORE = 'before-restore-';
const NIGHTS_KEPT = 7;
const DAYS_KEPT_AFTER_RESTORE = 30;
const EARLIEST_HOUR = 3;

export async function copyDatabase({ store, media }: Dresser, name: string): Promise<string> {
  const database = store.db.$client;
  const pages = database.pragma('page_count', { simple: true }) as number;
  const pageSize = database.pragma('page_size', { simple: true }) as number;
  if ((await room()) < pages * pageSize * 1.1 + 16 * MB) {
    throw noSpace();
  }
  await temp(async dir => {
    const file = join(dir, name);
    database.prepare('vacuum into ?').run(file);
    await media.files.put(FOLDER + name, { file });
  });
  return name;
}

/** The newest first. */
export async function copies({ media }: Dresser) {
  const files = await media.files.list(FOLDER);
  return files
    .map(({ key, bytes, at }) => ({ name: key.slice(FOLDER.length), bytes, at }))
    .filter(copy => isCopy(copy.name))
    .sort((a, b) => b.at - a.at);
}

export const openCopy = ({ media }: Dresser, name: string) =>
  isCopy(name) ? media.files.open(FOLDER + name) : null;

/** Once a night after three, or straight away when there is no copy yet. Keeps seven, and copies from before a restore for 30 days. */
export async function nightly(dresser: Dresser, now = Date.now()) {
  const existing = await copies(dresser);
  const names = existing.map(copy => copy.name).filter(name => name.startsWith(NIGHTLY));
  const tonight = `${NIGHTLY}${dayKey(now)}.db`;
  const isTime = new Date(now).getHours() >= EARLIEST_HOUR || !names.length;
  if (isTime && !names.includes(tonight)) {
    await copyDatabase(dresser, tonight);
    names.push(tonight);
  }
  // the date is in the name
  const tooOld = names.sort((a, b) => b.localeCompare(a)).slice(NIGHTS_KEPT);
  if (tooOld.length) {
    await dresser.media.files.remove(tooOld.map(name => FOLDER + name));
  }
  for (const { name, at } of existing) {
    if (name.startsWith(BEFORE_RESTORE) && now - at > DAYS_KEPT_AFTER_RESTORE * DAY) {
      await removeCopyFromBeforeRestore(dresser, name);
    }
  }
}

/** Pictures that only this copy still knew about go with it. */
async function removeCopyFromBeforeRestore(dresser: Dresser, name: string) {
  const { files } = dresser.media;
  await temp(async dir => {
    const copy = await openCopy(dresser, name);
    if (copy) {
      const path = join(dir, name);
      await pipeline(copy.stream, createWriteStream(path));
      const gone = picturesOnlyIn(dresser, path);
      if (gone.length) {
        await files.remove(gone);
      }
    }
    await files.remove([FOLDER + name]);
  });
}

function picturesOnlyIn({ media }: Dresser, path: string): string[] {
  const database = new Database(path, { readonly: true });
  try {
    const columns = database.pragma('table_info(media)') as { name: string }[];
    // before there were several people, everything belonged to the owner
    const user = columns.some(column => column.name === 'user_id') ? 'user_id' : `'${OWNER}'`;
    const rows = database.prepare(`select ${user} user, id, mime from media`).all() as (MediaRow & {
      user: string;
    })[];
    return rows.flatMap(row => as(row.user, () => (media.row(row.id) ? [] : [media.key(row)])));
  } finally {
    database.close();
  }
}
