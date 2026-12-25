// A studio photo: the person in good light and a calm pose, made once by AI from their own photos. Every try-on starts from the one they chose.
import type { BodyPhoto, TryOn } from './types.ts';

/** It is made, paid for and picked up again like a try-on, only without clothes. */
export const isStudioPhoto = (tryOn: TryOn) => !tryOn.deal && !tryOn.ids.length;

export const chosenStudioPhoto = (photos: BodyPhoto[]): BodyPhoto | undefined =>
  photos.find(photo => photo.kind === 'studio');
