import type { BodyPhoto } from '../../../../shared/types.ts';
import type { Kind } from '../../lib/pose/index.ts';

export const PHOTO_KINDS: Kind[] = ['front', 'threequarter', 'side', 'back', 'face'];

export const PHOTO_NAMES: Record<Kind, string> = {
  front: 'Front',
  threequarter: 'Half turned',
  side: 'Side',
  back: 'Back',
  face: 'Face',
};

/** The newest photo of each kind is the one that counts. */
export const findLatestPhoto = (
  photos: BodyPhoto[],
  kind: BodyPhoto['kind'],
): BodyPhoto | undefined =>
  photos.filter(photo => photo.kind === kind).sort((one, other) => other.at - one.at)[0];
