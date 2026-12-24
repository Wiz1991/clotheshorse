// Adding, checking and removing photos.
import { checkFile } from '../../../lib/photo/index.ts';
import { deletePictures, saveGarment } from './browser-store.ts';
import { describeUnreadable } from './describe-problem.ts';
import {
  announceChange,
  findGarment,
  findOpenGarment,
  keepPicture,
  listGarments,
  removeGarment,
  setGarments,
  updateGarment,
  updatePhoto,
} from './garment-list.ts';
import {
  createId,
  listPhotos,
  MOST_AT_ONCE,
  mapPhotos,
  type QueuedGarment,
  type QueuedPhoto,
  type ShotKind,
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
export function addShot(kind: ShotKind, file: Blob, garmentId = findOpenGarment()?.id): string {
  const garment = (garmentId && findGarment(garmentId)) || startGarment();
  const photo = createPhoto(file);
  const replaced = garment.shots[kind];
  keepPicture(photo.id, 'f', file);
  deletePictures(replaced ? [replaced.id] : []);
  updateGarment(garment.id, {
    shots: { ...garment.shots, [kind]: photo },
    error: undefined,
    stuck: undefined,
    ...(kind === 'label' && { noLabel: undefined }),
  });
  checkLater(garment.id, kind, photo.id);
  return garment.id;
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
    const photo = findGarment(garmentId)?.shots[kind];
    if (photo?.id !== photoId || !photo.file) {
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
    const photo = findGarment(garmentId)?.shots[kind];
    if (photo?.id !== photoId) {
      return false;
    }
    keepPicture(photoId, 's', thumb);
    updatePhoto(garmentId, kind, photoId, {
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
    updatePhoto(garmentId, kind, photoId, { state: 'failed', error: describeUnreadable(error) });
  }
  return true;
}

/** "Use anyway", also when it is still being checked. */
export function allowShot(garmentId: string, kind: ShotKind) {
  const photo = findGarment(garmentId)?.shots[kind];
  if (photo) {
    updatePhoto(garmentId, kind, photo.id, {
      use: true,
      ...(photo.state === 'ask' && { state: 'ready' }),
    });
    sendWaiting();
  }
}

export function removeShot(garmentId: string, kind: ShotKind) {
  const garment = findGarment(garmentId);
  if (!garment) {
    return;
  }
  const { [kind]: removed, ...rest } = garment.shots;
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
  const usable = Object.entries(garment.shots).filter(
    ([, photo]) => photo.state !== 'failed' || photo.media,
  );
  const shots = mapPhotos({ ...garment, shots: Object.fromEntries(usable) }, photo => ({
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
