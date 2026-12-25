// Puts a backup in the place of everything this person has. All or nothing: check every byte, copy the database, add the pictures, then switch over in one transaction.
import { statfs } from 'node:fs/promises';
import { and, eq, inArray, like, or } from 'drizzle-orm';
import pLimit from 'p-limit';
import type * as yauzl from 'yauzl';
import type { Settings, WearLog } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { jobs, seen, spend, undo, wearLog } from '../../../core/schema.ts';
import { keepBoard } from '../../../core/store/kept-board.ts';
import { id, type Kinds, type Store } from '../../../core/store.ts';
import { me } from '../../../core/user.ts';
import { home } from '../../../storage/storage.ts';
import { restoreMemories } from '../../assistant/memory.ts';
import { FORGOTTEN } from '../../shop/finds/lessons.ts';
import { STYLE } from '../../shop/finds/style-from-pictures.ts';
import { dateStamp, MB, noSpace } from './common.ts';
import { copyDatabase } from './database-copies.ts';
import type { Backup } from './format.ts';
import {
  type BackupFiles,
  checkPictures,
  listFiles,
  openZip,
  readData,
  readEntry,
} from './read-zip.ts';
import { KINDS } from './records.ts';

const PICTURES_AT_A_TIME = 4;

export interface Restored {
  items: number;
  pictures: number;
  logs: number;
  made: number;
  /** The copy of the database from just before. */
  safety: string;
}

/** Only this person's things are replaced. */
export async function restoreZip(dresser: Dresser, path: string): Promise<Restored> {
  const zip = await openZip(path);
  try {
    const files = await listFiles(zip);
    const backup = await readData(zip, files.data);
    await checkRoom(dresser, files.bytes);
    await checkPictures(zip, backup.media, files.pictures);
    const safety = await copyDatabase(dresser, safetyCopyName());
    await switchOver(dresser, zip, backup, files.pictures);
    return {
      items: backup.docs.item.length,
      pictures: backup.media.length,
      logs: backup.log.length,
      made: backup.made,
      safety,
    };
  } finally {
    zip.close();
  }
}

const safetyCopyName = () =>
  `before-restore-${dateStamp()}-${id().replace(/[-_]/g, 'x').slice(0, 5)}.db`;

async function checkRoom({ media: { files } }: Dresser, bytes: number) {
  if (files.kind !== 'disk') {
    return;
  }
  const { bavail, bsize } = await statfs(files.root);
  if (bavail * bsize < bytes * 1.1 + 64 * MB) {
    throw noSpace();
  }
}

async function switchOver(
  dresser: Dresser,
  zip: yauzl.ZipFile,
  backup: Backup,
  pictures: BackupFiles['pictures'],
) {
  const { files } = dresser.media;
  const added: string[] = [];
  try {
    await addPictures(dresser, zip, backup.media, pictures, added);
    dresser.store.change(() => replaceEverything(dresser, backup));
  } catch (error) {
    if (added.length) {
      await files.remove(added).catch(problem => dresser.log.error(problem));
    }
    throw error;
  }
}

/** Names are unique and pictures never change, so adding files is invisible until the rows appear. What is new is written down in `added`, to be taken away again when something fails. */
async function addPictures(
  { media }: Dresser,
  zip: yauzl.ZipFile,
  rows: Backup['media'],
  pictures: BackupFiles['pictures'],
  added: string[],
) {
  const stored = await media.files.list(home(me()) + 'media/');
  const bytesOf = new Map(stored.map(file => [file.key, file.bytes]));
  const missing = rows.filter(row => bytesOf.get(media.key(row)) !== row.bytes);
  const limit = pLimit(PICTURES_AT_A_TIME);
  const add = async (row: Backup['media'][number]) => {
    const key = media.key(row);
    const picture = await readEntry(zip, pictures.get(row.id)!);
    if (!bytesOf.has(key)) {
      added.push(key);
    }
    await media.files.put(key, picture, row.mime);
  };
  // all of them have come to an end before anything is taken away again
  const ends = await Promise.allSettled(missing.map(row => limit(add, row)));
  const failed = ends.find(end => end.status === 'rejected');
  if (failed) {
    throw failed.reason;
  }
}

