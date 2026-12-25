// Adding, checking and removing photos.
import { checkFile } from '../../../lib/photo/index.ts';
import { deletePictures, saveGarment } from './browser-store.ts';
import { describeUnreadable } from './describe-problem.ts';
import {
  announceChange,
  findGarment,
  findOpenGarment,
  findPhoto,
  keepPicture,
  listGarments,
  removeGarment,
  setGarments,
  updateGarment,
  updatePhoto,
} from './garment-list.ts';
import {
  createId,
  findFreeSlot,
  kindOf,
  listPhotos,
  listSlots,
  MOST_AT_ONCE,
  mapPhotos,
  type QueuedGarment,
  type QueuedPhoto,
  type ShotKind,
  type ShotSlot,
  withoutShot,
} from './queue-types.ts';
import { forgetFailures, sendWaiting } from './send-photos.ts';

const URL_LIFETIME = 2000;

let finishedCount = 0;
/** Garments finished since the app was opened, for "Item 3". */
export const countFinished = () => finishedCount;

const createPhoto = (file: Blob): QueuedPhoto => ({
  id: createId(),
  file,
  url: URL.createObjectURL(file),
  state: 'checking',
});

function startGarment(): QueuedGarment {
  const garment = { id: createId(), created: Date.now(), shots: {}, closed: false };
  setGarments([...listGarments(), garment]);
  return garment;
}

/** Add or replace one shot. It is checked at once and starts uploading as soon as it is good, or the person says so. */
export function addShot(slot: ShotSlot, file: Blob, garmentId = findOpenGarment()?.id): string {
  const kind = kindOf(slot);
  const garment = (garmentId && findGarment(garmentId)) || startGarment();
  const photo = createPhoto(file);
  const replaced = garment.shots[slot];
  keepPicture(photo.id, 'f', file);
  deletePictures(replaced ? [replaced.id] : []);
  updateGarment(garment.id, {
    shots: { ...garment.shots, [slot]: photo },
    error: undefined,
    stuck: undefined,
    ...(kind === 'label' && { noLabel: undefined }),
  });
  checkLater(garment.id, kind, photo.id);
  return garment.id;
}

/** More photos of the same kind, such as the next part of a label. Returns how many were left out. */
export function addMore(kind: ShotKind, files: Blob[], garmentId = findOpenGarment()?.id): number {
  let id = garmentId;
  const taken = files.filter(file => {
    const slot = findFreeSlot(id ? findGarment(id) : undefined, kind);
    if (slot) {
      id = addShot(slot, file, id);
    }
    return slot;
  });
  return files.length - taken.length;
}

/** Many photos at once, one garment each. Doubtful ones wait for the person, the rest go straight on. Returns how many were left out. */
export function addMany(files: File[]): number {
  const taken = files.slice(0, MOST_AT_ONCE);
  for (const file of taken) {
    const front = createPhoto(file);
    const garment: QueuedGarment = {
      id: createId(),
      created: Date.now(),
      shots: { front },
      closed: true,
      bulk: true,
    };
    setGarments([...listGarments(), garment]);
    saveGarment(garment);
    keepPicture(front.id, 'f', file);
    checkLater(garment.id, 'front', front.id);
  }
  finishedCount += taken.length;
  announceChange();
  return files.length - taken.length;
}

let checking = Promise.resolve();

/** One at a time, with a breath in between, so forty photos do not freeze the screen. */
export function checkLater(garmentId: string, kind: ShotKind, photoId: string) {
  checking = checking.then(async () => {
    const photo = findPhoto(garmentId, photoId);
    if (!photo?.file) {
      return;
    }
    const isStillThere = await checkShot(garmentId, kind, photoId, photo.file);
    if (!isStillThere) {
      return;
    }
    sendWaiting();
    await new Promise(resolve => setTimeout(resolve, 0));
  });
}

/** False when the photo was replaced or removed while it was looked at. */
async function checkShot(garmentId: string, kind: ShotKind, photoId: string, file: Blob) {
  try {
    const { check, thumb } = await checkFile(file, kind);
    const photo = findPhoto(garmentId, photoId);
    if (!photo) {
      return false;
    }
    keepPicture(photoId, 's', thumb);
    updatePhoto(garmentId, photoId, {
      check,
      small: thumb,
      url: URL.createObjectURL(thumb),
      state: check.ok || photo.use ? 'ready' : 'ask',
    });
    const largeUrl = photo.url;
    if (largeUrl) {
      setTimeout(() => URL.revokeObjectURL(largeUrl), URL_LIFETIME);
    }
  } catch (error) {
    updatePhoto(garmentId, photoId, { state: 'failed', error: describeUnreadable(error) });
  }
  return true;
}

/** "Use anyway", also when it is still being checked. */
export function allowShot(garmentId: string, slot: ShotSlot) {
  const photo = findGarment(garmentId)?.shots[slot];
  if (photo) {
    updatePhoto(garmentId, photo.id, {
      use: true,
      ...(photo.state === 'ask' && { state: 'ready' }),
    });
    sendWaiting();
  }
}

export function removeShot(garmentId: string, slot: ShotSlot) {
  const garment = findGarment(garmentId);
  if (!garment) {
    return;
  }
  const removed = garment.shots[slot];
  const rest = withoutShot(garment, slot);
  deletePictures(removed ? [removed.id] : []);
  if (Object.keys(rest).length) {
    updateGarment(garmentId, { shots: rest });
  } else {
    removeGarment(garmentId);
  }
  sendWaiting();
}

export const markNoLabel = (garmentId: string) => updateGarment(garmentId, { noLabel: true });

/** This garment has all its photos. Whatever was taken is used, and the next one can start right away. */
export function finishGarment(id: string) {
  const garment = findGarment(id);
  if (!garment) {
    return;
  }
  if (!listPhotos(garment).length) {
    removeGarment(id);
    return;
  }
  finishedCount++;
  const unusable = listSlots(garment).filter(slot => {
    const photo = garment.shots[slot]!;
    return photo.state === 'failed' && !photo.media;
  });
  // from the last to the first, because the ones after it move up
  const usable = unusable
    .reverse()
    .reduce((left, slot) => ({ ...left, shots: withoutShot(left, slot) }), garment);
  const shots = mapPhotos(usable, photo => ({
    ...photo,
    use: true,
    state: photo.state === 'ask' ? 'ready' : photo.state,
  }));
  updateGarment(id, { closed: true, shots });
  sendWaiting();
}

/** Sends again what could not be sent. A photo that could not be opened stays as it is. */
export function retryGarment(id: string) {
  const garment = findGarment(id);
  if (!garment) {
    return;
  }
  const shots = mapPhotos(garment, photo =>
    photo.state === 'failed' && photo.check
      ? { ...photo, state: 'ready', error: undefined }
      : photo,
  );
  updateGarment(id, { error: undefined, stuck: undefined, shots });
  forgetFailures();
  sendWaiting();
}
