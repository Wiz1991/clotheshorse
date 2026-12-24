// Finds what lies in the data folder although it belongs somewhere else. Before there were users everything belonged to the one who runs the server.
import { basename } from 'node:path';
import { OWNER } from '../core/user.ts';
import { Disk } from './disk.ts';
import { home, type StoredFile } from './storage.ts';

/** `key` is where it belongs, `path` where it lies. */
export type Misplaced = StoredFile & { path: string };
export interface Found {
  files: Misplaced[];
  /** Paths of small sizes. They are not moved, but made again when somebody looks. */
  waste: string[];
}

/** Whether a database copy is one of ours. Anything else in that folder was put there by hand and stays. */
export const isCopy = (name: string) => /^(dresser|before-restore)-[\w-]+\.db$/.test(name);

const PICTURE = /^m[\w-]{6,40}\.(jpg|png|webp)$/;
const SMALL_SIZE = /^u\/[\w-]+\/sized\//;
const COPIES = 'backups/';

export async function findMisplaced(root: string, goesToBucket: boolean): Promise<Found> {
  const disk = new Disk(root);
  const found: Found = { files: [], waste: [] };
  const belongsAt = (file: StoredFile, key: string) => {
    const path = disk.path(file.key);
    if (SMALL_SIZE.test(key)) {
      found.waste.push(path);
    } else {
      found.files.push({ ...file, key, path });
    }
  };

  for (const folder of ['media/', 'machine/']) {
    for (const file of await disk.list(folder)) {
      const key = placeSinceUsers(file.key);
      if (key) {
        belongsAt(file, key);
      }
    }
  }
  if (!goesToBucket) {
    return found;
  }

  for (const folder of ['u/', 'removed/']) {
    for (const file of await disk.list(folder)) {
      if (basename(file.key) !== 'secret.key') {
        belongsAt(file, file.key);
      }
    }
  }
  for (const file of await disk.list(COPIES)) {
    if (isCopy(file.key.slice(COPIES.length))) {
      belongsAt(file, file.key);
    }
  }
  // set aside when the database was changed over to several users
  const beforeUsers = await disk.head('dresser-before-users.db');
  if (beforeUsers) {
    belongsAt(beforeUsers, `${COPIES}before-users.db`);
  }
  return found;
}

/** The key today of a file from before there were users. Nothing for what was put there by hand. */
function placeSinceUsers(oldKey: string) {
  const owner = home(OWNER);
  const name = basename(oldKey);
  if (oldKey.startsWith('media/inbox/')) {
    return `${owner}files/inbox/${name}`;
  }
  if (oldKey.startsWith('media/sized/')) {
    return `${owner}sized/${name}`;
  }
  if (oldKey.startsWith('media/') && PICTURE.test(name)) {
    return `${owner}media/${name}`;
  }
  if (oldKey === 'machine/manual.pdf') {
    return `${owner}files/manual.pdf`;
  }
  if (oldKey === 'machine/manual.pdf.new') {
    return `${owner}files/manual-new.pdf`;
  }
  return undefined;
}
