// Photos are kept in the browser until the server has them.
// Pictures are stored as plain bytes, each once: Safari refuses Blobs in some modes, and rewriting megabytes for every change of state would be slow.
import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import { createId, mapPhotos, type QueuedGarment } from './queue-types.ts';

interface StoredPicture {
  bytes: ArrayBuffer;
  type: string;
}
/** f: the picture itself, s: its small copy. */
export type PictureCopy = 'f' | 's';

const DATABASE = 'dresser-queue';
const GARMENTS = 'g';
const PICTURES = 'p';

interface Stores extends DBSchema {
  [GARMENTS]: { key: string; value: QueuedGarment };
  [PICTURES]: { key: string; value: StoredPicture };
}

/** This tab. Another one leaves its garments alone for as long as it is open. */
export const TAB_ID = createId();

let isSafe = true;
/** False once the browser refused to keep something: then closing the page loses it. */
export const isKeptSafe = () => isSafe;

let database: Promise<IDBPDatabase<Stores> | null> | null = null;

function openDatabase() {
  database ??= openDB<Stores>(DATABASE, 1, {
    upgrade(opened) {
      opened.createObjectStore(GARMENTS, { keyPath: 'id' });
      opened.createObjectStore(PICTURES);
    },
  }).catch(() => {
    isSafe = false;
    return null;
  });
  return database;
}

/** Undefined when the browser keeps nothing. */
async function askStore<Result>(
  ask: (opened: IDBPDatabase<Stores>) => Promise<Result>,
): Promise<Result | undefined> {
  const opened = await openDatabase();
  try {
    return opened ? await ask(opened) : undefined;
  } catch {
    isSafe = false;
    return undefined;
  }
}

/** Without the pictures, which are stored on their own. */
export function saveGarment(garment: QueuedGarment) {
  const shots = mapPhotos(garment, photo => ({
    ...photo,
    url: undefined,
    file: undefined,
    small: undefined,
  }));
  return askStore(opened => opened.put(GARMENTS, { ...garment, tab: TAB_ID, shots }));
}

export const deleteGarment = (id: string) => askStore(opened => opened.delete(GARMENTS, id));

export const loadGarments = async (): Promise<QueuedGarment[]> =>
  (await askStore(opened => opened.getAll(GARMENTS))) ?? [];

/** Pictures are written one after the other, so forty of them do not sit in memory together. */
let writing = Promise.resolve();

export function savePicture(
  photoId: string,
  copy: PictureCopy,
  picture: Blob,
  isStillNeeded: () => boolean,
) {
  writing = writing.then(async () => {
    if (!isStillNeeded()) {
      return;
    }
    try {
      const bytes = await picture.arrayBuffer();
      await askStore(opened =>
        opened.put(PICTURES, { bytes, type: picture.type }, `${photoId}.${copy}`),
      );
    } catch {
      isSafe = false;
    }
  });
}

/** Takes the ids of photos, for both copies. */
export function deletePictures(photoIds: string[]) {
  writing = writing.then(async () => {
    for (const id of photoIds) {
      await askStore(opened => opened.delete(PICTURES, IDBKeyRange.bound(`${id}.`, `${id}.~`)));
    }
  });
}

/** Only the large one. The small copy stays, to show while the garment is on its way. */
export function deleteOriginal(photoId: string) {
  writing = writing.then(async () => {
    await askStore(opened => opened.delete(PICTURES, `${photoId}.f`));
  });
}

export async function loadPicture(photoId: string, copy: PictureCopy): Promise<Blob | undefined> {
  const stored = await askStore(opened => opened.get(PICTURES, `${photoId}.${copy}`));
  return stored?.bytes ? new Blob([stored.bytes], { type: stored.type }) : undefined;
}

/** The ids of the photos of which there is a picture. */
export async function listPictureIds(): Promise<string[]> {
  const keys = (await askStore(opened => opened.getAllKeys(PICTURES))) ?? [];
  return [...new Set(keys.map(key => String(key).split('.')[0]))];
}