/* ---------- the switch, inside one change ---------- */
function replaceEverything(dresser: Dresser, backup: Backup) {
  const { store, media } = dresser;
  replaceRecords(store, backup.docs);
  replaceSettings(store, backup.settings);
  store.setKv('day', backup.day ?? null);
  store.setKv('again', backup.again ?? null);
  store.setKv('skips', backup.skips ?? null);
  store.setKv('homeAt', backup.homeAt ?? null);
  replaceWhatWasLearned(dresser, backup);
  store.setKv('machine', readyMachine(backup.machine));
  store.setKv('dryer', readyMachine(backup.dryer));
  store.setKv('forecast', null);
  replaceWearLog(store, backup.log);
  for (const row of media.rows()) {
    media.forget(row.id);
  }
  for (const row of backup.media) {
    media.add(row);
  }
  addSeen(store, backup.seen);
  addSpending(store, backup.spend);
  dropWhatWaits(store);
}

function replaceRecords(store: Store, records: Backup['docs']) {
  for (const kind of KINDS) {
    for (const record of store.all(kind)) {
      store.del(kind, record.id);
    }
    for (const record of records[kind]) {
      store.put(kind, record as unknown as Kinds[typeof kind]);
    }
  }
}

function replaceSettings(store: Store, settings: Backup['settings']) {
  const { calendars, ntfy } = store.kv<Partial<Settings>>('settings') ?? {};
  store.setKv('settings', {
    ...settings,
    // never from a file: Dresser sends to these
    calendars: undefined,
    ntfy: undefined,
    onboarded: true,
    ...(calendars && { calendars }),
    ...(ntfy && { ntfy }),
  });
}

/** A backup from before they were in it says nothing about them. */
function replaceWhatWasLearned(
  dresser: Dresser,
  { findsStyle, forgotten, board, memories }: Backup,
) {
  if (findsStyle !== undefined) {
    dresser.store.setKv(STYLE, findsStyle);
  }
  if (forgotten !== undefined) {
    dresser.store.setKv(FORGOTTEN, forgotten);
  }
  if (board !== undefined) {
    // read again when it is next due, and only what is new
    keepBoard(dresser.store, board && { ...board, reading: undefined });
  }
  if (memories) {
    restoreMemories(dresser, memories);
  }
}

/** A machine whose manual is not being read any more. */
function readyMachine(machine: Backup['machine']) {
  if (!machine) {
    return null;
  }
  const { manual } = machine;
  return {
    ...machine,
    state: 'ready',
    step: undefined,
    error: undefined,
    found: undefined,
    // the PDF itself is not in a backup
    ...(manual && { manual: { ...manual, file: undefined } }),
  };
}

function replaceWearLog(store: Store, log: Backup['log']) {
  store.db.delete(wearLog).where(eq(wearLog.userId, me())).run();
  for (const entry of log) {
    store.addLog(entry as WearLog);
  }
}

function addSeen({ db }: Store, handled: Backup['seen']) {
  for (const [key, at] of handled) {
    db.insert(seen).values({ userId: me(), key, at }).onConflictDoNothing().run();
  }
}

/** Money already spent here still counts, so restoring never resets the monthly limit. */
function addSpending({ db }: Store, spending: Backup['spend']) {
  const keyOf = ({ at, what, usd }: Backup['spend'][number]) => `${at} ${what} ${usd}`;
  const before = db.select().from(spend).where(eq(spend.userId, me())).all();
  const known = new Set(before.map(keyOf));
  for (const entry of spending) {
    if (!known.has(keyOf(entry))) {
      db.insert(spend)
        .values({ ...entry, userId: me() })
        .run();
    }
  }
}

/** Undo and queued work are about things that are not there any more. */
function dropWhatWaits({ db }: Store) {
  db.delete(undo).where(eq(undo.userId, me())).run();
  const isAboutThings = or(like(jobs.kind, 'draft.%'), inArray(jobs.kind, ['flatlay', 'tryon']));
  db.delete(jobs)
    .where(and(eq(jobs.userId, me()), eq(jobs.state, 'queued'), isAboutThings))
    .run();
}
