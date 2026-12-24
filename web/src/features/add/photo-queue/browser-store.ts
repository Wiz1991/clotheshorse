// Photos are kept in the browser until the server has them.
// Pictures are stored as plain bytes, each once: Safari refuses Blobs in some modes, and rewriting megabytes for every change of state would be slow.
import { createId, mapPhotos, type QueuedGarment } from './queue-types.ts';

type StoreName = typeof GARMENTS | typeof PICTURES;
interface StoredPicture {
  bytes: ArrayBuffer;
  type: string;
}
/** f: the picture itself, s: its small copy. */
export type PictureCopy = 'f' | 's';

const DATABASE = 'dresser-queue';
const GARMENTS = 'g';
const PICTURES = 'p';

/** This tab. Another one leaves its garments alone for as long as it is open. */
export const TAB_ID = createId();

let isSafe = true;
/** False once the browser refused to keep something: then closing the page loses it. */
export const isKeptSafe = () => isSafe;

let database: Promise<IDBDatabase | null> | null = null;

function openDatabase() {
  database ??= new Promise(resolve => {
    const giveUp = () => {
      isSafe = false;
      resolve(null);
    };
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(GARMENTS, { keyPath: 'id' });
        request.result.createObjectStore(PICTURES);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = giveUp;
      request.onblocked = giveUp;
    } catch {
      giveUp();
    }
  });
  return database;
}

function runRequest<Result>(
  opened: IDBDatabase,
  name: StoreName,
  mode: IDBTransactionMode,
  ask: (store: IDBObjectStore) => IDBRequest<Result>,
) {
  return new Promise<Result>((resolve, reject) => {
    const transaction = opened.transaction(name, mode);
    const request = ask(transaction.objectStore(name));
    const fail = () => reject(transaction.error);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = fail;
    transaction.onabort = fail;
  });
}

/** Undefined when the browser keeps nothing. */
async function askStore<Result>(
  name: StoreName,
  mode: IDBTransactionMode,
  ask: (store: IDBObjectStore) => IDBRequest<Result>,
): Promise<Result | undefined> {
  const opened = await openDatabase();
  if (!opened) {
    return undefined;
  }
  try {
    return await runRequest(opened, name, mode, ask);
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
  return askStore(GARMENTS, 'readwrite', store => store.put({ ...garment, tab: TAB_ID, shots }));
}

export const deleteGarment = (id: string) =>
  askStore(GARMENTS, 'readwrite', store => store.delete(id));

export const loadGarments = async (): Promise<QueuedGarment[]> =>
  (await askStore(GARMENTS, 'readonly', store => store.getAll())) ?? [];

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
      await askStore(PICTURES, 'readwrite', store =>
        store.put({ bytes, type: picture.type }, `${photoId}.${copy}`),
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
      await askStore(PICTURES, 'readwrite', store =>
        store.delete(IDBKeyRange.bound(`${id}.`, `${id}.~`)),
      );
    }
  });
}

/** Only the large one. The small copy stays, to show while the garment is on its way. */
export function deleteOriginal(photoId: string) {
  writing = writing.then(async () => {
    await askStore(PICTURES, 'readwrite', store => store.delete(`${photoId}.f`));
  });
}

export async function loadPicture(photoId: string, copy: PictureCopy): Promise<Blob | undefined> {
  const stored = await askStore<StoredPicture | undefined>(PICTURES, 'readonly', store =>
    store.get(`${photoId}.${copy}`),
  );
  return stored?.bytes ? new Blob([stored.bytes], { type: stored.type }) : undefined;
}

/** The ids of the photos of which there is a picture. */
export async function listPictureIds(): Promise<string[]> {
  const keys = (await askStore(PICTURES, 'readonly', store => store.getAllKeys())) ?? [];
  return [...new Set(keys.map(key => String(key).split('.')[0]))];
}
