// The garments being photographed or sent, for this tab. It lives outside React, so nothing is lost by leaving the screen.
import { useSyncExternalStore } from 'react';
import {
  deleteGarment,
  deletePictures,
  type PictureCopy,
  saveGarment,
  savePicture,
} from './browser-store.ts';
import { listPhotos, type QueuedGarment, type QueuedPhoto, type ShotKind } from './queue-types.ts';

const URL_LIFETIME = 30_000;

let garments: QueuedGarment[] = [];
const subscribers = new Set<() => void>();

const subscribe = (onChange: () => void) => {
  subscribers.add(onChange);
  return () => subscribers.delete(onChange);
};

export const listGarments = () => garments;
export const useQueue = () => useSyncExternalStore(subscribe, listGarments);

export const announceChange = () => subscribers.forEach(onChange => onChange());

/** Does not tell the screen yet: call `announceChange` after the last of several changes. */
export function setGarments(next: QueuedGarment[]) {
  garments = next;
}

export const findGarment = (id: string) => garments.find(garment => garment.id === id);

/** The one that is being photographed. */
export const findOpenGarment = (list = garments) => list.find(garment => !garment.closed);

export function updateGarment(id: string, changes: Partial<QueuedGarment>) {
  setGarments(garments.map(garment => (garment.id === id ? { ...garment, ...changes } : garment)));
  const changed = findGarment(id);
  if (changed) {
    saveGarment(changed);
  }
  announceChange();
}

/** Says whether that photo is still there: it may have been replaced in the meantime. */
export function updatePhoto(
  garmentId: string,
  kind: ShotKind,
  photoId: string,
  changes: Partial<QueuedPhoto>,
): boolean {
  const garment = findGarment(garmentId);
  const photo = garment?.shots[kind];
  if (!garment || photo?.id !== photoId) {
    return false;
  }
  updateGarment(garmentId, { shots: { ...garment.shots, [kind]: { ...photo, ...changes } } });
  return true;
}

/** Sent or thrown away on this page. A list that was read from the disk a moment before may still have it. */
const removedIds = new Set<string>();
export const wasRemoved = (id: string) => removedIds.has(id);

export function removeGarment(id: string) {
  removedIds.add(id);
  const garment = findGarment(id);
  const photos = garment ? listPhotos(garment) : [];
  setGarments(garments.filter(other => other.id !== id));
  deleteGarment(id);
  deletePictures(photos.map(photo => photo.id));
  announceChange();
  // the screen may still show the pictures for a moment
  setTimeout(() => photos.forEach(({ url }) => url && URL.revokeObjectURL(url)), URL_LIFETIME);
}

export function keepPicture(photoId: string, copy: PictureCopy, picture: Blob) {
  savePicture(photoId, copy, picture, () => {
    const photo = garments.flatMap(listPhotos).find(({ id }) => id === photoId);
    // sent or removed in the meantime
    return copy === 'f' ? !!photo?.file : !!photo;
  });
}
