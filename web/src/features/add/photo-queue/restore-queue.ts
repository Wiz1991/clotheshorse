// Picks up what was left when the app was closed. What another open tab is busy with stays with that tab, or both would make a draft of it.
import {
  deleteGarment,
  deletePictures,
  isKeptSafe,
  listPictureIds,
  loadGarments,
  loadPicture,
  saveGarment,
  TAB_ID,
} from './browser-store.ts';
import {
  announceChange,
  findGarment,
  listGarments,
  setGarments,
  wasRemoved,
} from './garment-list.ts';
import {
  findFreeSlot,
  kindOf,
  listPhotos,
  listSlots,
  type QueuedGarment,
  type QueuedPhoto,
} from './queue-types.ts';
import { forgetFailures, sendWaiting } from './send-photos.ts';
import { checkLater } from './take-photos.ts';

const QUEUE_LOCK = 'dresser-queue';
const SECOND_TRY = 4000;
/** Each open tab holds a lock with its own name, for as long as it is open. */
const nameTabLock = (tab: string) => `dresser-tab-${tab}`;

let isRestoring = false;
let isAskedAgain = false;

async function restore() {
  if (isRestoring) {
    isAskedAgain = true;
    return;
  }
  isRestoring = true;
  try {
    await (navigator.locks ? navigator.locks.request(QUEUE_LOCK, pickUp) : pickUp());
  } finally {
    isRestoring = false;
    if (isAskedAgain) {
      isAskedAgain = false;
      restore();
    }
  }
}

const watchedTabs = new Set<string>();

/** Takes over the moment that tab is closed. */
function restoreAfter(tab: string) {
  if (watchedTabs.has(tab)) {
    return;
  }
  watchedTabs.add(tab);
  navigator.locks
    .request(nameTabLock(tab), () => {})
    .then(
      () => {
        watchedTabs.delete(tab);
        restore();
      },
      () => watchedTabs.delete(tab),
    );
}

async function listOpenTabLocks() {
  const locks = await navigator.locks?.query();
  return new Set((locks?.held ?? []).map(lock => lock.name));
}

async function pickUp() {
  const openTabs = await listOpenTabLocks();
  const stored = await loadGarments();
  const pictureIds = await listPictureIds();
  for (const garment of stored.sort((a, b) => a.created - b.created)) {
    const { id, tab } = garment;
    if (findGarment(id) || wasRemoved(id)) {
      continue;
    }
    if (tab && tab !== TAB_ID && openTabs.has(nameTabLock(tab))) {
      restoreAfter(tab);
      continue;
    }
    if (garment.draft) {
      deleteGarment(id);
      continue;
    }
    await restoreGarment(garment);
  }
  deleteUnused(pictureIds, stored);
  announceChange();
  sendWaiting();
}

async function restoreGarment(garment: QueuedGarment) {
  const shots = await loadShots(garment);
  if (!Object.keys(shots).length) {
    deleteGarment(garment.id);
    return;
  }
  const restored = { ...garment, shots, error: undefined };
  const others = listGarments().filter(other => other.id !== garment.id);
  // the one being photographed stays last
  setGarments([
    ...others.filter(other => other.closed),
    restored,
    ...others.filter(other => !other.closed),
  ]);
  await saveGarment(restored);
  for (const slot of listSlots(restored)) {
    const photo = shots[slot];
    if (photo?.state === 'checking') {
      checkLater(garment.id, kindOf(slot), photo.id);
    }
  }
}

async function loadShots(garment: QueuedGarment) {
  const shots: QueuedGarment['shots'] = {};
  for (const slot of listSlots(garment)) {
    const restored = await loadPhoto(garment.shots[slot]!);
    const free = restored && findFreeSlot({ shots }, kindOf(slot));
    if (free) {
      shots[free] = restored;
    }
  }
  return shots;
}

/** Nothing when neither the browser nor the server has the picture. */
async function loadPhoto(photo: QueuedPhoto): Promise<QueuedPhoto | undefined> {
  const [file, small] = await Promise.all([loadPicture(photo.id, 'f'), loadPicture(photo.id, 's')]);
  if (!file && !photo.media) {
    return undefined;
  }
  const picture = small ?? file;
  return {
    ...photo,
    file,
    small,
    url: picture && URL.createObjectURL(picture),
    state: photo.state === 'sending' ? 'ready' : photo.state,
  };
}

/** Pictures that belong to no garment any more. */
function deleteUnused(pictureIds: string[], stored: QueuedGarment[]) {
  const usedIds = new Set([...listGarments(), ...stored].flatMap(listPhotos).map(({ id }) => id));
  deletePictures(pictureIds.filter(id => !usedIds.has(id)));
}

const hasUnsentPhotos = () =>
  listGarments().some(garment => listPhotos(garment).some(photo => photo.state !== 'sent'));

/** Runs once, when the app loads this file. */
function keepRestoring() {
  // held until the tab closes
  navigator.locks?.request(nameTabLock(TAB_ID), () => new Promise(() => {})).catch(() => {});
  restore();
  // again shortly after: on a reload the old page may let go a moment late
  setTimeout(restore, SECOND_TRY);
  addEventListener('online', () => {
    forgetFailures();
    sendWaiting();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      sendWaiting();
      restore();
    }
  });
  addEventListener('beforeunload', event => {
    if (!isKeptSafe() && hasUnsentPhotos()) {
      event.preventDefault();
    }
  });
}

keepRestoring();
